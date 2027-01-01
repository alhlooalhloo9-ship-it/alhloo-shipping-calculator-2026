import crypto from 'node:crypto';
import { getDb } from './_lib/db.js';
import { DATA_OWNER, mergeTransactions, mergeDeposits, findService, recalcWisamProfits, ensureAutoService, profitPercentFor, ensureFixedPackages } from './_lib/merge.js';

// استيراد قراءة-فقط من وسام: طلبات الشحن من «طلباتي» وإيداعات الشام كاش من «دفعاتي».
// يُستدعى من مهمة المزامنة المجدولة بمفتاح SYNC_SECRET في ترويسة x-sync-secret.
// لا شراء ولا دفع هنا أبداً، والدمج ببصمة لكل طلب حتى لا يتكرر ولا يضيع شيء.
function authorized(req) {
  const secret = process.env.SYNC_SECRET;
  if (!secret) return false;
  const given = String(req.headers['x-sync-secret'] || '');
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function fingerprint(prefix, parts) {
  return prefix + ':' + crypto.createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 24);
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!authorized(req)) return res.status(401).json({ error: 'غير مصرّح' });
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const body = req.body || {};
    const orders = Array.isArray(body.orders) ? body.orders : [];
    const depositsIn = Array.isArray(body.deposits) ? body.deposits : [];
    if (orders.length > 5000 || depositsIn.length > 5000) return res.status(413).json({ error: 'حجم البيانات كبير جداً' });
    const db = await getDb(); const col = db.collection('users');
    const doc = await col.findOne({ _id: DATA_OWNER }) || {};
    let services = ensureFixedPackages(doc.services || []);
    const rate = Number(body.rate) > 0 ? Number(body.rate) : (doc.rate || 0);
    const aliases = body.aliases && typeof body.aliases === 'object' ? body.aliases : {};

    const txIncoming = [];
    const unknownApps = new Set();
    const autoAddedApps = [];
    const cleanImg = v => {
      const u = String(v || '').slice(0, 2000);
      return /^https:\/\//i.test(u) ? u : '';
    };
    for (const o of orders) {
      const t = Number(o.t), coins = Number(o.coins), cost = Number(o.usd);
      if (!t || !coins || !(cost >= 0) || !o.app) continue;
      const appName = aliases[o.app] || o.app;
      const img = cleanImg(o.img || o.icon || o.imageUrl);
      const ensured = ensureAutoService(services, appName, o.app, coins, cost, img);
      services = ensured.services;
      const svc = ensured.service;
      if (ensured.added) { unknownApps.add(o.app); autoAddedApps.push(appName); }
      // الإيراد والربح من أسعار بيع أحمد المضبوطة؛ إن لم يُعرف التطبيق يبقى الربح صفراً حتى يضبطه.
      // تطبيقات قاعدة النسبة (MTN/سيريتل): الربح 20% من التكلفة بالضبط.
      const percent = profitPercentFor(appName);
      const revenue = percent > 0 ? cost * (1 + percent / 100)
        : (svc && svc.coins > 0 && svc.sell > 0 ? coins / svc.coins * svc.sell : cost);
      txIncoming.push({
        t, app: appName, coins: Math.round(coins),
        usd: revenue, cost, profit: revenue - cost,
        syp: rate ? Math.round(revenue * rate) : 0, sypEstimated: true,
        source: 'wisam',
        ...(svc && !(svc.sell > 0) ? { profitPending: true } : {}),
        ...(o.customerId ? { customerId: String(o.customerId).slice(0, 64) } : {}),
        srcKey: o.id ? 'wisam:order:' + o.id : fingerprint('wisam:order', [t, o.app, coins, cost])
      });
    }
    const depIncoming = depositsIn.filter(d => Number(d.t) && Number(d.usd) > 0).map(d => ({
      t: Number(d.t), usd: Number(d.usd), method: d.method || 'شام كاش', source: 'wisam',
      srcKey: d.id ? 'wisam:deposit:' + d.id : fingerprint('wisam:deposit', [d.t, d.usd, d.method || ''])
    }));

    const deleted = new Set(doc.deletedTransactions || []);
    const tx = mergeTransactions(doc.transactions || [], txIncoming, deleted);
    const dep = mergeDeposits(doc.deposits || [], depIncoming);
    const recalculated = recalcWisamProfits(tx.transactions, services, rate);
    await col.updateOne({ _id: DATA_OWNER }, {
      $set: { services, transactions: tx.transactions, deposits: dep.deposits, updatedAt: new Date() }
    }, { upsert: true });
    return res.status(200).json({
      ok: true, added: tx.added, matched: tx.matched, skipped: tx.skipped,
      depositsAdded: dep.added, depositsSkipped: dep.skipped,
      total: tx.transactions.length, recalculated, customerIdsUpdated: tx.updated || 0, unknownApps: [...unknownApps], autoAddedApps,
      needsSellPrice: services.filter(a => a && a.needsSellPrice && !(a.sell > 0)).map(a => a.name),
      servicesMissingIcon: services.filter(a => a && a.autoAdded && !a.img).map(a => a.name)
    });
  } catch (e) {
    console.error('Wisam import error', e);
    return res.status(500).json({ error: 'تعذّر الاتصال بقاعدة البيانات' });
  }
}
