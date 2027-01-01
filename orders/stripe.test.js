const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('./stripe');

const now = new Date('2027-01-05T12:00:00Z');
const order = (over) => ({
  Token: 'tok', Code: '4K7D2R', Sale: 'dance', Status: 'waiting', Email: 'john@example.com', 'Card Total': 130,
  Deadline: new Date('2027-01-07T12:00:00Z'), 'Card Session': '', ...over,
});
const book = (o, payments = []) => ({ Sales: [{ Slug: 'dance', Card: 'yes' }], Orders: [o], Payments: payments });
const part = { Reference: 'R1', Result: 'partial', 'Order Code': '4K7D2R', Amount: 10 };
const session = (over) => ({ status: 'complete', payment_status: 'paid', payment_intent: 'pi_1', currency: 'cad', amount_total: 13000, ...over });

test('card is offered only to a waiting, unexpired, not part-paid order of a card sale', () => {
  assert.equal(s.canPayByCard(book(order()), order(), now), true);
  for (const o of [order({ Status: 'paid' }), order({ 'Card Total': 0 }), order({ Deadline: new Date('2027-01-01') })]) {
    assert.equal(s.canPayByCard(book(o), o, now), false);
  }
  assert.equal(s.canPayByCard(book(order(), [part]), order(), now), false);
  assert.equal(s.canPayByCard({ ...book(order()), Sales: [{ Slug: 'dance', Card: '' }] }, order(), now), false);
});

test('the request asks for the card total in cents and changes its key after a finished session', () => {
  const first = s.sessionRequest(order(), 'Dance', 'https://site.test', now);
  assert.equal(first.form['line_items[0][price_data][unit_amount]'], '13000');
  assert.equal(first.form.success_url, 'https://site.test/order?card=done#tok');
  const slot = now.getTime() / 600000;
  assert.equal(first.idempotencyKey, `tok:first:${slot}`);
  assert.equal(s.sessionRequest(order({ 'Card Session': 'done:cs_1' }), 'Dance', 'x', now).idempotencyKey, `tok:done:cs_1:${slot}`);
});

test('two taps inside ten minutes ask for exactly the same thing, and the next window does not', () => {
  const at = (ms) => s.sessionRequest(order(), 'Dance', 'x', new Date(now.getTime() + ms));
  assert.deepEqual(at(599999), at(0));
  assert.notEqual(at(600000).idempotencyKey, at(0).idempotencyKey);
  for (const ms of [0, 599999]) {
    const left = Number(at(ms).form.expires_at) * 1000 - (now.getTime() + ms);
    assert.ok(left > 30 * 60000 && left <= 41 * 60000);
  }
});

test('a paid session becomes one approved Payments row, and part payments are to be refunded', () => {
  const o = order({ 'Card Session': 'cs_1' });
  const changes = s.cardChanges(book(o, [part]), { cs_1: session() }, now);
  assert.equal(changes[0].set['Card Session'], 'done:cs_1');
  assert.equal(changes[1].row['Approved Order'], '4K7D2R');
  assert.equal(changes[1].row.Amount, 130);
  assert.equal(changes[2].set.Result, 'flagged: paid by card, refund due');
  const again = s.cardChanges(book(o, [{ Reference: 'pi_1' }]), { cs_1: session() }, now);
  assert.equal(again.length, 1);
});

test('a wrong amount is flagged, an expired session is closed, an open one is left', () => {
  const o = order({ 'Card Session': 'cs_1' });
  assert.equal(s.cardChanges(book(o), { cs_1: session({ amount_total: 100 }) }, now)[1].row.Result, 'flagged: card amount');
  assert.equal(s.cardChanges(book(o), { cs_1: session({ status: 'expired', payment_status: 'unpaid' }) }, now).length, 1);
  const open = session({ status: 'open', payment_status: 'unpaid' });
  assert.equal(s.cardChanges(book(o), { cs_1: open }, now).length, 0);
  assert.deepEqual(s.toExpire(book(o), { cs_1: open }), []);
  assert.deepEqual(s.toExpire(book(order({ Status: 'paid', 'Card Session': 'cs_1' })), { cs_1: open }), ['cs_1']);
});
