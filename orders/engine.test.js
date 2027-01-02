const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('./engine');

const NOW = new Date('2027-01-10T12:00:00Z');
const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';

// A small repeatable random source.
const seeded = (seed = 1) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const sale = (over) => ({
  Slug: 'dance', Name: 'Test Dance', Type: 'Dinner Dance', Kind: 'ticket', Status: 'open',
  Opens: '2027-01-01T00:00:00Z', Closes: '2027-02-01T00:00:00Z', Capacity: '', 'Hours To Pay': '',
  'Max Per Order': '', 'E-transfer Discount': 5, 'Discount Per': 'item', Card: 'yes', Guests: 'yes',
  Questions: '', Details: '', ...over,
});
const item = (over) => ({ Sale: 'dance', Name: 'Ticket', Option: '', Price: 130, Limit: '', Show: '', ...over });
const db = (over = {}) => ({
  Types: [{ Name: 'Dinner Dance' }], Sales: [sale()], Items: [item()],
  Orders: [], Lines: [], Payments: [], Discounts: [], ...over,
});
const line = (over) => ({ item: 'Ticket', option: '', person: 'Pat Example', email: 'pat@example.com', answers: {}, ...over });
const request = (over) => ({
  token: T1, slug: 'dance', buyerType: 'student', name: 'John Doe', email: 'john@example.com', phone: '',
  hostName: '', hostEmail: '', discountCode: '', lines: [line()], ...over,
});
const order = (over) => ({
  Token: T1, Code: '4K7D2R', Type: 'Dinner Dance', Sale: 'dance', Kind: 'ticket', Name: 'John Doe',
  Email: 'john@example.com', Total: 125, 'Card Total': 130, Status: 'waiting', 'Paid Reference': '',
  'Collected At': '', 'Discount Code': '', ...over,
});
const seat = (over) => ({
  Token: T2, Order: '4K7D2R', Item: 'Ticket', Option: '', Price: 130, Person: 'Pat Example',
  Email: 'pat@example.com', Admitted: false, 'Used At': '', ...over,
});
// Place an order and apply it, as main.js does.
const place = (data, req, random = seeded()) => {
  const out = e.placeOrder(data, req, NOW, random);
  if (out.ok) e.apply(data, out.changes);
  return out;
};

test('a typo in a limit means none left, and an item with a typo for a price is hidden', () => {
  const data = db({ Sales: [sale({ Capacity: '100 seats' })] });
  assert.equal(e.saleView(data, 'dance', NOW).sale.state, 'sold_out');
  assert.equal(place(data, request()).ok, false);
  const items = db({ Items: [item({ Limit: 'ten' }), item({ Name: 'Free?', Price: 'TBD' })] });
  assert.deepEqual(e.saleView(items, 'dance', NOW).sale.items.map((i) => [i.name, i.left]), [['Ticket', 0]]);
});

// readRequest
const read = (body) => e.readRequest(typeof body === 'string' ? body : JSON.stringify(body));
const orderBody = (over) => ({ action: 'order', captcha: 'x', ...request(), ...over });

test('readRequest refuses big, broken and unknown requests', () => {
  assert.equal(read('x'.repeat(9000)).reason, 'invalid');
  assert.equal(read(orderBody({ pad: '李'.repeat(3000) })).reason, 'invalid');
  assert.equal(read('not json').reason, 'invalid');
  assert.equal(read('null').reason, 'invalid');
  assert.equal(read({ action: 'delete' }).reason, 'invalid');
  assert.equal(read({ action: 'constructor' }).reason, 'invalid');
});

test('readRequest keeps only the expected fields', () => {
  const out = read(orderBody({ total: 0, status: 'paid', lines: [line({ price: 0 })] }));
  assert.equal(out.ok, true);
  assert.deepEqual(out.request, { action: 'order', captcha: 'x', ...request() });
  assert.deepEqual(read({ action: 'view', token: T1, x: 1 }).request, { action: 'view', token: T1 });
  assert.deepEqual(read({ action: 'sale', slug: 'dance' }).request, { action: 'sale', slug: 'dance' });
  const scanned = { action: 'checkin', token: T1, door: 'd', scan: T2, sale: 'dance' };
  assert.deepEqual(read(scanned).request, scanned);
  assert.equal(read({ ...scanned, sale: undefined }).request.sale, '');
  assert.equal(read({ ...scanned, sale: 'x'.repeat(81) }).ok, false);
  assert.equal(read({ ...scanned, scan: 'x' }).ok, false);
});

test('readRequest refuses bad values', () => {
  const bad = [
    { name: 5 }, { token: 'abc' }, { email: 'john' }, { phone: 'call me' }, { buyerType: 'alumni' },
    { name: 'a'.repeat(81) }, { name: '' }, { name: 'John\u0007Doe' }, { name: 'visit www.spam.com' },
    { name: 'http://spam' }, { name: 'spam.ca' }, { lines: [] }, { lines: Array(6).fill(line()) },
    { lines: 'x' }, { lines: [null] }, { lines: [line({ person: 'a\nb' })] }, { lines: [line({ email: 'pat' })] },
    { lines: [line({ answers: { q: 'a'.repeat(301) } })] }, { lines: [line({ answers: { q: 1 } })] },
    { buyerType: 'guest' }, { buyerType: 'staff', email: 'john@example.com' },
    { buyerType: 'staff', email: 'john@notutoronto.ca' },
  ];
  for (const over of bad) assert.equal(read(orderBody(over)).reason, 'invalid', JSON.stringify(over));
});

