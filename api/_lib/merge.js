// دمج آمن: لا حذف ولا استبدال للعمليات. كل عملية لها بصمة، والمكرر يُتخطى.
export const DATA_OWNER = 'Alhloo1988';

// قاعدة ربح أحمد: MTN والسيريتل كل 100 يشحنها يأخذ عليها 20، أي ربح 20% من التكلفة.
export const PROFIT_PERCENT_APPS = { 'MTN 1 ثانية': 20, 'SYRIATEL 1 ثانية': 20 };
export function profitPercentFor(appName) {
  const norm = String(appName || '').replace(/\s+/g, ' ').trim();
  return PROFIT_PERCENT_APPS[norm] || 0;
}
// أيقونات افتراضية مستضافة في الحاسبة نفسها حتى لا تصل شحنة بلا صورة تطبيق
// إذا لم تحمل مزامنة وسام رابط img.
export const DEFAULT_APP_ICONS = {
  'MTN 1 ثانية': 'https://alhloo-shipping-calculator-2026-f91.vercel.app/icons/mtn.svg',
  'SYRIATEL 1 ثانية': 'https://alhloo-shipping-calculator-2026-f91.vercel.app/icons/syriatel.svg'
};
export function defaultIconFor(appName) {
  const norm = String(appName || '').replace(/\s+/g, ' ').trim();
  return DEFAULT_APP_ICONS[norm] || '';
}


