import { className, nextMoment, partySettings, partyYear, partyStatus, formatDate, timeLeft } from './party';

const BEFORE = new Date('2027-01-15T12:00:00-05:00');
const event = (status, date = '2027-02-12') => ({ status, date });

test.each(['tba', 'announced', 'on-sale', 'sold-out', 'closed'])('keeps the %s status', (status) => {
  expect(partyStatus(event(status), BEFORE)).toBe(status);
});

test('reads the status in any case and trimmed', () => {
  expect(partyStatus(event('  On-Sale '), BEFORE)).toBe('on-sale');
});

test.each(['', 'soon', 'over', undefined])('treats the status %p as tba', (status) => {
  expect(partyStatus(event(status), BEFORE)).toBe('tba');
});

test('is over only once the event day has ended in Toronto', () => {
  // Offsets are deliberately not Toronto's: these are the same instants seen from elsewhere.
  expect(partyStatus(event('on-sale'), new Date('2027-02-13T04:59:59Z'))).toBe('on-sale');
  expect(partyStatus(event('on-sale'), new Date('2027-02-13T05:00:00Z'))).toBe('over');
  expect(partyStatus(event('on-sale'), new Date('2027-02-13T10:00:00+09:00'))).toBe('on-sale');
});

test.each(['', 'February 12', '2027-13-01', '2027-02-30', undefined])('is never over with the date %p', (date) => {
  expect(partyStatus({ status: 'closed', date }, new Date('2099-01-01'))).toBe('closed');
});

test('formats the date without shifting it', () => {
  expect(formatDate('2027-02-12')).toBe('Friday, February 12, 2027');
  expect(formatDate('2027-02-12 18:00')).toBe('Friday, February 12, 2027');
  expect(formatDate('')).toBe('');
});

test('names the class after the event year', () => {
  expect(className(2027)).toBe('2T7');
  expect(className(2030)).toBe('3T0');
  expect(className(undefined)).toBe('');
});

test('counts the time left until the day begins in Toronto', () => {
  expect(timeLeft('2027-02-12', new Date('2027-02-10T22:58:57-05:00'))).toEqual({ days: 1, hours: 1, min: 1, sec: 3 });
  expect(timeLeft('2027-02-12', new Date('2027-02-12T00:00:00-05:00'))).toBeNull();
  expect(timeLeft('', BEFORE)).toBeNull();
});

test('counts to the start time when the date has one', () => {
  const noon = new Date('2027-02-12T12:00:00-05:00');
  expect(timeLeft('2027-02-12 20:00', noon)).toEqual({ days: 0, hours: 8, min: 0, sec: 0 });
  expect(timeLeft('2027-02-12 8 PM', BEFORE)).toEqual(timeLeft('2027-02-12', BEFORE));
  expect(partyStatus(event('on-sale', '2027-02-12 20:00'), new Date('2027-02-12T23:00:00-05:00'))).toBe('on-sale');
});

test('counts to the day tickets go on sale, then to the party', () => {
  const settings = { date: '2027-02-12 20:00', opens: '2027-01-12' };
  const at = (time, status = 'announced') => nextMoment({ status, settings }, new Date(time));
  expect(at('2027-01-11T23:59:59-05:00')).toEqual({ date: '2027-01-12', opens: true });
  expect(at('2027-01-12T00:00:00-05:00')).toEqual({ date: '2027-02-12 20:00', opens: false });
  expect(at('2027-01-05T12:00:00-05:00', 'closed').opens).toBe(false);
  expect(nextMoment({ status: 'tba', settings: { date: '2027-02-12' } }, BEFORE)).toEqual({ date: '2027-02-12', opens: false });
});

test('the opening day comes from the sale only while it waits to open', () => {
  const opens = '2027-01-12T05:00:00.000Z';
  expect(partySettings({ slug: 'a', state: 'early', opens }).opens).toBe('2027-01-12');
  expect(partySettings({ slug: 'a', state: 'paused', opens }).opens).toBe('');
});

test.each([['2027-01-01', 2027], ['2027-04-30', 2027], ['2027-05-01', 2028], ['2027-12-31', 2028], ['2028-02-01', 2028]])('on %s the next party is in %i', (day, year) => {
  expect(partyYear(new Date(`${day}T12:00:00-05:00`))).toBe(year);
});
