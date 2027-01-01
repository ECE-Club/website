// The only place that talks to Stripe. Nothing happens until Script Properties holds STRIPE_KEY,
// a restricted key that can only use Checkout Sessions.

const stripeKey = () => properties().getProperty('STRIPE_KEY');

function stripeCall(path, form, idempotencyKey) {
  const headers = { Authorization: `Bearer ${stripeKey()}` };
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  const response = UrlFetchApp.fetch(`https://api.stripe.com/v1/${path}`, {
    method: form ? 'post' : 'get', payload: form || undefined, headers, muteHttpExceptions: true,
  });
  const body = JSON.parse(response.getContentText());
  // The message only: never the request, which holds the key.
  if (response.getResponseCode() >= 300) throw new Error(`Stripe: ${body.error ? body.error.message : response.getResponseCode()}`);
  return body;
}

// The order page offers a card only when Stripe is set up and this order may use it.
function view(token) {
  const db = readTabs(VIEW_TABS);
  const answer = orderView(db, token);
  if (answer.ok) answer.order.card = Boolean(stripeKey()) && canPayByCard(db, findOrder(db, token), new Date());
  return answer;
}

// The order page's "Pay by card". Stripe is asked outside the lock.
function startCard(token) {
  const now = new Date();
  const db = readTabs(VIEW_TABS);
  const order = findOrder(db, token);
  if (!stripeKey() || !order || !canPayByCard(db, order, now)) return failure('card', 'This order cannot be paid by card.');
  const existing = openSession(order);
  if (existing) {
    const session = stripeCall(`checkout/sessions/${existing}`);
    if (session.status === 'open') return { ok: true, url: session.url };
    return failure('busy', 'Your last card payment is still being checked. Try again in a minute.');
  }
  const sale = db.Sales.find((s) => String(s.Slug) === String(order.Sale));
  const request = sessionRequest(order, String(sale.Name), properties().getProperty('SITE_URL') || SITE, now);
  const session = stripeCall('checkout/sessions', request.form, request.idempotencyKey);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Only over the value read above: a slower second tap must not replace a session already handed out.
    write([{ tab: 'Orders', where: { Code: order.Code, 'Card Session': order['Card Session'] || '' }, set: { 'Card Session': session.id } }]);
  } finally {
    lock.releaseLock();
  }
  return { ok: true, url: session.url };
}

// Asks about every open session, by id. One that cannot be read is asked again next minute.
function askStripe(db) {
  const sessions = {};
  if (!stripeKey()) return sessions;
  db.Orders.map(openSession).filter(Boolean).forEach((id) => {
    try {
      sessions[id] = stripeCall(`checkout/sessions/${id}`);
    } catch (error) {
      console.error(error.stack || error);
    }
  });
  return sessions;
}

function expireSessions(db, sessions) {
  toExpire(db, sessions).forEach((id) => {
    try {
      stripeCall(`checkout/sessions/${id}/expire`, {});
    } catch (error) {
      console.error(error.stack || error);
    }
  });
}
