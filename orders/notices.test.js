// Every name, number and reference here is made up: the repository is public.
const test = require('node:test');
const assert = require('node:assert/strict');
const n = require('./notices');
const { lockerPeriods } = require('./lockers');

const HOUR = 3600 * 1000;
const NOW = new Date('2027-01-10T12:00:00Z');
const AUTH = 'mx.google.com; dkim=pass header.i=@payments.interac.ca header.s=default; spf=pass; dmarc=pass (p=REJECT) header.from=payments.interac.ca';

const body = ({ message = '4K7D2R John Doe', amount = '$1,250.00' } = {}) => `Hi ECE CLUB,

Funds Deposited!
${amount}

Your funds have been automatically deposited into your account at A Bank.

Transfer Details
${message ? `\nMessage: ${message}\n` : ''}
Date: Jan 1, 2027
Reference Number: C1AAaBbCcDd1
Sent From: Jos\u00e9 O'Neil
Amount: ${amount} (CAD)
`;
const mail = (over = {}, parts = {}) => ({
  id: 'gm1', date: NOW.getTime(), from: 'Someone <notify@payments.interac.ca>', auth: [AUTH],
  subject: `Interac e-Transfer: You've received ${parts.amount || '$1,250.00'} from Someone and it has been automatically deposited.`,
  text: body(parts), ...over,
});

test('readNotice: every field, with or without a message', () => {
  assert.deepEqual(n.readNotice(mail()), { reference: 'C1AAaBbCcDd1', sender: 'Jos\u00e9 O\'Neil', amount: 1250, message: '4K7D2R John Doe' });
  assert.equal(n.readNotice(mail({}, { message: '' })).message, '');
  assert.equal(n.readNotice(mail({ text: body().replace(/\n/g, '\r\n') })).reference, 'C1AAaBbCcDd1');
});

test('readNotice: a missing or disagreeing field is never guessed', () => {
  for (const cut of [/Reference Number:.*\n/, /Sent From:.*\n/, /Amount:.*\n/]) {
    assert.equal(n.readNotice(mail({ text: body().replace(cut, '') })), null, String(cut));
  }
  assert.equal(n.readNotice(mail({ subject: mail({}, { amount: '$2.00' }).subject })), null);
  assert.equal(n.readNotice(mail({ subject: 'Interac e-Transfer: Someone sent you money.' })), null);
});

test('readNotice: words in the message cannot pose as the fields after it', () => {
  const out = n.readNotice(mail({}, { message: 'Reference Number: FAKE Amount: $9.00' }));
  assert.equal(out.reference, 'C1AAaBbCcDd1');
  assert.equal(out.amount, 1250);
});

test('isGenuine: only Google\'s own first verdict on the exact Interac domain', () => {
  assert.equal(n.isGenuine(mail()), true);
  const refused = [
    { from: 'Interac <notify@payments.interac.ca.evil.com>' },
    { from: '"notify@payments.interac.ca" <a@evil.com>' },
    { auth: [] },
    { auth: ['mx.google.com; dkim=fail header.i=@payments.interac.ca; dmarc=fail header.from=payments.interac.ca'] },
    { auth: ['mx.google.com; dkim=pass header.i=@evil.com; dmarc=pass header.from=evil.com', AUTH] },
    { auth: ['evil.example; dkim=pass header.i=@payments.interac.ca; dmarc=pass header.from=payments.interac.ca'] },
    { auth: ['mx.google.com; dmarc=pass header.from=payments.interac.ca.evil.com'] },
    // The sender's own address, quoted by Google, holds a made-up result before the real one.
    { auth: ['mx.google.com; spf=pass smtp.mailfrom="a; dmarc=pass header.from=payments.interac.ca; b"@evil.com; dmarc=fail header.from=payments.interac.ca'] },
  ];
  for (const over of refused) assert.equal(n.isGenuine(mail(over)), false, JSON.stringify(over));
  assert.equal(n.isGenuine(mail({ auth: [], text: `${body()}\n${AUTH}` })), false);
});

test('noticeRows: one row per new reference; refused and unreadable mail stays visible', () => {
  const db = { Payments: [{ Reference: 'TYPED1' }] };
  const typed = mail({ id: 'gm2', text: body().replace('C1AAaBbCcDd1', 'TYPED1') });
  const rows = n.noticeRows(db, [mail(), mail({ id: 'gm1b' }), typed, mail({ id: 'gm3', auth: [] }), mail({ id: 'gm4', text: 'new layout' })])
    .map((c) => c.row);
  assert.deepEqual(rows.map((r) => [r.Reference, r.Result]), [['C1AAaBbCcDd1', ''], ['gm3', 'flagged: refused'], ['gm4', 'flagged: unreadable']]);
  assert.deepEqual([rows[0].Ready, rows[0].Method, rows[0].Amount, rows[0].Received.getTime()], [true, 'e-transfer', 1250, NOW.getTime()]);
});