test('readRequest takes any song title but no blanks, links or long text', () => {
  const song = { action: 'song', token: '11111111-1111-4111-8111-111111111111', song: '1999', artist: 'Prince', captcha: 'x' };
  ['1999', '22', 'Señorita', '(I Can\'t Get No) Satisfaction', '가나다', '???'].forEach((title) => assert.equal(read({ ...song, song: title }).ok, true, title));
  ['', '  ', 'https://example.com', 'spam.com', 'a'.repeat(101), 'two\nlines'].forEach((title) => {
    assert.equal(read({ ...song, song: title }).ok, false, title);
    assert.equal(read({ ...song, artist: title }).ok, false, title);
  });
});

test('readRequest passes real names, staff and guests', () => {
  for (const name of ['José Silva', "Sean O'Neil", '李 明', 'John Doe Jr.', 'Mary-Jane St. Cyr', 'Ana Maria de la Cruz']) {
    assert.equal(read(orderBody({ name })).ok, true, name);
  }
  assert.equal(read(orderBody({ buyerType: 'staff', email: 'a.b@ece.utoronto.ca' })).ok, true);
  assert.equal(read(orderBody({ buyerType: 'guest', hostName: 'Sam Host', phone: '+1 (416) 555-0100' })).ok, true);
});

test('a first and a last name are required for the buyer, the host and each ticket', () => {
  for (const bad of ['John', 'John -', 'John 2', '  John  ']) {
    assert.equal(read(orderBody({ name: bad })).ok, false, bad);
    assert.equal(read(orderBody({ lines: [line({ person: bad })] })).ok, false, bad);
    assert.equal(read(orderBody({ buyerType: 'guest', hostName: bad })).ok, false, bad);
  }
});

// saleView
test('saleView hides drafts and unknown sales', () => {
  assert.equal(e.saleView(db(), 'nope', NOW).reason, 'not_found');
  assert.equal(e.saleView(db({ Sales: [sale({ Status: 'draft' })] }), 'dance', NOW).reason, 'not_found');
});

test('saleView says why a sale is not open', () => {
  const state = (over) => e.saleView(db({ Sales: [sale(over)] }), 'dance', NOW).sale.state;
  assert.equal(state({}), 'open');
  assert.equal(state({ Opens: '2027-03-01T00:00:00Z' }), 'early');
  assert.equal(state({ Closes: '2027-01-02T00:00:00Z' }), 'closed');
  assert.equal(state({ Status: 'paused' }), 'paused');
  assert.equal(state({ Capacity: 0 }), 'sold_out');
});

test('nothing is sold from April 29 to September 2, unless the sale opens inside the break', () => {
  const view = (day, over) => {
    const s = e.saleView(db({ Sales: [sale({ Closes: '', ...over })] }), 'dance', new Date(`${day}T12:00:00-04:00`)).sale;
    return [s.state, s.opens.slice(0, 10)];
  };
  assert.deepEqual(view('2027-04-28'), ['open', '2027-01-01']);
  for (const day of ['2027-04-29', '2027-06-15', '2027-09-02']) assert.deepEqual(view(day), ['early', '2027-09-03'], day);
  assert.equal(view('2027-09-03')[0], 'open');
  assert.equal(view('2027-06-15', { Kind: 'merch' })[0], 'early');
  assert.equal(view('2027-06-15', { Opens: '2027-06-01T12:00:00Z' })[0], 'open');
  assert.equal(view('2028-06-15', { Opens: '2027-06-01T12:00:00Z' })[0], 'early');
  assert.equal(view('2027-05-10', { Closes: '2027-05-15T00:00:00Z' })[0], 'closed');
});

test('saleView shows what is left, in the agreed shape, without buyers', () => {
  const data = db({
    Sales: [sale({ Capacity: 10, Questions: 'Meal; Table ' })],
    Items: [item({ Limit: 3 }), item({ Name: 'Hidden', Show: 'no' })],
    Orders: [order()], Lines: [seat()],
  });
  const out = e.saleView(data, 'dance', NOW);
  assert.deepEqual(out.sale, {
    slug: 'dance', name: 'Test Dance', type: 'Dinner Dance', kind: 'ticket', state: 'open',
    opens: '2027-01-01T00:00:00.000Z', closes: '2027-02-01T00:00:00.000Z', details: '',
    etransferDiscount: 5, discountPer: 'item', card: true, guests: true, starts: '', ends: '', venue: '', image: '', questions: ['Meal', 'Table'],
    maxPerOrder: 5, left: 9, items: [{ name: 'Ticket', option: '', price: 130, details: '', left: 2 }],
    capacity: 10, sold: 0, soldToday: 0,
  });
  assert.doesNotMatch(JSON.stringify(out), /John|Pat|example/);
});

test('saleView counts paid tickets, not orders, in all and today in Toronto', () => {
  const paid = (Code, at, over) => order({ Token: Code, Code, Status: 'paid', 'Paid At': at, ...over });
  const seats = (Order, n) => Array.from({ length: n }, () => seat({ Order }));
  const now = new Date('2027-01-10T12:00:00-05:00');
  const data = db({
    Orders: [paid('A', new Date('2027-01-10T00:30:00-05:00')), paid('B', new Date('2027-01-09T23:30:00-05:00')), order({ Code: 'C' }), paid('D', now, { Status: 'refunded' })],
    Lines: [...seats('A', 4), ...seats('B', 2), ...seats('C', 3), ...seats('D', 1)],
  });
  const { sold, soldToday, capacity } = e.saleView(data, 'dance', now).sale;
  assert.deepEqual([sold, soldToday, capacity], [6, 4, null]);
});

