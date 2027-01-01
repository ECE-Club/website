const test = require('node:test');
const assert = require('node:assert/strict');
const { eventEntry, googleLink, icsFile } = require('./calendar');

const sale = { 'Event Starts': new Date('2027-02-13T01:00:00Z'), 'Event Ends': new Date('2027-02-13T05:00:00Z'), Venue: 'Hall, Room 2; Toronto' };
const entry = () => eventEntry({ sale, saleName: 'Dinner Dance', title: 'Ticket for Sam Lee', lines: ['Order code 4K7D2R'], link: 'https://ece.skule.ca/ticket#abc', uid: 'abc' });

test('the Google link carries the times, the place and the ticket', () => {
  const url = new URL(googleLink(entry()));
  assert.equal(url.searchParams.get('dates'), '20270213T010000Z/20270213T050000Z');
  assert.equal(url.searchParams.get('location'), 'Hall, Room 2; Toronto');
  assert.equal(url.searchParams.get('details'), 'Ticket for Sam Lee\nOrder code 4K7D2R\nhttps://ece.skule.ca/ticket#abc');
});

test('the .ics file escapes text, folds long lines and keeps one uid per ticket', () => {
  const ics = icsFile(entry(), new Date('2027-01-01T00:00:00Z'));
  assert.ok(ics.split('\r\n').every((line) => line.length <= 61));
  const whole = ics.replace(/\r\n /g, '');
  assert.match(whole, /UID:abc@ece\.skule\.ca/);
  assert.match(whole, /LOCATION:Hall\\, Room 2\\; Toronto/);
  assert.match(whole, /DESCRIPTION:Ticket for Sam Lee\\nOrder code 4K7D2R\\n/);
});

test('no entry without a start, and four hours without an end', () => {
  assert.equal(eventEntry({ sale: {}, lines: [] }), null);
  assert.equal(eventEntry({ sale: { 'Event Starts': 'TBD' }, lines: [] }), null);
  const late = eventEntry({ sale: { 'Event Starts': sale['Event Starts'], 'Event Ends': 'late' }, lines: [] });
  assert.equal(late.to - late.from, 4 * 3600 * 1000);
  const open = eventEntry({ sale: { 'Event Starts': sale['Event Starts'] }, saleName: 'x', title: 'y', lines: [], link: 'z', uid: 'u' });
  assert.equal(open.to - open.from, 4 * 3600 * 1000);
});