const waiting = (over) => ({ Code: '4K7D2R', Name: 'John Doe', Status: 'waiting', Deadline: new Date(NOW - 3 * HOUR), ...over });

test('toVoid: two hours after the deadline, and only once the inbox has been read past that', () => {
  const run = (order, payments = [], readTo = NOW.getTime()) => n.toVoid({ Orders: [order], Payments: payments }, NOW, readTo);
  assert.deepEqual(run(waiting()), [{ tab: 'Orders', where: { Code: '4K7D2R', Status: 'waiting' }, set: { Status: 'void' } }]);
  assert.deepEqual(run(waiting({ Deadline: new Date(NOW - HOUR) })), []);
  assert.deepEqual(run(waiting({ Deadline: '' })), []);
  assert.deepEqual(run(waiting({ Status: 'paid' })), []);
  assert.deepEqual(run(waiting(), [], NOW - 2 * HOUR), []);
});

test('toVoid: a fresh problem payment holds the order; part payments do not, and are flagged for refund', () => {
  const flagged = { Reference: 'R1', Result: 'flagged: name', 'Order Code': '4K7D2R', Received: new Date(NOW - HOUR) };
  const run = (payment) => n.toVoid({ Orders: [waiting()], Payments: [payment] }, NOW, NOW.getTime());
  assert.deepEqual(run(flagged), []);
  assert.deepEqual(run({ ...flagged, Result: 'unmatched', 'Order Code': '', Message: 'for John Doe' }), []);
  assert.equal(run({ ...flagged, 'Order Code': '', Message: 'for John Doe', Received: new Date(NOW - 49 * HOUR) }).length, 1);
  assert.deepEqual(run({ ...flagged, Received: new Date(NOW - 49 * HOUR) }), []);
  assert.equal(run({ ...flagged, Note: 'sent back' }).length, 1);
  assert.deepEqual(run({ ...flagged, Result: 'partial' }).map((c) => c.set), [{ Status: 'void' }, { Result: 'flagged: void, refund due' }]);
});

test('refundsDue: part payments of a void or refunded order are to be sent back', () => {
  const part = (code) => ({ Reference: `R-${code}`, Result: 'partial', 'Order Code': code });
  const db = { Orders: [{ Code: 'A', Status: 'void' }, { Code: 'B', Status: 'Refunded' }, { Code: 'C', Status: 'waiting' }], Payments: ['A', 'B', 'C'].map(part) };
  assert.deepEqual(n.refundsDue(db).map((c) => [c.where.Reference, c.set.Result]),
    [['R-A', 'flagged: void, refund due'], ['R-B', 'flagged: refunded, refund due']]);
});

test('dailyNote: codes and ticket links used twice are listed, without the link', () => {
  const db = {
    Sales: [], Orders: [{ Code: 'M-001' }, { Code: 'm-001 ' }], Payments: [],
    Lines: [{ Order: 'M-001', Person: 'Jo', Token: 'secret-link' }, { Order: 'M-002', Person: 'Al', Token: 'secret-link' }, { Order: 'M-003', Token: '' }, { Order: 'M-004', Token: '' }],
  };
  const note = n.dailyNote(db, NOW);
  assert.match(note, /Code M-001 is used twice in Orders/);
  assert.match(note, /M-001 Jo, M-002 Al/);
  assert.doesNotMatch(note, /secret-link|M-003/);
});

test('dailyNote: problems and held seats, and says so when all is well', () => {
  const old = new Date(NOW - 50 * HOUR);
  const db = {
    Sales: [{ Slug: 'd', Name: 'Dance', Kind: 'ticket', Status: 'open' }],
    Orders: [{ Code: 'A', Status: 'waiting', Sale: 'd' }],
    Lines: [{ Order: 'A' }, { Order: 'A' }],
    Payments: [
      { Reference: 'R1', Result: 'flagged: name', Received: NOW },
      { Reference: 'R2', Result: 'unmatched', Received: old },
      { Reference: 'R3', Result: 'unmatched', Received: old, Note: 'locker' },
      { Reference: 'R4', Result: 'unmatched', Received: NOW },
    ],
  };
  const note = n.dailyNote(db, NOW);
  assert.match(note, /R1: flagged: name/);
  assert.match(note, /R2: unmatched/);
  assert.doesNotMatch(note, /R3|R4/);
  assert.match(note, /Dance \(tickets, open\): 0 paid \(0 in the last day\), 2 held and not paid/);
  assert.match(n.dailyNote({ Sales: [], Orders: [], Lines: [], Payments: [] }, NOW), /Nothing needs you/);
});

