// Meridian Steady Momentum — strategy constants.
// Scoring is annualized MPPM at gamma = 10, which heavily penalizes variance,
// so the design goal is small, steady daily gains with a large cash buffer.
export const CAPS = { SPY: 0.30, AAPL: 0.15, NVDA: 0.10 }; // max equity fraction per symbol
export const CASH_FLOOR = 0.45;        // never invest more than 55% of equity
export const DAILY_HALT = -0.0075;     // flatten and stop for the day at -0.75%
export const SKIP_OPEN_MIN = 20;       // ignore the noisy first 20 minutes
export const FLATTEN_BEFORE_CLOSE_MIN = 15; // no overnight gap risk
export const ENTRY_Z = 1.4;            // enter when price is this many ATRs below VWAP
export const EXIT_Z = 0.25;            // take profit when price returns near VWAP
export const STOP_Z = 2.6;             // cut if the stretch keeps widening
export const MIN_TRADE_FRAC = 0.01;
export const BASELINE_FRAC = 0.02; // tiny SPY participation round trip if no fills by mid-session
export const BASELINE_MIN_FILLS = 2; // target at least 2 fills per session (10 over the race)    // ignore rebalances under 1% of equity
export const POLL_SEC = Math.max(30, Number(process.env.POLL_INTERVAL_SEC ?? 180));
export const API_URL = (process.env.PREDICTED_API_URL || process.env.CT_API_URL || 'https://api.predicted.gg').replace(/\/+$/, '');
export function requiredEnv(name) {
  const v = process.env[name]?.trim();
  if (!v) throw new Error(`Missing required environment variable: ${name}`);
  return v;
}
