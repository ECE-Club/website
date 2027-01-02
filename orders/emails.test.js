const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('./emails');

const HOUR = 3600 * 1000;
const NOW = new Date('2027-01-10T12:00:00Z');
const order = (over) => ({
  Token: 'tok-o', Code: '4K7D2R', Sale: 'd', Kind: 'ticket', Name: 'John Doe', Email: 'john@example.com', Total: 125,
  Status: 'waiting', Created: new Date(NOW - HOUR), Deadline: new Date(NOW.getTime() + 47 * HOUR), 'Emails Sent': '', ...over,
});
const line = (over) => ({ Token: 'tok-l', Order: '4K7D2R', Item: 'Ticket', Option: '', Person: 'Pat Example', Email: 'pat@example.com', 'Emailed At': '', ...over });
const db = (o, extra = {}) => ({ Sales: [{ Slug: 'd', Name: 'Test Dance' }], Orders: [order(o)], Lines: [line()], Payments: [], ...extra });
const owed = (data, now = NOW) => m.emailsOwed(data, now).map((e) => e.kind);
const half = { Created: new Date(NOW - 25 * HOUR), Deadline: new Date(NOW.getTime() + 23 * HOUR) };
const partial = { Reference: 'R', Result: 'partial', 'Order Code': '4K7D2R', Amount: 100 };

test('emailsOwed: each kind once, by the order\'s state', () => {
  assert.deepEqual(owed(db()), ['placed']);
  assert.deepEqual(owed(db({ 'Emails Sent': 'placed' })), []);
  assert.deepEqual(owed(db({ ...half, 'Emails Sent': 'placed' })), ['reminder']);
  assert.deepEqual(owed(db({ ...half, 'Emails Sent': 'placed reminder' })), []);
  assert.deepEqual(owed(db({ Status: 'paid' })), ['ticket', 'paid']);
  assert.deepEqual(owed(db({ Status: 'paid', 'Emails Sent': 'paid' }, { Lines: [line({ 'Emailed At': NOW })] })), []);
  assert.deepEqual(owed(db({ Status: 'paid', Kind: 'merch' })), ['paid']);
  assert.deepEqual(owed(db({ Status: 'void' })), ['void']);
  assert.deepEqual(owed(db({ Status: 'refunded' })), ['refunded']);
});

test('emailsOwed: tickets come before everything else', () => {
  const data = db();
  data.Orders.push(order({ Code: '5K7D2R', Status: 'paid' }));
  data.Lines.push(line({ Token: 'tok-l2', Order: '5K7D2R' }));
  assert.deepEqual(owed(data), ['ticket', 'paid', 'placed']);
});

test('emailsOwed: no reminder once the deadline has passed', () => {
  assert.deepEqual(owed(db({ ...half, 'Emails Sent': 'placed' }), new Date(NOW.getTime() + 24 * HOUR)), []);
});

test('emailsOwed: a hand-typed line joins its order whatever the capitals and spaces', () => {
  assert.deepEqual(owed(db({ Status: 'paid' }, { Lines: [line({ Order: ' 4k7d2r ' })] })), ['ticket', 'paid']);
});

test('emailText: an event date that is not a date is left out', () => {
  const data = db({ Status: 'paid' }, { Sales: [{ Slug: 'd', Name: 'Test Dance', 'Event Starts': 'TBD', 'Event Ends': 'TBD' }] });
  const ticket = m.emailText(m.emailsOwed(data, NOW)[0], 'https://site.test', 'pay@club.test');
  assert.equal(ticket.ics, '');
  assert.doesNotMatch(`${ticket.body}${ticket.html}`, /Invalid|NaN|Date:/);
});

test('emailsOwed: a flagged payment with a Note no longer stops the reminder', () => {
  const Payments = [{ Result: 'flagged: name', 'Order Code': '4K7D2R', Note: 'sent back' }];
  assert.deepEqual(owed(db({ ...half, 'Emails Sent': 'placed' }, { Payments })), ['reminder']);
});

test('emailsOwed: nothing for a code used twice, and no ticket for a link used twice', () => {
  const data = db({ Status: 'paid' });
  data.Orders.push(order({ Code: '4k7d2r ', Status: 'paid' }));
  assert.deepEqual(owed(data), []);
  const shared = db({ Status: 'paid' }, { Lines: [line(), line({ Person: 'Al' })] });
  assert.deepEqual(owed(shared), ['paid']);
});