// باقات فري فاير وببجي بأسعار بيع أحمد (صور الأسعار 2027-01-01).
// شحنة وسام لهذه الباقات كميتها 1 (باقة واحدة)، فسعر الباقة هو إيراد الشحنة.
// سعر الشراء لا يُخترع: يُشتق من أحدث تكلفة شحنة وسام إن وجدت، وإلا يبقى 0
// ولا يؤثر على ربح الشحنات لأن الربح = سعر البيع − تكلفة الشحنة الفعلية.
const CALC_ICON_BASE = 'https://alhloo-shipping-calculator-2026-f91.vercel.app/icons/';
export const FIXED_PACKAGE_SERVICES = [
  { name: 'فري فاير 100+10 مجوهرة', sell: 1.11, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['110 جوهرة', '100+10 مجوهرة', 'فري فاير 110 جوهرة'] },
  { name: 'فري فاير 210+21 مجوهرة', sell: 2.19, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['210+21 مجوهرة', '231 جوهرة', '210 جوهرة'] },
  { name: 'فري فاير 530+53 مجوهرة', sell: 5.49, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['530 جوهرة', '530+53 مجوهرة', '583 جوهرة'] },
  { name: 'فري فاير 1060+108 مجوهرة', sell: 10.99, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['1060+108 مجوهرة', '1060 مجوهرة', '1168 جوهرة'] },
  { name: 'فري فاير 2200+220 مجوهرة', sell: 21.85, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['2200+220 مجوهرة', '2200 مجوهرة', '2420 جوهرة'] },
  { name: 'فري فاير عضوية أسبوعية', sell: 2.70, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['عضوية أسبوعية', 'عضوية اسبوعية', 'فري فاير عضوية اسبوعية'] },
  { name: 'فري فاير عضوية شهرية', sell: 12.79, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['عضوية شهرية'] },
  { name: 'فري فاير تصريح بوياه', sell: 3.80, icon: CALC_ICON_BASE + 'free-fire.svg', aliases: ['تصريح بوياه', 'تصريح بوياه فري فاير'] },
  { name: 'ببجي 60 شدة UC', sell: 0.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 60 UC', 'PUBG 60 UC', '60 UC', '60 شدة'] },
  { name: 'ببجي 325 شدة UC', sell: 4.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 300+25 UC', 'PUBG 300+25 UC', '300+25 UC', '325 UC', '325 شدة'] },
  { name: 'ببجي 660 شدة UC', sell: 9.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 660 UC', 'PUBG 660 UC', '660 UC', '660 شدة'] },
  { name: 'ببجي 1800 شدة UC', sell: 24.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 1800 UC', 'PUBG 1800 UC', '1800 UC', '1800 شدة'] },
  { name: 'ببجي 3850 شدة UC', sell: 49.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 3850 UC', 'PUBG 3850 UC', '3850 UC', '3850 شدة'] },
  { name: 'ببجي 8100 شدة UC', sell: 99.99, icon: CALC_ICON_BASE + 'pubg-uc.svg', aliases: ['PUBG GLOBAL 8100 UC', 'PUBG 8100 UC', '8100 UC', '8100 شدة'] }
];
export function fixedPackageFor(appName) {
  const norm = String(appName || '').replace(/\s+/g, ' ').trim();
  return FIXED_PACKAGE_SERVICES.find(p => p.name === norm || p.aliases.includes(norm)) || null;
}
// زرع باقات فري/ببجي في الخدمات بسعر بيعها وأيقونتها، ودمج أي نسخة قديمة
// أُضيفت تلقائياً باسم وسام وبلا سعر بيع، دون حذف أي تطبيق مضبوط من أحمد.
export function ensureFixedPackages(services) {
  let list = Array.isArray(services) ? services : [];
  for (const pkg of FIXED_PACKAGE_SERVICES) {
    const names = [pkg.name, ...pkg.aliases];
    let svc = list.find(a => a && a.name === pkg.name) ||
      list.find(a => a && names.includes(a.name) && (a.autoAdded || !(a.sell > 0)));
    if (!svc) {
      svc = { name: pkg.name, img: pkg.icon, coins: 1, min: 1, buy: 0, sell: pkg.sell,
        autoAdded: true, fixedPackage: true, needsSellPrice: false };
      list.push(svc);
    } else {
      svc.name = pkg.name; svc.coins = 1; svc.min = 1; svc.sell = pkg.sell;
      svc.img = pkg.icon; svc.fixedPackage = true; svc.needsSellPrice = false;
      if (!(svc.buy > 0)) svc.buy = 0;
    }
    // إزالة مكررات الاسم البديل الصفرية فقط بعد وجود الباقة المضبوطة
    list = list.filter(a => a === svc || !(a && pkg.aliases.includes(a.name) && (a.autoAdded || !(a.sell > 0))));
  }
  return list;
}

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
  let cur = ensureFixedPackages(Array.isArray(current) ? [...current] : []);
  const names = new Set(cur.map(a => a && a.name));
  for (const a of incoming || []) {
    if (a && a.name && !names.has(a.name)) { cur.push(a); names.add(a.name); }
    else if (a && a.name) {
      // تحديث أسعار تطبيق موجود من نسخة العميل دون حذف أي تطبيق آخر
      const i = cur.findIndex(x => x.name === a.name);
      if (i >= 0 && (a.buy || a.sell || a.img)) {
        const old = cur[i];
        cur[i] = { ...old, ...a, img: a.img || old.img || defaultIconFor(a.name),
          sell: a.sell > 0 ? a.sell : (old.sell || 0),
          needsSellPrice: (a.sell > 0 || old.sell > 0) ? false : !!(a.needsSellPrice || old.needsSellPrice) };
        // تطبيقات قاعدة النسبة: تسعيرها محسوب سحابياً (باقة 100 +20%) ولا تفسده نسخة هاتف قديمة
        const fixedPkg = fixedPackageFor(a.name);
        if (fixedPkg && old.fixedPackage) {
          cur[i] = { ...cur[i], name: fixedPkg.name, coins: 1, min: 1,
            buy: old.buy || cur[i].buy || 0, sell: fixedPkg.sell,
            img: fixedPkg.icon, fixedPackage: true, needsSellPrice: false };
        }
        if (profitPercentFor(a.name) > 0 && old.profitPercent) {
          cur[i] = { ...cur[i], coins: old.coins, min: old.min, buy: old.buy,
            sell: old.sell, profitPercent: old.profitPercent, needsSellPrice: false };
        }
      }
    }
  }
  cur = ensureFixedPackages(cur);
  // تعبئة أيقونة افتراضية لأي تطبيق معروف وصل بلا صورة
  for (const a of cur) {
    if (a && !a.img && defaultIconFor(a.name)) a.img = defaultIconFor(a.name);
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
  const pkg = fixedPackageFor(norm);
  if (pkg) {
    const byPkg = list.find(a => a && a.name === pkg.name);
    if (byPkg) return byPkg;
  }
  return list.find(a => a && a.name === appName) ||
    list.find(a => a && a.name === APP_ALIASES[norm]) || null;
}
// إعادة حساب ربح شحنات وسام المستوردة بربح صفر بعد معرفة أسعار البيع.
// لا يمس العمليات اليدوية ولا يحذف ولا يكرر شيئاً.
export function recalcWisamProfits(transactions, services, rate) {
  let recalculated = 0;
  for (const o of transactions || []) {
    if (!o || o.source !== 'wisam' || (o.profit && !o.profitPending)) continue;
    const cost = o.cost != null ? o.cost : o.usd;
    const percent = profitPercentFor(o.app);
    let revenue;
    if (percent > 0) {
      // ربح نسبة ثابتة من التكلفة بالضبط، مهما تغيّرت تكلفة الوحدة عبر الزمن
      revenue = cost * (1 + percent / 100);
    } else {
      const svc = findService(services, o.app);
      if (!svc || !(svc.coins > 0) || !(svc.sell > 0)) continue;
      revenue = o.coins / svc.coins * svc.sell;
    }
    if (!(cost > 0) || Math.abs(revenue - cost) < 1e-9) continue;
    o.usd = revenue; o.cost = cost; o.profit = revenue - cost; delete o.profitPending;
    if (rate) { o.syp = Math.round(revenue * rate); o.sypEstimated = true; }
    recalculated++;
  }
  return recalculated;
}

// تطبيق وسام غير موجود بالحاسبة: يُضاف تلقائياً كباقي التطبيقات بلا سعر بيع،
// وأحمد يعبّي سعر البيع من الإعدادات فيُعاد حساب ربح شحناته.
// تطبيقات قاعدة النسبة (MTN/سيريتل) سعر بيعها مشتق: كل 100 وحدة بسعر شرائها +20%.
export function ensureAutoService(services, appName, wisamName, coins, cost, img) {
  const list = ensureFixedPackages(Array.isArray(services) ? services : []);
  let svc = findService(list, appName);
  const icon = img || defaultIconFor(appName);
  if (svc) {
    if (icon && !svc.img) svc.img = icon;
    applyPercentPricing(svc, appName, coins, cost);
    applyFixedPackagePricing(svc, appName, cost);
    return { services: list, service: svc, added: false };
  }
  svc = { name: appName, img: icon || '', coins: Math.round(coins) || 0,
    min: Math.round(coins) || 0, buy: cost || 0, sell: 0,
    autoAdded: true, needsSellPrice: true, wisamName: wisamName || appName };
  applyPercentPricing(svc, appName, coins, cost);
  list.push(svc);
  return { services: list, service: svc, added: true };
}

// سعر باقة 100 وحدة لتطبيقات النسبة من أحدث تكلفة وحدة واردة من وسام
function applyPercentPricing(svc, appName, coins, cost) {
  const percent = profitPercentFor(appName);
  if (!(percent > 0)) return;
  const unitCost = coins > 0 && cost > 0 ? cost / coins
    : (svc.coins > 0 && svc.buy > 0 ? svc.buy / svc.coins : 0);
  if (!(unitCost > 0)) return;
  svc.coins = 100;
  svc.min = 1;
  svc.buy = unitCost * 100;
  svc.sell = svc.buy * (1 + percent / 100);
  svc.profitPercent = percent;
  svc.needsSellPrice = false;
  if (!svc.img) svc.img = defaultIconFor(appName);
}

// باقة ثابتة السعر (فري/ببجي): سعر البيع من جدول أحمد، وسعر الشراء من أحدث تكلفة وسام.
function applyFixedPackagePricing(svc, appName, cost) {
  const pkg = fixedPackageFor(appName) || fixedPackageFor(svc.name);
  if (!pkg) return;
  svc.name = pkg.name; svc.coins = 1; svc.min = 1; svc.sell = pkg.sell;
  svc.img = pkg.icon; svc.fixedPackage = true; svc.needsSellPrice = false;
  if (cost > 0) svc.buy = cost;
}
