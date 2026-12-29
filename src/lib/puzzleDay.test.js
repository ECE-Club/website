import { currentStreak, dayNumber, puzzleDay } from './puzzleDay';

test.each([
  ['winter, before 4 am', '2027-01-15T03:59:59-05:00', '2027-01-14'],
  ['winter, at 4 am', '2027-01-15T04:00:00-05:00', '2027-01-15'],
  ['summer, before 4 am', '2027-07-15T03:59:59-04:00', '2027-07-14'],
  ['summer, at 4 am', '2027-07-15T04:00:00-04:00', '2027-07-15'],
  ['clocks go forward, before 4 am', '2027-03-14T03:59:59-04:00', '2027-03-13'],
  ['clocks go forward, at 4 am', '2027-03-14T04:00:00-04:00', '2027-03-14'],
  ['clocks go back, before 4 am', '2027-11-07T03:59:59-05:00', '2027-11-06'],
  ['clocks go back, at 4 am', '2027-11-07T04:00:00-05:00', '2027-11-07'],
  ['late evening', '2027-01-15T23:59:59-05:00', '2027-01-15'],
])('%s', (_, instant, day) => {
  expect(puzzleDay(new Date(instant))).toBe(day);
});

test('day numbers go up by one, across months and years', () => {
  expect(dayNumber('2027-03-01') - dayNumber('2027-02-28')).toBe(1);
  expect(dayNumber('2028-01-01') - dayNumber('2027-12-31')).toBe(1);
});

test('a streak lasts through the next day and ends after a missed one', () => {
  const saved = { streak: 3, solvedOn: '2027-01-15' };
  expect(currentStreak(saved, '2027-01-15')).toBe(3);
  expect(currentStreak(saved, '2027-01-16')).toBe(3);
  expect(currentStreak(saved, '2027-01-17')).toBe(0);
  expect(currentStreak({}, '2027-01-17')).toBe(0);
});
