import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { DATA_OWNER, mergeTransactions, mergeDeposits, mergeServices, recalcWisamProfits } from './_lib/merge.js';

// مزامنة بالدمج فقط: العمليات والإيداعات تُدمج ببصمتها، ولا يُحذف أو يُستبدل شيء.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const user = requireAuth(req, res); if (!user) return;
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const body = req.body || {};
    if (JSON.stringify(body).length > 8_000_000) return res.status(413).json({ error: 'حجم البيانات كبير جداً' });
    const db = await getDb(); const col = db.collection('users');
    const doc = await col.findOne({ _id: DATA_OWNER }) || {};
    const deleted = new Set([...(doc.deletedTransactions || []), ...(body.deletedTransactions || []).map(String)]);
    const tx = mergeTransactions(
      (doc.transactions || []).filter(o => !deleted.has(o.srcKey ? 'src:' + o.srcKey : [o.t, o.app, o.coins, o.usd, o.syp].join('|'))),
      body.transactions || [], deleted);
    const dep = mergeDeposits(doc.deposits || [], body.deposits || []);
    const services = mergeServices(doc.services || [], body.services || []);
    const rate = Number(body.rate) > 0 ? Number(body.rate) : doc.rate;
    const recalculated = recalcWisamProfits(tx.transactions, services, rate);
    await col.updateOne({ _id: DATA_OWNER }, {
      $set: {
        services, transactions: tx.transactions, deposits: dep.deposits,
        deletedTransactions: [...deleted], rate, updatedAt: new Date()
      }
    }, { upsert: true });
    return res.status(200).json({
      ok: true, services, transactions: tx.transactions, deposits: dep.deposits,
      deletedTransactions: [...deleted], added: tx.added, matched: tx.matched,
      depositsAdded: dep.added, recalculated, total: tx.transactions.length
    });
  } catch (e) {
    console.error('CoinShipping sync error', e);
    return res.status(500).json({ error: 'تعذّر الاتصال بقاعدة البيانات' });
  }
}