test('emailsOwed: a flagged payment stops the reminder', () => {
  const Payments = [{ Result: 'flagged: name', 'Order Code': '4K7D2R' }];
  assert.deepEqual(owed(db({ ...half, 'Emails Sent': 'placed' }, { Payments })), []);
});

test('emailsOwed: the reminder states a balance; a part payment after it gets one balance email', () => {
  const [reminder] = m.emailsOwed(db({ ...half, 'Emails Sent': 'placed' }, { Payments: [partial] }), NOW);
  assert.deepEqual([reminder.kind, reminder.paid, reminder.marks], ['reminder', 100, ['reminder', 'balance:10000']]);
  const later = db({ ...half, 'Emails Sent': 'placed reminder' }, { Payments: [partial] });
  assert.deepEqual(owed(later), ['balance']);
  later.Orders[0]['Emails Sent'] = 'placed reminder balance:10000';
  assert.deepEqual(owed(later), []);
});

const text = (kind, over = {}, lineOver = {}, extra = {}) => {
  const data = db(over, { Lines: [line(lineOver)], ...extra });
  const email = m.emailsOwed(data, NOW).find((e) => e.kind === kind);
  return m.emailText(email, 'https://site.test', 'pay@club.test');
};

test('emailText: amount, code, link and, only in the reminder, the deadline', () => {
  const placed = text('placed');
  assert.equal(placed.to, 'john@example.com');
  for (const wanted of ['$125.00', '4K7D2R John Doe', 'pay@club.test', 'https://site.test/order#tok-o', 'Test Dance']) {
    assert.ok(`${placed.subject}\n${placed.body}`.includes(wanted), wanted);
  }
  assert.doesNotMatch(placed.body, /January|cancelled/);
  const reminder = text('reminder', { ...half, 'Emails Sent': 'placed' }, {}, { Payments: [partial] });
  assert.match(reminder.body, /We have received \$100\.00, thank you\. Please send the remaining \$25\.00/);
  assert.match(reminder.body, /January 11/);
});