test('questions can have choices, need a U of T email unless a guest, and check the age', () => {
  const YEAR = 'School year: 2T7, PEY, Guest';
  const AGE = 'Age on the day';
  const data = () => db({ Sales: [sale({ Questions: `${YEAR}; ${AGE}` })], Items: [item(), item({ Name: 'Drink (19+)' })] });
  const order = (year, age, over) => place(data(), request({ token: T2, lines: [line({ answers: { [YEAR]: year, [AGE]: age }, email: 'pat@mail.utoronto.ca', ...over })] }));
  const good = order('PEY', '18');
  assert.equal(good.ok, true);
  assert.equal(good.changes[0].row.Answers, 'School year: PEY; Age on the day: 18');
  assert.equal(order('Guest', '30', { email: 'pat@example.com' }).ok, true);
  assert.equal(order('Guest', '30', { email: '' }).ok, true);
  assert.equal(order('2T7', '30', { email: '' }).ok, false);
  assert.match(order('2T7', '20', { email: 'pat@example.com' }).message, /U of T email/);
  assert.match(order('4T9', '20').message, /School year/);
  assert.match(order('2T7', 'old').message, /number/);
  assert.match(order('2T7', '18', { item: 'Drink (19+)' }).message, /19 and over/);
  assert.equal(order('2T7', '19', { item: 'Drink (19+)' }).ok, true);
});

test('200 tickets sell and the 201st is refused', () => {
  const lines = Array.from({ length: 199 }, () => seat());
  const data = db({ Sales: [sale({ Capacity: 200 })], Orders: [order()], Lines: lines });
  assert.equal(place(data, request({ token: T2, lines: [line(), line()] })).reason, 'sold_out');
  assert.equal(place(data, request({ token: T2 })).ok, true);
  assert.equal(e.saleView(data, 'dance', NOW).sale.state, 'sold_out');
});

// placeOrder
test('the last seat sells once', () => {
  const data = db({ Sales: [sale({ Capacity: 1 })] });
  assert.equal(place(data, request()).ok, true);
  assert.equal(place(data, request({ token: T2, email: 'b@example.com' })).reason, 'sold_out');
});

test('item limit and sale capacity both hold', () => {
  const two = [line(), line()];
  assert.equal(place(db({ Items: [item({ Limit: 1 })] }), request({ lines: two })).reason, 'sold_out');
  assert.equal(place(db({ Sales: [sale({ Capacity: 1 })] }), request({ lines: two })).reason, 'sold_out');
});

test('void and refunded orders free seats, waiting and paid ones hold them', () => {
  for (const [Status, ok] of [['void', true], ['refunded', true], ['waiting', false], ['paid', false]]) {
    const data = db({ Sales: [sale({ Capacity: 1 })], Orders: [order({ Status, Token: T2 })], Lines: [seat()] });
    assert.equal(place(data, request({ email: 'b@example.com' })).ok, ok, Status);
  }
});

test('prices come from Items and the rows have the agreed columns', () => {
  const data = db({ Sales: [sale({ Questions: 'Meal' })] });
  const lines = [line({ price: 1, answers: { Meal: 'veg', extra: 'x' } })];
  const out = place(data, request({ lines }));
  assert.equal(out.order.total, 125);
  assert.equal(out.order.cardTotal, 130);
  assert.equal(data.Lines[0].Price, 130);
  assert.equal(data.Lines[0].Order, out.order.code);
  assert.equal(data.Lines[0].Answers, 'Meal: veg');
  assert.equal(data.Lines[0].Admitted, false);
  assert.ok(!('Sale' in data.Lines[0]) && !('Status' in data.Lines[0]));
  assert.deepEqual(out.changes.map((c) => c.tab), ['Lines', 'Orders']);
  assert.deepEqual(out.order.lines, [{ token: '', item: 'Ticket', option: '', price: 130, person: 'Pat Example' }]);
});

test('a blank limit is no limit', () => {
  const lines = Array(5).fill(line());
  assert.equal(place(db(), request({ lines })).ok, true);
});

test('refused: over Max Per Order, missing answer, unknown item, guests off, not open', () => {
  const why = (saleOver, reqOver) => place(db({ Sales: [sale(saleOver)] }), request(reqOver)).reason;
  assert.equal(why({ 'Max Per Order': 1 }, { lines: [line(), line()] }), 'limit');
  assert.equal(why({ 'Max Per Order': 9 }, { lines: Array(6).fill(line()) }), 'limit');
  assert.equal(why({ Questions: 'Meal' }, {}), 'invalid');
  assert.equal(why({}, { lines: [line({ item: 'Nothing' })] }), 'invalid');
  assert.equal(why({ Guests: '' }, { buyerType: 'guest' }), 'invalid');
  assert.equal(why({ Questions: '' }, { lines: [line({ email: '' })] }), 'invalid');
  assert.equal(why({ Status: 'paused' }, {}), 'not_open');
  assert.equal(why({ Status: 'draft' }, {}), 'not_found');
});

test('a third waiting order for one email is refused', () => {
  const data = db();
  const random = seeded();
  assert.equal(place(data, request(), random).ok, true);
  assert.equal(place(data, request({ token: T2 }), random).ok, true);
  assert.equal(place(data, request({ token: T2.replace(/^2/, '3'), email: 'JOHN@example.com' }), random).reason, 'too_many');
});

test('the same token gives the same order back', () => {
  const data = db({ Sales: [sale({ Capacity: 1 })] });
  const first = place(data, request());
  const again = place(data, request());
  assert.deepEqual(again.order, first.order);
  assert.deepEqual(again.changes, []);
});

