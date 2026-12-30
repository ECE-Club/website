import { ORDERS_URL } from '../config';

// The one way the site talks to the ordering script. Plain text, so the browser sends no
// preflight request, which Apps Script cannot answer. Always resolves: a network failure
// or Google's HTML error page counts as busy.
export async function callOrders(action, data) {
  try {
    const response = await fetch(ORDERS_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ ...data, action }),
    });
    return await response.json();
  } catch {
    return { ok: false, reason: 'busy', message: 'We could not reach the ticket system. Check your connection and try again.' };
  }
}
