import { className, dinnerDanceStatus, formatDate, limitText, timeLeft } from './dinnerDance';

const BEFORE = new Date('2027-01-15T12:00:00-05:00');
const event = (status, date = '2027-02-12') => ({ status, date });

test.each(['tba', 'announced', 'on-sale', 'sold-out', 'closed'])('keeps the %s status', (status) => {
  expect(dinnerDanceStatus(event(status), BEFORE)).toBe(status);
});

test('reads the status in any case and trimmed', () => {
  expect(dinnerDanceStatus(event('  On-Sale '), BEFORE)).toBe('on-sale');
});

test.each(['', 'soon', 'over', undefined])('treats the status %p as tba', (status) => {
  expect(dinnerDanceStatus(event(status), BEFORE)).toBe('tba');
});

test('is over only once the event day has ended in Toronto', () => {
  // Offsets are deliberately not Toronto's: these are the same instants seen from elsewhere.
  expect(dinnerDanceStatus(event('on-sale'), new Date('2027-02-13T04:59:59Z'))).toBe('on-sale');
  expect(dinnerDanceStatus(event('on-sale'), new Date('2027-02-13T05:00:00Z'))).toBe('over');
  expect(dinnerDanceStatus(event('on-sale'), new Date('2027-02-13T10:00:00+09:00'))).toBe('on-sale');
});

test.each(['', 'February 12', '2027-13-01', '2027-02-30', undefined])('is never over with the date %p', (date) => {
  expect(dinnerDanceStatus({ status: 'closed', date }, new Date('2099-01-01'))).toBe('closed');
});

test('formats the date without shifting it', () => {
  expect(formatDate('2027-02-12')).toBe('Friday, February 12, 2027');
  expect(formatDate('2027-02-12 18:00')).toBe('Friday, February 12, 2027');
  expect(formatDate('')).toBe('');
});

test('names the class after the event year', () => {
  expect(className('2027-02-12')).toBe('2T7');
  expect(className('2030-02-08')).toBe('3T0');
  expect(className('')).toBe('');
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
  expect(dinnerDanceStatus(event('on-sale', '2027-02-12 20:00'), new Date('2027-02-12T23:00:00-05:00'))).toBe('on-sale');
});

test('says how many tickets there are, once that is known', () => {
  expect(limitText({ capacity: '200' })).toBe('Limited to 200 tickets');
  expect(limitText({})).toBe('Limited tickets');
});
