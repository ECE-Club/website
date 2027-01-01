const test = require('node:test');
const assert = require('node:assert/strict');
const e = require('./engine');
const { emailsOwed, emailText } = require('./emails');
const { lockerPeriods, freeLockers } = require('./lockers');

const FALL = new Date('2027-10-01T12:00:00-04:00');
const JANUARY = new Date('2028-01-01T00:00:00-05:00');
const token = (n) => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const lockers = (...blocked) => blocked.map((until, i) => ({ Number: i + 1, 'Blocked Until': until, Note: '' }));
const db = (Lockers, over) => ({
  Types: [], Orders: [], Lines: [], Payments: [], Discounts: [], Lockers,
  Sales: [{ Slug: 'lockers', Name: 'ECE Locker', Type: 'Lockers', Kind: 'locker', Status: 'open', Questions: 'Student number; UTORid' }],
  Items: [['Fall', 25], ['Winter', 25], ['Both', 40]].map(([Option, Price]) => ({ Sale: 'lockers', Name: 'Locker', Option, Price, Limit: '', Show: '' })), ...over,
});
const rent = (data, n, option, now = FALL, over = {}) => {
  const out = e.placeOrder(data, {
    token: token(n), slug: 'lockers', buyerType: 'student', name: 'John Doe', email: `a${n}@mail.utoronto.ca`, phone: '', hostName: '', hostEmail: '', discountCode: '',
    lines: [{ item: 'Locker', option, person: 'John Doe', email: `a${n}@mail.utoronto.ca`, answers: { 'Student number': '1001234567', UTORid: 'doejohn1' } }], ...over,
  }, now, Math.random);
  if (out.ok) e.apply(data, out.changes);
  return out.ok ? out.changes[0].row.Item : out.reason;
};
const options = (data, now) => e.saleView(data, 'lockers', now).sale.items.map((i) => [i.option, i.left]);
const YEAR = 'Fall 2027 and Winter 2028';

test('the year and the semesters follow the Toronto calendar', () => {
  assert.deepEqual(Object.values(lockerPeriods(FALL)), ['Fall 2027', 'Winter 2028', YEAR]);
  assert.deepEqual(Object.values(lockerPeriods(new Date('2027-12-31T23:59:00-05:00'))), ['Fall 2027', 'Winter 2028', YEAR]);
  assert.deepEqual(Object.values(lockerPeriods(JANUARY)), ['Winter 2028']);
  assert.deepEqual(Object.values(lockerPeriods(new Date('2028-04-30T23:59:00-04:00'))), ['Winter 2028']);
  assert.deepEqual(Object.values(lockerPeriods(new Date('2028-05-01T00:00:00-04:00'))), ['Fall 2028', 'Winter 2029', 'Fall 2028 and Winter 2029']);
});

test('nothing is rented between the two semesters, and it opens again by itself', () => {
  const data = db(lockers(''));
  const view = (day) => e.saleView(data, 'lockers', new Date(`${day}T12:00:00-04:00`)).sale;
  assert.deepEqual([view('2028-06-15').state, view('2028-06-15').opens], ['early', '2028-09-03T04:00:00.000Z']);
  assert.equal(rent(data, 1, 'Fall 2028', new Date('2028-06-15T12:00:00-04:00')), 'not_open');
  assert.deepEqual([view('2028-09-03').state, view('2028-09-03').items[0].option], ['open', 'Fall 2028']);
});

test('each semester is rented once, and single semesters share a locker', () => {
  const data = db(lockers('', ''));
  assert.deepEqual(options(data, FALL), [['Fall 2027', 2], ['Winter 2028', 2], [YEAR, 2]]);
  assert.equal(rent(data, 1, 'Winter 2028'), 'Locker 1');
  assert.deepEqual(options(data, FALL), [['Fall 2027', 2], ['Winter 2028', 1], [YEAR, 1]]);
  assert.equal(rent(data, 2, 'Fall 2027'), 'Locker 1');
  assert.equal(rent(data, 3, YEAR), 'Locker 2');
  assert.equal(rent(data, 4, 'Fall 2027'), 'sold_out');
  assert.equal(rent(data, 5, 'Winter 2028', JANUARY), 'sold_out');
});

