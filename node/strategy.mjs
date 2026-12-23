// Mean-reversion decision: buy a stretched dip below VWAP, sell back near VWAP.
// Long-only, sized by per-symbol caps; a held position exits on profit, stop, or flatten.
import { CAPS, ENTRY_Z, EXIT_Z, STOP_Z } from './config.mjs';
export function decide(feed, heldQty) {
  const z = (feed.last - feed.vwap) / feed.atr; // negative = below VWAP
  const cap = CAPS[feed.symbol] ?? 0;
  if (heldQty > 0) {
    if (z >= -EXIT_Z) return { action: 'exit', reason: `reverted to VWAP z=${z.toFixed(2)}`, z };
    if (z <= -STOP_Z) return { action: 'exit', reason: `stop, stretch widening z=${z.toFixed(2)}`, z };
    return { action: 'hold', reason: `waiting z=${z.toFixed(2)}`, z };
  }
  if (cap > 0 && z <= -ENTRY_Z && feed.momentum > -0.001) {
    return { action: 'enter', reason: `dip below VWAP z=${z.toFixed(2)}`, z, targetFrac: cap };
  }
  return { action: 'wait', reason: `no stretch z=${z.toFixed(2)}`, z };
}
