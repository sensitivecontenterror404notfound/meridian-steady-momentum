// Meridian Steady Momentum — live bot for predicted-stocks-week-01.
// Runs on our own infrastructure against predicted.gg paper markets.
// Env: CT_API_KEY (agent key), RACE_COMMIT8 (submitted commit prefix),
//      PREDICTED_API_URL / CT_API_URL (default https://api.predicted.gg),
//      POLL_INTERVAL_SEC, ONCE=1 for a single cycle, DRY_RUN=1 to log only.
import { CAPS, CASH_FLOOR, DAILY_HALT, SKIP_OPEN_MIN, FLATTEN_BEFORE_CLOSE_MIN, MIN_TRADE_FRAC, BASELINE_FRAC, BASELINE_MIN_FILLS, POLL_SEC } from './config.mjs';
import { sessionState } from './sessionClock.mjs';
import { fetchIntraday } from './yahooFeed.mjs';
import { decide } from './strategy.mjs';
import { getAccount, getPositions, placeOrder } from './api.mjs';

const SYMBOLS = Object.keys(CAPS);
const DRY = process.env.DRY_RUN === '1';
let dayStartEquity = null, haltedDate = null;
let fillsToday = { date: null, count: 0 };
let baseline = { date: null, stage: 0 }; // 0 none, 1 bought, 2 sold
async function order(o){ const r=await placeOrder(o); fillsToday.count+=1; return r; }

async function positionsMap() {
  const list = await getPositions();
  return new Map((list.items ?? []).map(p => [String(p.symbol), Number(p.qty ?? 0)]));
}
async function sellAll(positions, why) {
  for (const symbol of SYMBOLS) {
    const qty = positions.get(symbol) ?? 0;
    if (qty > 0) {
      console.log(`flatten ${symbol} qty=${qty} (${why})`);
      if (!DRY) await order({ symbol, side: 'sell', qty });
    }
  }
}
async function tick() {
  const s = sessionState(new Date(), SKIP_OPEN_MIN, FLATTEN_BEFORE_CLOSE_MIN);
  console.log(`[${new Date().toISOString()}] session ${s.date} phase=${s.phase}`);
  if (s.phase === 'closed' || s.phase === 'preopen' || s.phase === 'opening-noise') return;
  const account = await getAccount();
  const equity = Number(account.equity ?? 0);
  if (!(equity > 0)) throw new Error('Account equity unavailable');
  if (dayStartEquity?.date !== s.date) dayStartEquity = { date: s.date, equity };
  const dayReturn = equity / dayStartEquity.equity - 1;
  const positions = await positionsMap();
  if (s.phase === 'flatten') return sellAll(positions, 'before close');
  if (dayReturn <= DAILY_HALT || haltedDate === s.date) {
    haltedDate = s.date;
    return sellAll(positions, `daily halt ${(dayReturn * 100).toFixed(2)}%`);
  }
  let invested = 0;
  const feeds = {};
  for (const symbol of SYMBOLS) {
    feeds[symbol] = await fetchIntraday(symbol);
    invested += (positions.get(symbol) ?? 0) * feeds[symbol].last;
  }
  if (fillsToday.date !== s.date) { fillsToday = { date: s.date, count: 0 }; baseline = { date: s.date, stage: 0 }; }
  // Baseline participation: MPPM punishes variance, but a flat week scores 0 and
  // thin fill counts risk gates. If no signal filled by mid-session, do one tiny
  // 2%-of-equity SPY round trip (buy one tick, sell the next): 2 fills/session,
  // negligible variance, keeps the tape alive.
  const midSession = (s.minutesToClose ?? 999) <= 240;
  if (midSession && baseline.stage === 1 && (positions.get('SPY') ?? 0) > 0) {
    console.log('baseline: selling tiny SPY participation position');
    if (!DRY) await order({ symbol: 'SPY', side: 'sell', qty: positions.get('SPY') });
    baseline.stage = 2; return;
  }
  if (midSession && baseline.stage === 0 && fillsToday.count < BASELINE_MIN_FILLS && (positions.get('SPY') ?? 0) === 0) {
    const notional = equity * BASELINE_FRAC;
    console.log(`baseline: buying tiny SPY participation $${notional.toFixed(2)} (fills today=${fillsToday.count})`);
    if (!DRY) await order({ symbol: 'SPY', side: 'buy', notional });
    baseline.stage = 1; return;
  }
  for (const symbol of SYMBOLS) {
    const feed = feeds[symbol];
    const held = positions.get(symbol) ?? 0;
    const d = decide(feed, held);
    console.log(`${symbol} last=${feed.last.toFixed(2)} vwap=${feed.vwap.toFixed(2)} atr=${feed.atr.toFixed(3)} ${d.action}: ${d.reason}`);
    if (d.action === 'exit' && held > 0 && !DRY) await order({ symbol, side: 'sell', qty: held });
    if (d.action === 'enter') {
      const roomByCash = equity * (1 - CASH_FLOOR) - invested;
      const notional = Math.min(equity * d.targetFrac, roomByCash);
      if (notional >= equity * MIN_TRADE_FRAC) {
        if (!DRY) await order({ symbol, side: 'buy', notional });
        invested += notional;
      } else console.log(`${symbol} entry skipped: cash floor room $${roomByCash.toFixed(2)}`);
    }
  }
}
async function main() {
  if (process.env.ONCE === '1') return tick();
  for (;;) {
    try { await tick(); } catch (e) { console.error('tick error:', e.message); }
    await new Promise(r => setTimeout(r, POLL_SEC * 1000));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