test('a cancelled order gives its locker back, and last year holds nothing', () => {
  const data = db(lockers(''));
  rent(data, 1, YEAR);
  assert.equal(rent(data, 2, 'Fall 2027'), 'sold_out');
  data.Orders[0].Status = 'void';
  assert.equal(rent(data, 2, YEAR), 'Locker 1');
  assert.equal(rent(data, 3, 'Fall 2028 and Winter 2029', new Date('2028-09-04T12:00:00-04:00')), 'Locker 1');
});

test('fall cannot be rented once January starts', () => {
  const data = db(lockers('', ''));
  assert.equal(rent(data, 1, 'Fall 2027', JANUARY), 'invalid');
  assert.equal(rent(data, 1, YEAR, JANUARY), 'invalid');
  assert.equal(rent(data, 1, 'Winter 2028', JANUARY), 'Locker 1');
});

test('a blocked locker is free again after its date, and a word blocks it until it is cleared', () => {
  const list = lockers('2027-12-31', 'yes', new Date('2028-04-30T00:00:00-04:00'), 'until 2020', '');
  assert.deepEqual(freeLockers(list, [], 'Fall 2027'), ['Locker 5']);
  assert.deepEqual(freeLockers(list, [], 'Winter 2028'), ['Locker 1', 'Locker 5']);
  assert.deepEqual(freeLockers(list, [], 'Fall 2028'), ['Locker 1', 'Locker 3', 'Locker 5']);
});

test('needs a U of T email, a student number and a UTORid, and holds one locker', () => {
  const data = db(lockers('', '', ''));
  assert.equal(rent(data, 1, YEAR, FALL, { email: 'a@example.com' }), 'invalid');
  const line = { item: 'Locker', option: YEAR, person: 'John Doe', email: 'a@mail.utoronto.ca', answers: { 'Student number': 'none', UTORid: 'doejohn1' } };
  assert.equal(rent(data, 1, YEAR, FALL, { lines: [line] }), 'invalid');
  line.answers = { 'Student number': '1001234567', UTORid: 'john@mail.utoronto.ca' };
  assert.equal(rent(data, 1, YEAR, FALL, { lines: [line] }), 'invalid');
  line.answers.UTORid = 'doejohn1';
  assert.equal(rent(data, 1, YEAR, FALL, { lines: [line, line] }), 'limit');
});

test('the number is shown and emailed once paid, with no ticket or QR code', () => {
  const data = db(lockers('', ''));
  rent(data, 1, YEAR);
  const item = () => e.orderView(data, token(1)).order.lines[0].item;
  assert.equal(item(), 'Locker');
  const placed = emailsOwed(data, FALL);
  assert.deepEqual(placed.map((m) => m.kind), ['placed']);
  assert.doesNotMatch(emailText(placed[0], 'https://x', 'pay@x').body, /Locker 1/);
  data.Orders[0].Status = 'paid';
  assert.equal(item(), 'Locker 1');
  const owed = emailsOwed(data, FALL);
  assert.deepEqual(owed.map((m) => m.kind), ['paid']);
  const { subject, body, ics } = emailText(owed[0], 'https://x', 'pay@x');
  assert.equal(subject, 'Your locker number: Locker 1');
  assert.match(body, /Fall 2027 and Winter 2028/);
  assert.equal(ics, '');
  assert.equal(e.ticketView(data, data.Lines[0].Token).ok, false);
});

test('a late payment is not approved once someone else has the locker', () => {
  const data = db(lockers(''));
  rent(data, 1, YEAR);
  data.Orders[0].Status = 'void';
  const pay = () => e.matchPayment(data, { Ready: true, Reference: 'R', Amount: 40, 'Approved Order': data.Orders[0].Code, Result: '' }, FALL).result;
  assert.equal(pay(), 'approved');
  rent(data, 2, YEAR);
  assert.equal(pay(), 'flagged: no room');
});