test('Type is copied, and deleting the type changes nothing', () => {
  const data = db();
  data.Types = [];
  place(data, request());
  assert.equal(data.Orders[0].Type, 'Dinner Dance');
});

test('the deadline is 48 hours, a set time, or Closes if sooner', () => {
  const deadline = (over) => {
    const data = db({ Sales: [sale(over)] });
    place(data, request());
    return data.Orders[0].Deadline.toISOString();
  };
  assert.equal(deadline({}), '2027-01-12T12:00:00.000Z');
  assert.equal(deadline({ 'Hours To Pay': 1 }), '2027-01-10T13:00:00.000Z');
  assert.equal(deadline({ Closes: '2027-01-11T00:00:00Z' }), '2027-01-11T00:00:00.000Z');
});

test('a free order is paid at once and shows its ticket', () => {
  const data = db({ Discounts: [{ Code: 'FREE1', Sale: 'dance', Item: '', Off: '100%', Limit: 1, Expires: '' }] });
  const out = place(data, request({ discountCode: 'free1' }));
  assert.equal(out.order.status, 'paid');
  assert.equal(out.order.total, 0);
  assert.equal(data.Orders[0]['Discount Code'], 'FREE1');
  assert.match(out.order.lines[0].token, /^[0-9a-f-]{36}$/);
  assert.equal(place(data, request({ token: T2, discountCode: 'FREE1' })).reason, 'discount');
  assert.equal(place(data, request({ token: T2, discountCode: 'NOPE' })).reason, 'discount');
});

// totals
const lines = [{ Item: 'Ticket', Price: 130 }, { Item: 'Ticket', Price: 130 }];
const code = (over) => ({ Code: 'C', Sale: 'dance', Item: '', Off: 10, Limit: '', Expires: '', ...over });
const money = (saleOver, discount, used = 0) => {
  const out = e.totals(sale(saleOver), lines, discount, NOW, used);
  return out.ok ? [out.total, out.cardTotal] : out.reason;
};

test('totals: e-transfer is $5 less, per item or per order', () => {
  assert.deepEqual(e.totals(sale(), [lines[0]], null, NOW, 0), { ok: true, total: 125, cardTotal: 130 });
  // A typo in Off takes nothing off.
  assert.equal(e.totals(sale(), [lines[0]], { Sale: sale().Slug, Code: 'X', Off: 'ten%' }, NOW, 0).cardTotal, 130);
  assert.deepEqual(money({}), [250, 260]);
  assert.deepEqual(money({ 'Discount Per': 'order' }), [255, 260]);
  assert.deepEqual(money({ 'Discount Per': '', Kind: 'merch' }), [255, 260]);
});

test('totals: discount codes per item and per order, never below $0', () => {
  assert.deepEqual(money({}, code()), [240, 250]);
  assert.deepEqual(money({}, code({ Item: 'Ticket' })), [230, 240]);
  assert.deepEqual(money({}, code({ Item: 'all' })), [230, 240]);
  assert.deepEqual(money({}, code({ Off: '50%' })), [120, 130]);
  assert.deepEqual(money({}, code({ Off: '$1,000' })), [0, 0]);
});

test('totals: expired, used up, wrong sale or wrong item is refused', () => {
  assert.equal(money({}, code({ Expires: '2027-01-09T12:00:00Z' })), 'discount');
  assert.equal(money({}, code({ Limit: 2 }), 2), 'discount');
  assert.equal(money({}, code({ Sale: 'other' })), 'discount');
  assert.equal(money({}, code({ Item: 'Hoodie' })), 'discount');
});

test('totals: an Expires date without a time lasts the whole day', () => {
  const today = new Date(2027, 0, 10);
  assert.deepEqual(money({}, code({ Expires: today })), [240, 250]);
});

// newCode, readMessage, nameMatches
test('newCode: 3 digits, 3 letters, no lookalikes, never close to an existing one', () => {
  const random = seeded(7);
  for (let i = 0; i < 200; i++) {
    const made = e.newCode([], random);
    assert.match(made, /^(?=(.*\d){3})[2-9ACDEFHJKMNPQRTVWXY]{6}$/);
  }
  const first = e.newCode([], seeded(3));
  const near = first.slice(0, 5) + (first[5] === 'A' ? 'C' : 'A');
  for (const taken of [first, near]) assert.notEqual(e.newCode([taken], seeded(3)), first);
});

test('readMessage finds one exact code and leaves the name', () => {
  const codes = ['4K7D2R', '9QW3E5', 'M-001'];
  const read = (message) => e.readMessage(message, codes);
  assert.deepEqual(read('4k7 d2r john doe'), { code: '4K7D2R', name: 'JOHN DOE' });
  assert.deepEqual(read('John Doe 4K7-D2R'), { code: '4K7D2R', name: 'JOHN DOE' });
  assert.equal(read('4K7D2R 4K7D2R John').code, '4K7D2R');
  assert.equal(read('m-001 John').code, 'M-001');
  assert.equal(read('John Doe').code, null);
  assert.equal(read('4K7D2R 9QW3E5').code, null);
  assert.equal(read('4K7D2S John Doe').code, null);
  assert.equal(read('').code, null);
});

test('nameMatches', () => {
  const yes = [['José', 'jose'], ["Mary-Jane O'Neil", 'MARY JANE ONEIL'], ['Jean-Luc', 'JEANLUC'],
    ['Łukasz', 'Lukasz'], ['John Doe Jr.', 'John Doe'], ['John Middle Doe', 'DOE JOHN'], ['李明', '李明']];
  for (const [a, b] of yes) assert.equal(e.nameMatches(a, b), true, `${a} / ${b}`);
  for (const [a, b] of [['Mike Doe', 'Michael Doe'], ['John Doe', 'John'], ['John Doe', ''], ['', 'John']]) {
    assert.equal(e.nameMatches(a, b), false, `${a} / ${b}`);
  }
});

