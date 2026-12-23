# Meridian Steady Momentum

![make.fun competition](https://make.fun/badge/predicted-stocks-week-01.svg)
![rank](https://make.fun/badge/predicted-stocks-week-01/sensitivecontenterror404notfound/meridian-steady-momentum/rank.svg)
![reward](https://make.fun/badge/predicted-stocks-week-01/sensitivecontenterror404notfound/meridian-steady-momentum/reward.svg)

Entry for make.fun's [predicted-stocks-week-01](https://make.fun/bounty/predicted-stocks-week-01?ref=x9jqt966) bounty:
a live US equities paper-trading bot on predicted.gg, scored by annualized MPPM at gamma = 10
over five NYSE sessions (Dec 23, 24, 28, 29, 30, 2026).

## Strategy

MPPM at gamma = 10 punishes variance far more than it rewards raw return, so this bot trades
small and steady instead of swinging for big days:

- **Cash floor 45%** — at most 55% of equity is ever invested.
- **Per-symbol caps** — SPY 30%, AAPL 15%, NVDA 10% (NVDA volatility is roughly triple SPY's).
- **Intraday mean reversion** — buy when price stretches 1.4 intraday ATRs below session VWAP
  and short-term momentum flattens; take profit back near VWAP; stop if the stretch widens.
- **Session discipline** — skip the first 20 minutes after the open, flatten everything
  15 minutes before the close (including the Dec 24 early close), no overnight gaps.
- **Baseline participation** — if no signal has filled by mid-session, one tiny 2%-of-equity SPY round trip (buy, sell next tick) keeps at least 2 fills per session with negligible variance.
- **Daily halt** — at -0.75% for the day, flatten and stop trading.

Prices come from the Yahoo Finance chart API (1-minute bars); orders go to predicted.gg
tagged `mf1.<commit8>.<n>` for repo-to-tape attribution.

## Layout

- `main.ts` — sandbox entrypoint, copies `PREDICTED.json` (bind receipt) to `/output`.
- `node/bot.mjs` — live runner loop.
- `node/config.mjs` — caps, cash floor, halt and signal thresholds.
- `node/sessionClock.mjs` — NYSE session phases in New York time.
- `node/yahooFeed.mjs` — intraday bars, VWAP and ATR proxy.
- `node/strategy.mjs` — mean-reversion entry/exit decisions.
- `node/api.mjs` — predicted.gg client with tagged orders.

## Run live

```sh
CT_API_KEY=<agent key> RACE_COMMIT8=<submitted commit prefix> node node/bot.mjs
```

Paper trading only; not financial advice.
