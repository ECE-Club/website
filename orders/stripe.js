// Card payments: who may pay, what Stripe is asked for, and what its answer means. No Google calls.
// A paid card session becomes an ordinary Payments row, so matchPayment is still the only way to "paid".

const SESSION_MS = 31 * 60 * 1000;
const WINDOW_MS = 10 * 60 * 1000;
const inCents = (value) => Math.round(Number(value) * 100);
// A session id is kept as it is while Stripe may still take money on it, and as done:<id> after.
const openSession = (order) => (String(order['Card Session']).startsWith('cs_') ? String(order['Card Session']) : '');
const partRows = (db, order) => (db.Payments || []).filter((p) => p.Result === 'partial' && String(p['Order Code']) === String(order.Code));

// Not after a part payment by e-transfer: the card would charge the whole amount again.
function canPayByCard(db, order, now) {
  const sale = db.Sales.find((s) => String(s.Slug) === String(order.Sale));
  return Boolean(sale) && String(sale.Card).toLowerCase() === 'yes' && String(order.Status).toLowerCase() === 'waiting'
    && inCents(order['Card Total']) > 0 && new Date(order.Deadline).getTime() > now.getTime() && !partRows(db, order).length;
}

// The form Stripe expects. The key makes two taps give one session; it changes once a session is over.
// Stripe refuses a key sent again with a different form, so the expiry only moves when the key does.
function sessionRequest(order, saleName, site, now) {
  const slot = Math.floor(now.getTime() / WINDOW_MS);
  const back = `${site}/order#${order.Token}`;
  return {
    idempotencyKey: `${order.Token}:${order['Card Session'] || 'first'}:${slot}`,
    form: {
      mode: 'payment', 'payment_method_types[0]': 'card', client_reference_id: String(order.Token), customer_email: String(order.Email),
      'line_items[0][quantity]': '1', 'line_items[0][price_data][currency]': 'cad',
      'line_items[0][price_data][unit_amount]': String(inCents(order['Card Total'])),
      'line_items[0][price_data][product_data][name]': `${saleName}, order ${order.Code}`,
      'payment_intent_data[description]': `${saleName}, order ${order.Code}`,
      expires_at: String(((slot + 1) * WINDOW_MS + SESSION_MS) / 1000),
      success_url: `${site}/order?card=done#${order.Token}`, cancel_url: back,
    },
  };
}

// What to save for the sessions Stripe described, by id.
function cardChanges(db, sessions, now) {
  const changes = [];
  db.Orders.forEach((order) => {
    const id = openSession(order);
    const session = sessions[id];
    if (!id || !session) return;
    const paid = session.payment_status === 'paid';
    if (!paid && session.status !== 'expired') return;
    changes.push({ tab: 'Orders', where: { Code: order.Code, 'Card Session': id }, set: { 'Card Session': `done:${id}` } });
    const reference = String(session.payment_intent || '');
    if (!paid || db.Payments.some((p) => String(p.Reference) === reference)) return;
    const right = session.currency === 'cad' && session.amount_total === inCents(order['Card Total']);
    const payer = session.customer_details || {};
    changes.push({
      tab: 'Payments',
      row: {
        Ready: true, Reference: reference, Method: 'card', Amount: session.amount_total / 100, Sender: String(payer.name || payer.email || ''),
        Message: String(order.Code), Received: now, 'Approved Order': right ? String(order.Code) : '',
        Result: right ? '' : 'flagged: card amount', 'Order Code': right ? '' : String(order.Code), Note: '',
      },
    });
    // Anything sent by e-transfer as well has to go back.
    partRows(db, order).forEach((p) => changes.push({
      tab: 'Payments', where: { Reference: p.Reference, Result: 'partial' }, set: { Result: 'flagged: paid by card, refund due' },
    }));
  });
  return changes;
}

// Sessions still open for an order that no longer wants money.
const toExpire = (db, sessions) => db.Orders
  .filter((o) => String(o.Status).toLowerCase() !== 'waiting' && sessions[openSession(o)] && sessions[openSession(o)].status === 'open')
  .map(openSession);

if (typeof module !== 'undefined') module.exports = { openSession, canPayByCard, sessionRequest, cardChanges, toExpire };