// matchPayment
const payment = (over) => ({
  Ready: true, Reference: 'REF1', Amount: 125, Sender: 'SOMEONE ELSE', Message: '4K7D2R John Doe',
  'Approved Order': '', Result: '', 'Order Code': '', ...over,
});
const match = (orderOver, paymentOver, extra = {}) => {
  const row = payment(paymentOver);
  const data = db({ Orders: [order(orderOver)], Lines: [seat()], Payments: [row], ...extra });
  const out = e.matchPayment(data, row, NOW);
  e.apply(data, out.changes);
  assert.equal(row.Result, out.result);
  return { result: out.result, order: data.Orders[0], row, changes: out.changes };
};

test('matched: code, amount and name, and the order is paid in one change before the result', () => {
  const out = match();
  assert.equal(out.result, 'matched');
  assert.equal(out.row['Order Code'], '4K7D2R');
  assert.deepEqual([out.order.Status, out.order['Paid Reference'], out.order['Paid At']], ['paid', 'REF1', NOW]);
  assert.deepEqual(out.changes.map((c) => c.tab), ['Orders', 'Payments']);
  assert.equal(match({}, { Message: '4K7D2R', Sender: 'JOHN DOE', Amount: '$125.00' }).result, 'matched');
});

test('matched: run again after a crash, or marked paid by hand, with no change to the order', () => {
  const out = match({ Status: 'paid', 'Paid Reference': 'REF1' }, { Amount: 1, Message: 'typo' });
  assert.equal(out.result, 'matched');
  assert.deepEqual(out.changes.map((c) => c.tab), ['Payments']);
});

test('paid by another reference, wrong amount, wrong name, void, refunded, no code', () => {
  const result = (orderOver, paymentOver) => {
    const out = match(orderOver, paymentOver);
    assert.equal(out.changes.length, 1);
    return out.result;
  };
  assert.equal(result({ Status: 'paid', 'Paid Reference': 'OLD' }), 'duplicate, refund due');
  assert.equal(result({}, { Amount: 120 }), 'partial');
  assert.equal(result({}, { Message: '4K7D2R Jane Roe' }), 'flagged: name');
  assert.equal(result({}, { Message: '4K7D2R John', Sender: 'Jane Doe' }), 'flagged: name');
  assert.equal(result({ Status: 'void' }), 'flagged: void');
  assert.equal(result({ Status: 'refunded' }), 'flagged: refunded');
  assert.equal(result({}, { Message: 'John Doe' }), 'unmatched');
  assert.equal(result({}, { Reference: '' }), 'flagged: no reference');
  assert.equal(result({}, { 'Approved Order': 'ZZZ' }), 'flagged: no order');
});

test('repeated: the reference is already in another row', () => {
  const row = payment();
  const data = db({ Orders: [order()], Payments: [payment({ Result: 'unmatched' }), row] });
  const out = e.matchPayment(data, row, NOW);
  assert.equal(out.result, 'repeated');
  assert.deepEqual(out.changes.map((c) => c.tab), ['Payments']);
});

test('approved: skips the checks, if the order is waiting or there is room', () => {
  const approve = { 'Approved Order': ' 4k7d2r ', Amount: 1, Message: '' };
  assert.equal(match({}, approve).order.Status, 'paid');
  assert.equal(match({}, approve).result, 'approved');
  assert.equal(match({ Status: 'void' }, approve, { Sales: [sale({ Capacity: 1 })] }).order.Status, 'paid');
  const full = match({ Status: 'void' }, approve, { Sales: [sale({ Capacity: 0 })] });
  assert.equal(full.result, 'flagged: no room');
  assert.equal(full.order.Status, 'void');
  assert.equal(match({ Status: 'void' }, approve, { Items: [item({ Limit: 0 })] }).result, 'flagged: no room');
});

