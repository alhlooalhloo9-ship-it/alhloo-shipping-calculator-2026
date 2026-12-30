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
  let added = 0, matched = 0, skipped = 0;
  for (const o of incoming || []) {
    if (!o || !o.t || deletedSet.has(opKey(o)) || seen.has(opKey(o))) { skipped++; continue; }
    if (o.source === 'wisam') {
      const cost = o.cost != null ? o.cost : o.usd - o.profit;
      const match = cur.find(m => !m.srcKey && m.app === o.app &&
        Math.round(m.coins) === Math.round(o.coins) &&
        Math.abs((m.usd - m.profit) - cost) < 0.02 &&
        Math.abs(m.t - o.t) < 48 * 3600 * 1000);
      if (match) { match.srcKey = o.srcKey; seen.add(opKey(match)); matched++; continue; }
    }
    cur.push(o); seen.add(opKey(o)); added++;
  }
  cur.sort((a, b) => a.t - b.t);
  return { transactions: cur, added, matched, skipped };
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
      if (i >= 0 && (a.buy || a.sell)) cur[i] = { ...cur[i], ...a, img: a.img || cur[i].img };
    }
  }
  return cur;
}
