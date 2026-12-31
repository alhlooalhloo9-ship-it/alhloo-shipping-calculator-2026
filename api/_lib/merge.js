// دمج آمن: لا حذف ولا استبدال للعمليات. كل عملية لها بصمة، والمكرر يُتخطى.
export const DATA_OWNER = 'Alhloo1988';

export function opKey(o) {
  return o && o.srcKey ? 'src:' + o.srcKey : [o.t, o.app, o.coins, o.usd, o.syp].join('|');
}
export function depKey(d) {
  return d && d.srcKey ? 'src:' + d.srcKey : [d.t, d.usd, d.method || ''].join('|');
}

export function mergeTransactions(current, incoming, deletedSet) {
  const cur = Array.isArray(current) ? [...current] : [];
  const seen = new Set(cur.map(opKey));
  const byKey = new Map(cur.map(m => [opKey(m), m]));
  let added = 0, matched = 0, skipped = 0, updated = 0;
  for (const o of incoming || []) {
    if (!o || !o.t || deletedSet.has(opKey(o))) { skipped++; continue; }
    if (seen.has(opKey(o))) {
      // تعبئة ID العميل لشحنة مستوردة سابقاً دون تكرار أو مساس بالربح
      const ex = byKey.get(opKey(o));
      if (ex && o.customerId && !ex.customerId) { ex.customerId = o.customerId; updated++; }
      skipped++; continue;
    }
    if (o.source === 'wisam') {
      const cost = o.cost != null ? o.cost : o.usd - o.profit;
      const match = cur.find(m => !m.srcKey && m.app === o.app &&
        Math.round(m.coins) === Math.round(o.coins) &&
        Math.abs((m.usd - m.profit) - cost) < 0.02 &&
        Math.abs(m.t - o.t) < 48 * 3600 * 1000);
      if (match) { match.srcKey = o.srcKey; if (o.customerId && !match.customerId) match.customerId = o.customerId; seen.add(opKey(match)); matched++; continue; }
    }
    cur.push(o); seen.add(opKey(o)); byKey.set(opKey(o), o); added++;
  }
  cur.sort((a, b) => a.t - b.t);
  return { transactions: cur, added, matched, skipped, updated };
}

export function mergeDeposits(current, incoming) {
  const cur = Array.isArray(current) ? [...current] : [];
  const seen = new Set(cur.map(depKey));
  let added = 0, skipped = 0;
  for (const d of incoming || []) {
    if (!d || !d.t || seen.has(depKey(d))) { skipped++; continue; }
    cur.push(d); seen.add(depKey(d)); added++;
  }
  cur.sort((a, b) => a.t - b.t);
  return { deposits: cur, added, skipped };
}

export function mergeServices(current, incoming) {
  const cur = Array.isArray(current) ? [...current] : [];
  const names = new Set(cur.map(a => a && a.name));
  for (const a of incoming || []) {
    if (a && a.name && !names.has(a.name)) { cur.push(a); names.add(a.name); }
    else if (a && a.name) {
      // تحديث أسعار تطبيق موجود من نسخة العميل دون حذف أي تطبيق آخر
      const i = cur.findIndex(x => x.name === a.name);
      if (i >= 0 && (a.buy || a.sell || a.img)) {
        const old = cur[i];
        cur[i] = { ...old, ...a, img: a.img || old.img,
          sell: a.sell > 0 ? a.sell : (old.sell || 0),
          needsSellPrice: (a.sell > 0 || old.sell > 0) ? false : !!(a.needsSellPrice || old.needsSellPrice) };
      }
    }
  }
  return cur;
}

// أسماء تطبيقات وسام مقابل أسماء أحمد المضبوطة في الحاسبة
export const APP_ALIASES = {
  'SUGO': 'سوكو', 'MR7BA': 'مرحبا', 'XENA LIVE': 'اكس', 'Tami': 'تايمي',
  'jwaker عداد': 'جواكر', 'SOULCHILL Crystal': 'سوشيل كرستال'
};
export function findService(services, appName) {
  const list = services || [];
  const norm = String(appName || '').replace(/\s+/g, ' ').trim();
  return list.find(a => a && a.name === appName) ||
    list.find(a => a && a.name === APP_ALIASES[norm]) || null;
}
// إعادة حساب ربح شحنات وسام المستوردة بربح صفر بعد معرفة أسعار البيع.
// لا يمس العمليات اليدوية ولا يحذف ولا يكرر شيئاً.
export function recalcWisamProfits(transactions, services, rate) {
  let recalculated = 0;
  for (const o of transactions || []) {
    if (!o || o.source !== 'wisam' || (o.profit && !o.profitPending)) continue;
    const svc = findService(services, o.app);
    if (!svc || !(svc.coins > 0) || !(svc.sell > 0)) continue;
    const cost = o.cost != null ? o.cost : o.usd;
    const revenue = o.coins / svc.coins * svc.sell;
    if (Math.abs(revenue - cost) < 1e-9) continue;
    o.usd = revenue; o.cost = cost; o.profit = revenue - cost; delete o.profitPending;
    if (rate) { o.syp = Math.round(revenue * rate); o.sypEstimated = true; }
    recalculated++;
  }
  return recalculated;
}

// تطبيق وسام غير موجود بالحاسبة: يُضاف تلقائياً كباقي التطبيقات بلا سعر بيع،
// وأحمد يعبّي سعر البيع من الإعدادات فيُعاد حساب ربح شحناته.
export function ensureAutoService(services, appName, wisamName, coins, cost, img) {
  const list = Array.isArray(services) ? services : [];
  let svc = findService(list, appName);
  if (svc) {
    if (img && !svc.img) svc.img = img;
    return { services: list, service: svc, added: false };
  }
  svc = { name: appName, img: img || '', coins: Math.round(coins) || 0,
    min: Math.round(coins) || 0, buy: cost || 0, sell: 0,
    autoAdded: true, needsSellPrice: true, wisamName: wisamName || appName };
  list.push(svc);
  return { services: list, service: svc, added: true };
}