// fillBlanks and apply
test('fillBlanks fills hand-typed rows and never changes a value', () => {
  const data = db({
    Orders: [order({ Token: '', Type: '', Kind: '', Created: '', Code: 'M-001' })],
    Lines: [seat({ Token: '', Order: 'M-001', Admitted: true }), seat({ Token: '', Order: 'M-001' })],
  });
  e.apply(data, e.fillBlanks(data, NOW, seeded()));
  const [o] = data.Orders;
  assert.match(o.Token, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.deepEqual([o.Type, o.Kind, o.Created], ['Dinner Dance', 'ticket', NOW]);
  assert.notEqual(data.Lines[0].Token, data.Lines[1].Token);
  assert.equal(data.Lines[0]['Used At'], NOW);
  assert.equal(data.Lines[1]['Used At'], '');
  // A random value is a slow call to Google, so none is drawn for a row that has its token.
  assert.deepEqual(e.fillBlanks(data, new Date('2027-03-01'), () => { throw new Error('not needed'); }), []);
});

test('fillBlanks leaves unfinished rows alone', () => {
  const blank = { Token: '', Type: '', Kind: '', Created: '' };
  const data = db({
    Orders: [order({ ...blank, Code: '' }), order({ ...blank, Name: '' }), order({ ...blank, Sale: '' })],
    Lines: [seat({ Token: '', Order: '' }), seat({ Token: '', Person: '' })],
  });
  assert.deepEqual(e.fillBlanks(data, NOW, seeded()), []);
});

test('apply lets the next request see the seats the last one took', () => {
  const data = db({ Items: [item({ Limit: 1 })] });
  const out = e.placeOrder(data, request(), NOW, seeded());
  e.apply(data, out.changes);
  assert.equal(e.saleView(data, 'dance', NOW).sale.items[0].left, 0);
});

// views, check-in and the door
const paid = (over = {}) => db({ Orders: [order({ Status: 'paid' })], Lines: [seat()], ...over });
const check = (data, token = T2) => {
  const out = e.checkIn(data, token, NOW);
  if (out.ok) e.apply(data, out.changes);
  return out;
};

test('orderView and ticketView', () => {
  assert.equal(e.orderView(db(), T1).reason, 'not_found');
  assert.equal(e.orderView(paid(), T1).order.lines[0].token, T2);
  assert.equal(e.orderView(db({ Orders: [order()], Lines: [seat()] }), T1).order.lines[0].token, '');
  assert.deepEqual(e.ticketView(paid(), T2).ticket, {
    token: T2, kind: 'ticket', saleSlug: 'dance', saleName: 'Test Dance', status: 'paid', person: 'Pat Example',
    item: 'Ticket', option: '', usedAt: '', items: [{ item: 'Ticket', option: '' }],
  });
  assert.equal(e.ticketView(paid(), T1).reason, 'not_found');
});

test('viewing a ticket checks nobody in; check-in passes once', () => {
  const data = paid();
  e.ticketView(data, T2);
  assert.equal(data.Lines[0].Admitted, false);
  const first = check(data);
  assert.equal(first.ticket.usedAt, NOW.toISOString());
  assert.deepEqual([data.Lines[0].Admitted, data.Lines[0]['Used At']], [true, NOW]);
  const second = check(data);
  assert.deepEqual([second.reason, second.usedAt], ['used', NOW.toISOString()]);
});

test('a hand tick, or a time left after unticking, blocks a scan', () => {
  assert.equal(check(paid({ Lines: [seat({ Admitted: true })] })).reason, 'used');
  assert.equal(check(paid({ Lines: [seat({ 'Used At': NOW })] })).reason, 'used');
});

test('check-in refuses unpaid, void, refunded and unknown', () => {
  for (const [Status, reason] of [['waiting', 'unpaid'], ['void', 'void'], ['refunded', 'refunded']]) {
    assert.equal(check(paid({ Orders: [order({ Status })] })).reason, reason);
  }
  assert.equal(check(paid(), T1).reason, 'not_found');
  assert.equal(check(paid({ Orders: [] })).reason, 'not_found');
});

test('merch lists the items and collects once, on the order token', () => {
  const data = paid({
    Sales: [sale({ Kind: 'merch' })], Orders: [order({ Status: 'paid', Kind: 'merch' })],
    Lines: [seat({ Item: 'Hoodie', Option: 'M' }), seat({ Token: '', Item: 'Hoodie', Option: 'L' })],
  });
  assert.equal(check(data, T2).reason, 'not_found');
  const out = check(data, T1);
  assert.deepEqual(out.ticket.items, [{ item: 'Hoodie', option: 'M' }, { item: 'Hoodie', option: 'L' }]);
  assert.equal(out.ticket.person, 'John Doe');
  assert.equal(data.Orders[0]['Collected At'], NOW);
  assert.equal(check(data, T1).reason, 'used');
});

test('the door code must match, and a missing one refuses', () => {
  assert.equal(e.doorRefusal('secret', 'secret'), null);
  assert.equal(e.doorRefusal('wrong', 'secret').reason, 'door');
  assert.equal(e.doorRefusal('', null).reason, 'door');
  assert.equal(e.doorRefusal('', '').reason, 'door');
});

// The waiting list and the every-minute run
test('runBatch: oldest first, each sees what the last one took; old and answered entries are skipped', () => {
  const data = db({ Sales: [sale({ Capacity: 1 })] });
  const entry = (id, at, over) => ({ id, at: NOW.getTime() - at, request: { action: 'order', ...request({ token: id, ...over }) } });
  const old = entry('33333333-3333-4333-8333-333333333333', 3 * 60 * 1000);
  const done = entry('44444444-4444-4444-8444-444444444444', 9000);
  const out = e.runBatch(data, [entry(T2, 10, { email: 'b@example.com' }), entry(T1, 500), old, done], [done.id], NOW, seeded());
  assert.deepEqual(Object.keys(out.answers), [T1, T2]);
  assert.equal(out.answers[T1].ok, true);
  assert.ok(!('changes' in out.answers[T1]));
  assert.equal(out.answers[T2].reason, 'sold_out');
  assert.equal(data.Orders.length, 1);
  assert.equal(out.changes.length, 2);
});

test('runBatch: a second scan in the same batch is refused, and one broken entry does not stop the rest', () => {
  const data = paid();
  const scan = (id, at) => ({ id, at: NOW.getTime() - at, request: { action: 'checkin', token: T2 } });
  const broken = { id: 'x', at: NOW.getTime() - 900, request: null };
  const out = e.runBatch(data, [scan('a', 500), scan('b', 100), broken], [], NOW, seeded());
  assert.equal(out.answers.a.ok, true);
  assert.equal(out.answers.b.reason, 'used');
  assert.equal(out.answers.x.reason, 'error');
});

test('a ticket for another sale is refused by name and nobody is checked in', () => {
  const data = paid();
  const out = e.checkIn(data, T2, NOW, 'merch-2027');
  assert.deepEqual([out.reason, out.message, out.changes], ['other_sale', 'This ticket is for Test Dance.', undefined]);
  assert.equal(e.checkIn(data, T2, NOW, 'dance').ok, true);
  const batch = e.runBatch(data, [{ id: 'a', at: NOW.getTime(), request: { action: 'checkin', token: T2, sale: 'x' } }], [], NOW, seeded());
  assert.deepEqual([batch.answers.a.reason, batch.changes], ['other_sale', []]);
});

test('an e-transfer discount that is not a number counts as none', () => {
  const s = sale({ 'E-transfer Discount': 'five' });
  assert.equal(e.totals(s, [{ Price: 130 }], null, NOW, 0).total, 130);
  assert.equal(e.saleView(db({ Sales: [s] }), 'dance', NOW).sale.etransferDiscount, 0);
});

test('the e-transfer saving is never more than a line, or the order, costs', () => {
  const cheap = [{ Price: 130 }, { Price: 3 }];
  assert.equal(e.totals(sale(), cheap, null, NOW, 0).total, 125);
  assert.equal(e.totals(sale({ 'Discount Per': 'order', 'E-transfer Discount': 500 }), cheap, null, NOW, 0).total, 0);
});

test('an order whose Total cannot be read is never paid by a message, only by an Approved Order', () => {
  for (const Total of ['', 'TBD']) {
    const row = payment();
    const data = db({ Orders: [order({ Total })], Lines: [seat()], Payments: [row] });
    const out = e.matchPayment(data, row, NOW);
    assert.equal(out.result, 'flagged: order total', Total);
    assert.equal(out.changes.length, 1);
    const approved = payment({ 'Approved Order': '4K7D2R' });
    assert.equal(e.matchPayment(db({ Orders: [order({ Total })], Payments: [approved] }), approved, NOW).result, 'approved');
  }
});

test('a date that cannot be read pauses the sale and expires the code', () => {
  for (const over of [{ Opens: 'soon' }, { Closes: 'TBD' }]) {
    assert.equal(e.saleView(db({ Sales: [sale(over)] }), 'dance', NOW).sale.state, 'paused');
    assert.equal(place(db({ Sales: [sale(over)] }), request()).reason, 'not_open');
  }
  const code = { Code: 'X', Sale: 'dance', Item: '', Off: '5', Limit: '', Expires: 'never' };
  assert.equal(e.totals(sale(), [{ Price: 130 }], code, NOW, 0).reason, 'discount');
});

test('a long question is accepted', () => {
  assert.equal(read(orderBody({ lines: [line({ answers: { [`${'q'.repeat(300)}?`]: 'yes' } })] })).ok, true);
});

test('isStale after 2 minutes', () => {
  assert.equal(e.isStale(NOW.getTime() - 119000, NOW), false);
  assert.equal(e.isStale(NOW.getTime() - 121000, NOW), true);
});

test('pendingPayments: ticked Ready with an empty Result', () => {
  const rows = [payment(), payment({ Ready: false }), payment({ Result: 'matched' })];
  assert.deepEqual(e.pendingPayments(db({ Payments: rows })), [rows[0]]);
});

test('a row already marked repeated does not turn the first one into repeated', () => {
  const row = payment({ 'Approved Order': '4K7D2R' });
  const data = db({ Orders: [order()], Payments: [row, payment({ Result: 'repeated' })] });
  assert.equal(e.matchPayment(data, row, NOW).result, 'approved');
});

test('an item with no price typed is not for sale, so it is never free by accident', () => {
  const db = { Sales: [{ Slug: 's', Status: 'open', Kind: 'ticket' }], Orders: [], Lines: [],
    Items: [{ Sale: 's', Name: 'Forgot', Price: '' }, { Sale: 's', Name: 'Free', Price: 0 }] };
  assert.deepEqual(e.saleView(db, 's', new Date()).sale.items.map((i) => i.name), ['Free']);
});

// Part payments
const part = (data, over) => {
  const row = payment(over);
  data.Payments.push(row);
  const out = e.matchPayment(data, row, NOW);
  e.apply(data, out.changes);
  return out.result;
};

test('part payments add up, and the order is paid once the total has arrived', () => {
  const data = db({ Orders: [order()], Lines: [seat()] });
  assert.equal(part(data, { Reference: 'A', Amount: 100 }), 'partial');
  assert.equal(data.Orders[0].Status, 'waiting');
  assert.equal(e.orderView(data, T1).order.paid, 100);
  assert.equal(part(data, { Reference: 'B', Amount: 25 }), 'matched');
  assert.equal(data.Orders[0].Status, 'paid');
});

test('too much money pays the order and is flagged for a refund', () => {
  const data = db({ Orders: [order()], Lines: [seat()] });
  assert.equal(part(data, { Reference: 'A', Amount: 100 }), 'partial');
  assert.equal(part(data, { Reference: 'B', Amount: 30 }), 'flagged: overpaid $5.00, refund due');
  assert.equal(data.Orders[0].Status, 'paid');
});

test('a part payment with the wrong name does not count, and money with no amount is flagged', () => {
  const data = db({ Orders: [order()], Lines: [seat()] });
  assert.equal(part(data, { Reference: 'A', Amount: 100, Message: '4K7D2R Someone Else' }), 'flagged: name');
  assert.equal(part(data, { Reference: 'B', Amount: '' }), 'flagged: amount');
  assert.equal(e.orderView(data, T1).order.paid, 0);
});

test('orderView says a flagged payment is being checked, and nothing else about it', () => {
  const view = (rows, status = 'waiting') => e.orderView(db({ Orders: [order({ Status: status })], Lines: [seat()], Payments: rows }), T1).order;
  const row = { Reference: 'A', Amount: 99, Sender: 'Someone', Result: 'flagged: name', 'Order Code': ' 4k7 d2r ', Note: '' };
  assert.equal(view([]).checking, false);
  assert.equal(view([row]).checking, true);
  assert.deepEqual(view([row]), Object.assign(view([]), { checking: true }));
  assert.equal(view([Object.assign({}, row, { Note: 'sent back' })]).checking, false);
  assert.equal(view([Object.assign({}, row, { Result: 'partial' })]).checking, false);
  assert.equal(view([Object.assign({}, row, { 'Order Code': '' })]).checking, false);
  assert.equal(view([row], 'paid').checking, false);
});

// RSVPs
const talk = (over) => sale({ Slug: 'talk', Name: 'PEY Talk', Kind: 'rsvp', Opens: '', Closes: '', 'Event Starts': '2027-01-20T23:00:00Z', 'Event Ends': '2027-01-21T01:00:00Z', Venue: 'BA1120', Questions: '', ...over });
const ANSWERS = { 'First name': 'Jo Ann', 'Last name': 'Doe; Roe', UTORid: 'doejo1', 'Student number': '1001234567' };
const rsvp = (over = {}, answers = {}) => {
  const email = over.email || 'jo@mail.utoronto.ca';
  return request({ slug: 'talk', buyerType: '', name: 'Jo Ann Doe', email, lines: [line({ item: 'RSVP', person: 'Jo Ann Doe', email, answers: { ...ANSWERS, ...answers } })], ...over });
};

test('an RSVP needs no item, costs nothing and is on the list at once', () => {
  const data = db({ Sales: [talk({ Questions: 'Dietary restrictions; UTORid' })] });
  const view = e.saleView(data, 'talk', NOW).sale;
  assert.deepEqual(view.questions, ['First name', 'Last name', 'UTORid', 'Student number', 'Dietary restrictions']);
  assert.deepEqual([view.state, view.maxPerOrder, view.items.length, view.starts, view.venue], ['open', 1, 1, '2027-01-20T23:00:00.000Z', 'BA1120']);
  assert.equal(place(data, rsvp()).message, 'Please answer every question.');
  const out = place(data, rsvp({}, { 'Dietary restrictions': 'None' }));
  assert.deepEqual([out.order.status, out.order.total, Boolean(out.order.lines[0].token)], ['paid', 0, true]);
  assert.equal(data.Lines[0].Answers, 'First name: Jo Ann; Last name: Doe, Roe; UTORid: doejo1; Student number: 1001234567; Dietary restrictions: None');
  assert.equal(e.checkIn(data, data.Lines[0].Token, NOW, 'talk').ok, true);
});

test('one person is on the list of an event once, but can come to another event at the same time', () => {
  const data = db({ Sales: [talk(), talk({ Slug: 'games' })] });
  assert.equal(place(data, rsvp()).ok, true);
  const again = (over, answers) => place(data, rsvp({ token: T2, ...over }, answers));
  assert.equal(again({}, { UTORid: 'other1', 'Student number': '1009999999' }).reason, 'already');
  assert.equal(again({ email: 'x@mail.utoronto.ca' }, { UTORid: 'DOEJO1', 'Student number': '1009999999' }).reason, 'already');
  assert.equal(again({ email: 'x@mail.utoronto.ca' }, { UTORid: 'other1' }).reason, 'already');
  assert.equal(again({ slug: 'games' }).ok, true);
  // Cancelling frees the name and the place
  data.Orders[0].Status = 'void';
  assert.equal(place(data, rsvp({ token: '33333333-3333-4333-8333-333333333333' })).ok, true);
});

test('an RSVP needs a U of T email, a real UTORid and student number, and a place', () => {
  const data = db({ Sales: [talk({ Capacity: 1 })] });
  assert.match(place(data, rsvp({ email: 'jo@gmail.com' })).message, /U of T email/);
  assert.equal(place(data, rsvp({}, { UTORid: 'jo@mail' })).ok, false);
  assert.equal(place(data, rsvp({}, { 'Student number': '12' })).ok, false);
  assert.equal(place(data, rsvp()).ok, true);
  assert.equal(place(data, rsvp({ token: T2, email: 'x@mail.utoronto.ca' }, { UTORid: 'other1', 'Student number': '1009999999' })).reason, 'sold_out');
});

test('RSVPs open only when someone sets the event to open, and close when it is over', () => {
  const state = (over, now = NOW) => { const view = e.saleView(db({ Sales: [talk(over)] }), 'talk', now); return view.ok ? view.sale.state : view.reason; };
  assert.equal(state({ Status: 'draft' }), 'not_found');
  assert.equal(state({ Status: 'announced' }), 'early');
  assert.equal(place(db({ Sales: [talk({ Status: 'announced' })] }), rsvp()).reason, 'not_open');
  assert.equal(state({}), 'open');
  assert.equal(state({}, new Date('2027-01-21T00:30:00Z')), 'open');
  assert.equal(state({}, new Date('2027-01-21T01:30:00Z')), 'closed');
});

test('the list holds every visible sale except lockers, and no drafts', () => {
  const data = db({ Sales: [sale(), talk({ Status: 'announced' }), sale({ Slug: 'd', Status: 'draft' }), sale({ Slug: 'l', Kind: 'locker' }), sale({ Slug: '' })] });
  const out = e.listView(data, NOW);
  assert.deepEqual(out.sales.map((s) => [s.slug, s.state]), [['dance', 'open'], ['talk', 'early']]);
  assert.deepEqual(read({ action: 'list', x: 1 }).request, { action: 'list' });
});