test('dailyNote: money to send back for a duplicate is listed until it has a note', () => {
  const dup = { Reference: 'R9', Result: 'duplicate, refund due', Received: NOW };
  const note = (p) => n.dailyNote({ Sales: [], Orders: [], Lines: [], Payments: [p] }, NOW);
  assert.match(note(dup), /R9: duplicate, refund due/);
  assert.doesNotMatch(note({ ...dup, Note: 'sent back' }), /R9/);
});

test('dailyNote: says first when Interac mail has not been read for over 2 hours', () => {
  const db = { Sales: [], Orders: [], Lines: [], Payments: [] };
  assert.match(n.dailyNote(db, NOW, NOW - 3 * HOUR).split('\n')[0], /Interac mail has not been read since .*4:00.*Toronto/);
  assert.doesNotMatch(n.dailyNote(db, NOW, NOW - HOUR), /Interac/);
  assert.doesNotMatch(n.dailyNote(db, NOW, 0), /Interac/);
});

test('dailyNote: seats of a hand-typed order count, whatever the capitals and spaces', () => {
  const db = { Sales: [{ Slug: 'd', Name: 'Dance', Status: 'open' }], Orders: [{ Code: 'M-001', Status: 'waiting', Sale: 'D ' }], Lines: [{ Order: ' m-001 ' }], Payments: [] };
  assert.match(n.dailyNote(db, NOW), /1 held and not paid/);
});

test('dailyNote: one line for each sale, in the words of tickets, merch and lockers', () => {
  const recent = new Date(NOW - HOUR);
  const order = (Code, Sale, Status, over) => ({ Code, Sale, Status, Name: 'Jo Lee', 'Paid At': Status === 'paid' ? recent : '', ...over });
  const winter = Object.values(lockerPeriods(NOW)).filter((option) => option.startsWith('Winter'))[0];
  const db = {
    Sales: [
      { Slug: 'dance', Name: 'Dance', Kind: 'ticket', Status: 'open', Capacity: 10 }, { Slug: 'hoodie', Name: 'Hoodie', Kind: 'merch', Status: 'paused' },
      { Slug: 'lockers', Name: 'ECE Locker', Kind: 'locker', Status: 'open' }, { Slug: 'old', Name: 'Old', Kind: 'ticket', Status: 'draft' },
    ],
    Orders: [order('A', 'dance', 'paid'), order('B', 'dance', 'waiting'), order('C', 'hoodie', 'paid'), order('D', 'hoodie', 'paid', { 'Collected At': recent, 'Paid At': new Date(NOW - 90 * HOUR) }), order('E', 'lockers', 'paid'), order('F', 'lockers', 'paid'), order('G', 'lockers', 'void')],
    Lines: [{ Order: 'A' }, { Order: 'A' }, { Order: 'B' }, { Order: 'C' }, { Order: 'D' }, { Order: 'E', Item: 'Locker 1', Option: winter }, { Order: 'F', Item: 'Locker 1', Option: winter }, { Order: 'G', Item: 'Locker 9', Option: winter }],
    Lockers: [{ Number: 1 }, { Number: 2 }, { Number: 3 }],
    Payments: [{ Reference: 'R1', Result: 'flagged: name', Received: NOW, 'Order Code': 'c' }],
  };
  const note = n.dailyNote(db, NOW);
  assert.match(note, /^Dance \(tickets, open\): 2 paid \(2 in the last day\), 1 held and not paid, 7 left$/m);
  assert.match(note, /^Hoodie \(merch, paused\): 2 paid \(1 in the last day\), 0 held and not paid, 1 to collect$/m);
  assert.match(note, new RegExp(`^ECE Locker \\(lockers, open\\): 2 paid .* 2 free for ${winter}$`, 'm'));
  assert.match(note, /R1: flagged: name \(Hoodie, order C, Jo Lee\)/);
  assert.match(note, new RegExp(`Locker 1 for ${winter} is given out twice: orders E, F`));
  assert.doesNotMatch(note, /Old|Locker 9/);
  // Only the paid merch that is neither collected nor arranged
  assert.equal(note.match(/set a pickup time/g).length, 1);
  assert.match(note, /^Email Jo Lee \(.*\) to set a pickup time for Hoodie, order C\. /m);
  db.Orders[2].Note = 'Tuesday 3 PM';
  assert.doesNotMatch(n.dailyNote(db, NOW), /set a pickup time/);
  db.Lines[6].Item = 'Lokcer 2';
  assert.match(n.dailyNote(db, NOW), /Order F has "Lokcer 2", which is not in the Lockers tab/);
});
