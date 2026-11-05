export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const upstream = 'https://lirascope.syria-cloud.sy/api/v1/rates/latest?currencies=USD&lang=ar';
  try {
    const response = await fetch(upstream, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(12000),
      cache: 'no-store'
    });
    const raw = await response.text();
    if (!response.ok) {
      return res.status(502).json({ error: 'LiraScope returned HTTP ' + response.status });
    }
    let data;
    try { data = JSON.parse(raw); }
    catch { return res.status(502).json({ error: 'LiraScope returned invalid JSON' }); }
    const groups = ['effectiveRates', 'marketRates', 'cbsRates'];
    let usd = null;
    for (const key of groups) {
      const rows = Array.isArray(data[key]) ? data[key] : [];
      usd = rows.find(x => String(x.currency || '').toUpperCase() === 'USD' &&
        Number(x.mid ?? x.sell ?? x.buy) > 0);
      if (usd) break;
    }
    if (!usd) return res.status(502).json({ error: 'USD rate missing in LiraScope response' });
    const value = Number(usd.mid ?? usd.sell ?? usd.buy);
    return res.status(200).json({
      rate: value,
      timestampUtc: usd.timestampUtc || data.timestampUtc || null,
      source: 'LiraScope'
    });
  } catch (error) {
    return res.status(502).json({
      error: error && error.name === 'TimeoutError' ? 'LiraScope request timed out' : 'Cannot reach LiraScope from server'
    });
  }
}