test('emailText: a ticket goes to its holder, or to the buyer without an email, with names escaped', () => {
  const ticket = text('ticket', { Status: 'paid' });
  assert.equal(ticket.to, 'pat@example.com');
  assert.ok(ticket.body.includes('https://site.test/ticket#tok-l'));
  assert.equal(text('ticket', { Status: 'paid' }, { Email: '' }).to, 'john@example.com');
  const nasty = text('ticket', { Status: 'paid' }, { Person: '<img src=x>' });
  assert.doesNotMatch(nasty.html, /<img src=x/);
  assert.match(nasty.html, /&#60;img/);
  assert.ok(text('paid', { Status: 'paid', Kind: 'merch' }).body.includes('https://site.test/ticket#tok-o'));
});

test('emailText: a filled card with the event date and time in Toronto', () => {
  const email = { kind: 'paid', lines: [], order: { Token: 't', Code: '4K7D2R', Kind: 'ticket', Name: 'John Doe', Email: 'john@example.com', Total: 130 }, saleName: 'Dinner Dance',
    sale: { 'Event Starts': new Date('2027-02-13T01:00:00Z'), 'Event Ends': new Date('2027-02-13T05:00:00Z'), Venue: '' } };
  const { html, body } = m.emailText(email, 'https://ece.skule.ca', 'ece@skule.ca');
  assert.doesNotMatch(html, /\{\{/);
  assert.match(body, /Friday, February 12, 2027/);
  assert.match(body, /8:00 PM to 12:00 AM/);
  assert.doesNotMatch(body, /Venue/);
});

test('emailText: the key information is bold and large, and only in the HTML', () => {
  const placed = text('placed');
  assert.match(placed.html, /font-size:36px;font-weight:bold;line-height:1.3">\$125\.00</);
  assert.match(text('paid', { Status: 'paid' }).html, /<strong style="font-size:18px">|font-size:16px">\$125\.00</);
  assert.match(placed.html, /AMOUNT TO SEND/);
  assert.doesNotMatch(`${placed.body}${placed.subject}`, /[\u0001\u0002<]/);
  assert.doesNotMatch(text('paid', { Status: 'paid' }).html, /AMOUNT TO SEND|[\u0001\u0002]/);
});

test('emailText: ticket and paid-order emails carry the calendar entry, others do not', () => {
  const sale = { 'Event Starts': new Date('2027-02-13T01:00:00Z') };
  const order = { Token: 't', Code: '4K7D2R', Kind: 'ticket', Name: 'John Doe', Email: 'john@example.com', Total: 130 };
  const line = { Token: 'l', Person: 'Pat Roe', Item: 'Ticket' };
  const mail = (kind, over) => m.emailText({ kind, order, line, lines: [line], sale, saleName: 'Dance', paid: 0, ...over }, 'https://ece.skule.ca', 'ece@skule.ca');
  const ticket = mail('ticket');
  assert.match(ticket.ics, /BEGIN:VEVENT/);
  assert.match(ticket.ics.replace(/\r\n /g, ''), /Ticket for Pat Roe/);
  assert.match(ticket.html, /Add to Google Calendar/);
  assert.match(mail('paid').ics, /UID:t@/);
  assert.equal(mail('placed').ics, '');
  assert.equal(mail('ticket', { sale: {} }).ics, '');
});

test('emailText: each kind of order says what was bought, in its own words', () => {
  const mail = (kind, Kind, Status, lines) => m.emailText({
    kind, lines, paid: 0, sale: {}, saleName: 'Sale',
    order: { Token: 't', Code: '4K7D2R', Kind, Status, Name: 'John Doe', Email: 'john@example.com', Total: 40, Deadline: new Date('2027-02-13T01:00:00Z') },
  }, 'https://ece.skule.ca', 'ece@skule.ca').body;
  const tickets = [{ Item: 'Regular ticket' }, { Item: 'Regular ticket' }, { Item: 'Drink ticket (19+)' }];
  assert.match(mail('placed', 'ticket', 'waiting', tickets), /holding your tickets[^]*Tickets: 2 × Regular ticket; 1 × Drink ticket \(19\+\)/);
  assert.match(mail('paid', 'merch', 'paid', [{ Item: 'Hoodie', Option: 'M' }]), /email you soon to set a pickup time[^]*Common Room[^]*pickup code[^]*Items: 1 × Hoodie, M/);
  assert.match(mail('void', 'merch', 'void', []), /your items went back on sale/);
  const locker = [{ Item: 'Locker 16', Option: 'Winter 2027' }];
  assert.match(mail('reminder', 'locker', 'waiting', locker), /get your locker number as soon as/);
  for (const kind of ['placed', 'reminder', 'void']) assert.doesNotMatch(mail(kind, 'locker', 'waiting', locker), /Locker 16|ticket/i);
  assert.match(mail('paid', 'locker', 'paid', locker), /Locker: Locker 16, ECE Common Room \(BA1120\)\nFor: Winter 2027/);
  assert.match(mail('refunded', 'locker', 'refunded', locker), /your locker is no longer yours\. Please empty it/);
});

test('an RSVP gets one email with its QR code, and a cancelled one never mentions money', () => {
  const data = db({ Status: 'paid', Kind: 'rsvp', Total: 0 }, { Sales: [{ Slug: 'd', Name: 'PEY Talk', 'Event Starts': '2027-01-20T23:00:00Z' }] });
  assert.deepEqual(owed(data), ['ticket']);
  const mail = m.emailText(m.emailsOwed(data, NOW)[0], 'https://site.test', 'pay@club.test');
  assert.equal(mail.subject, 'You are on the list: PEY Talk');
  assert.match(mail.body, /ticket#tok-l/);
  assert.match(mail.ics, /RSVP of John Doe/);
  const cancelled = m.emailText(m.emailsOwed(db({ Status: 'void', Kind: 'rsvp' }), NOW)[0], 'https://site.test', 'pay@club.test');
  assert.doesNotMatch(`${mail.body}${cancelled.body.replace(/Total: .*/, '')}`, /pay(ment)?\b(?!@)|money/i);
  assert.doesNotMatch(cancelled.body, /Total/);
});
