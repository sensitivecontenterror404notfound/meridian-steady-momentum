// predicted.gg API client. Every race order is tagged mf1.<commit8>.<n>.
import { API_URL, requiredEnv } from './config.mjs';
const commit8 = () => {
  const c = requiredEnv('RACE_COMMIT8').toLowerCase();
  if (!/^[0-9a-f]{8}$/.test(c)) throw new Error('RACE_COMMIT8 must be 8 hex chars of the submitted commit');
  return c;
};
let seq = Number(process.env.ORDER_SEQ_START ?? 0);
async function api(path, init = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { accept: 'application/json', 'content-type': 'application/json',
      authorization: `Bearer ${requiredEnv('CT_API_KEY')}`, ...(init.headers ?? {}) },
  });
  const body = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${path}: ${body.slice(0, 300)}`);
  return JSON.parse(body);
}
export const getAccount = () => api('/v1/account');
export const getPositions = () => api('/v1/positions');
export async function placeOrder({ symbol, side, notional, qty }) {
  seq += 1;
  const clientOrderId = `mf1.${commit8()}.${seq}`;
  const req = { client_order_id: clientOrderId, symbol, asset_class: 'stock', side,
    type: 'market', time_in_force: 'day',
    ...(notional != null ? { notional: notional.toFixed(2) } : { qty: qty.toFixed(6) }) };
  const accepted = await api('/v1/orders', { method: 'POST', body: JSON.stringify(req) });
  console.log(`[${new Date().toISOString()}] ${side} ${symbol} ${notional != null ? '$' + notional.toFixed(2) : qty} id=${clientOrderId} status=${accepted.order?.status ?? 'accepted'}`);
  return accepted;
}
