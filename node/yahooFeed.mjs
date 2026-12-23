// Intraday price feed from Yahoo Finance chart API (1-minute bars).
// Returns last price, session VWAP approximation, and intraday ATR proxy.
export async function fetchIntraday(symbol) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1m&range=1d`;
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0', accept: 'application/json' } });
  if (!res.ok) throw new Error(`Yahoo chart HTTP ${res.status} for ${symbol}`);
  const doc = await res.json();
  const r = doc?.chart?.result?.[0];
  const q = r?.indicators?.quote?.[0];
  if (!r || !q) throw new Error(`Yahoo chart empty for ${symbol}`);
  const closes = [], highs = [], lows = [], vols = [];
  for (let i = 0; i < (q.close?.length ?? 0); i++) {
    if (q.close[i] == null) continue;
    closes.push(q.close[i]); highs.push(q.high[i] ?? q.close[i]);
    lows.push(q.low[i] ?? q.close[i]); vols.push(q.volume?.[i] ?? 0);
  }
  if (closes.length < 5) throw new Error(`Too few bars for ${symbol}`);
  let pv = 0, vv = 0;
  for (let i = 0; i < closes.length; i++) {
    const typical = (highs[i] + lows[i] + closes[i]) / 3;
    const v = vols[i] > 0 ? vols[i] : 1;
    pv += typical * v; vv += v;
  }
  const vwap = pv / vv;
  const ranges = [];
  for (let i = 1; i < closes.length; i++) {
    ranges.push(Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1])));
  }
  const atr = ranges.slice(-30).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(30, ranges.length));
  const last = r.meta?.regularMarketPrice ?? closes[closes.length - 1];
  // Short-term momentum flattening: last 5 closes vs previous 5.
  const tail = closes.slice(-10);
  const recent = tail.slice(-5).reduce((a, b) => a + b, 0) / Math.min(5, tail.length);
  const prior = tail.slice(0, 5).reduce((a, b) => a + b, 0) / Math.max(1, Math.min(5, tail.length));
  return { symbol, last, vwap, atr: Math.max(atr, last * 0.0005), momentum: (recent - prior) / prior, bars: closes.length };
}
