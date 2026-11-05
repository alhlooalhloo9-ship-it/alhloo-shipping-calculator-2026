export default async function handler(req, res) {
  // Let Vercel cache successful quotes briefly so every browser does not
  // trigger a separate request to the upstream providers.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const errors = [];

  // Primary provider: LiraScope (its SYP quote is already in the app's
  // expected denomination; preserve the existing conversion behavior).
  try {
    const response = await fetch(
      'https://lirascope.syria-cloud.sy/api/v1/rates/latest?currencies=USD&lang=ar',
      { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000), cache: 'no-store' }
    );
    if (!response.ok) {
      errors.push('LiraScope HTTP ' + response.status);
    } else {
      const data = await response.json();
      const groups = ['effectiveRates', 'marketRates', 'cbsRates'];
      let usd = null;
      for (const key of groups) {
        const rows = Array.isArray(data[key]) ? data[key] : [];
        usd = rows.find(x => String(x.currency || '').toUpperCase() === 'USD' &&
          Number(x.mid ?? x.sell ?? x.buy) > 0);
        if (usd) break;
      }
      if (usd) {
        const value = Number(usd.mid ?? usd.sell ?? usd.buy);
        return res.status(200).json({
          rate: value,
          timestampUtc: usd.timestampUtc || data.timestampUtc || null,
          source: 'LiraScope'
        });
      }
      errors.push('LiraScope USD rate missing');
    }
  } catch (error) {
    errors.push(error && error.name === 'TimeoutError' ? 'LiraScope timeout' : 'LiraScope unavailable');
  }

  // Backup provider: LiraNews public API, no key or registration required.
  try {
    const response = await fetch(
      'https://liranews.info/api/public/v1/price/usdsypd',
      { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000), cache: 'no-store' }
    );
    if (!response.ok) {
      errors.push('LiraNews HTTP ' + response.status);
    } else {
      const data = await response.json();
      const quote = data && data.usdsypd;
      const rawValue = Number(quote && (quote.value ?? quote.mid ?? quote.sell));
      if (Number.isFinite(rawValue) && rawValue > 0) {
        // LiraNews' usdsypd quote is in old SYP; the app displays new SYP.
        // The 2026 redenomination is 100 old pounds = 1 new pound.
        const rate = rawValue / 100;
        return res.status(200).json({
          rate,
          timestampUtc: quote.price_updated_at || quote.updated_at || null,
          source: 'LiraNews',
          denomination: 'new-SYP'
        });
      }
      errors.push('LiraNews USD/SYP quote missing or invalid');
    }
  } catch (error) {
    errors.push(error && error.name === 'TimeoutError' ? 'LiraNews timeout' : 'LiraNews unavailable');
  }

  res.setHeader('Cache-Control', 'no-store');
  return res.status(502).json({
    error: 'Both exchange-rate providers failed',
    details: errors
  });
}
