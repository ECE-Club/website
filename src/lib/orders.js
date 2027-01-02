import { ORDERS_URL } from '../config';

// How long to wait for a reply. The script itself may keep an order waiting for 100 seconds.
const LIMIT_MS = { order: 120000 };
const USUAL_LIMIT_MS = 30000;

// The one way the site talks to the ordering script. Plain text, so the browser sends no
// preflight request, which Apps Script cannot answer. Always resolves: a network failure
// no reply in time, or Google's HTML error page counts as busy.
export async function callOrders(action, data) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), LIMIT_MS[action] || USUAL_LIMIT_MS);
  try {
    const response = await fetch(ORDERS_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...data, action }), signal: stop.signal,
    });
    return await response.json();
  } catch {
    return { ok: false, reason: 'busy', message: 'We could not reach the ticket system. Check your connection and try again.' };
  } finally {
    clearTimeout(timer);
  }
}
