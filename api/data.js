import { requireAuth } from './_lib/auth.js';
import { getDb } from './_lib/db.js';
import { DATA_OWNER, mergeTransactions, mergeDeposits, mergeServices, opKey } from './_lib/merge.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const user = requireAuth(req, res); if (!user) return;
  try {
    const db = await getDb(); const col = db.collection('users');
    const doc = await col.findOne({ _id: DATA_OWNER }) || {};
    if (req.method === 'GET') {
      return res.status(200).json({
        services: doc.services || [], transactions: doc.transactions || [],
        deposits: doc.deposits || [], deletedTransactions: doc.deletedTransactions || [],
        rate: doc.rate || null, updatedAt: doc.updatedAt || null
      });
    }
    if (req.method === 'PUT') {
      const body = req.body || {};
      if (!Array.isArray(body.services) || !Array.isArray(body.transactions)) {
        return res.status(400).json({ error: 'بيانات غير صالحة' });
      }
      if (JSON.stringify(body).length > 8_000_000) return res.status(413).json({ error: 'حجم البيانات كبير جداً' });
      // دمج فقط: نسخة قديمة من جهاز آخر لا تمسح شحنات أحدث أبداً
      const deleted = new Set([...(doc.deletedTransactions || []),
        ...(Array.isArray(body.deletedTransactions) ? body.deletedTransactions.map(String) : [])]);
      const tx = mergeTransactions((doc.transactions || []).filter(o => !deleted.has(opKey(o))),
        body.transactions, deleted);
      const dep = mergeDeposits(doc.deposits || [], body.deposits || []);
      const services = mergeServices(doc.services || [], body.services);
      await col.updateOne({ _id: DATA_OWNER }, {
        $set: {
          services, transactions: tx.transactions, deposits: dep.deposits,
          deletedTransactions: [...deleted], updatedAt: new Date()
        }
      }, { upsert: true });
      return res.status(200).json({ ok: true, total: tx.transactions.length, updatedAt: new Date().toISOString() });
    }
    res.setHeader('Allow', 'GET, PUT'); return res.status(405).json({ error: 'Method not allowed' });
  } catch (e) {
    console.error('CoinShipping API error', e);
    return res.status(500).json({ error: 'تعذّر الاتصال بقاعدة البيانات' });
  }
}
