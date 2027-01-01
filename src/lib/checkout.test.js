import { demand } from './checkout';

const NOW = new Date('2027-01-20T12:00:00-05:00');
const sale = (left, over) => ({ kind: 'ticket', state: 'open', opens: '2027-01-17T12:00:00-05:00', capacity: 200, left, sold: 0, soldToday: 0, ...over });

test.each([
  ['few are taken', 190, []],
  ['a quarter is taken, 3 days in', 150, ['Selling out fast']],
  ['60% is taken', 80, ['Over 60% of tickets are gone']],
  ['80% is taken', 40, ['Over 80% of tickets are gone']],
  ['90% is taken', 20, ['Only 20 tickets left']],
  ['one is left', 1, ['Only 1 ticket left']],
])('when %s', (_, left, words) => {
  expect(demand(sale(left), NOW)).toEqual(words);
});

test('does not say it is selling fast in the first 3 days', () => {
  expect(demand(sale(150, { opens: '2027-01-18T12:00:00-05:00' }), NOW)).toEqual([]);
});

test('gives the real number sold from the first ticket, and today once it is over 8', () => {
  expect(demand(sale(199, { sold: 1, soldToday: 1 }), NOW)).toEqual(['1 ticket sold so far']);
  expect(demand(sale(190, { sold: 10, soldToday: 8 }), NOW)).toEqual(['10 tickets sold so far']);
  expect(demand(sale(190, { sold: 10, soldToday: 9 }), NOW)).toEqual(['10 tickets sold so far, 9 of them today']);
});

test('says nothing for merch, a closed sale, or a script that does not count yet', () => {
  expect(demand(sale(10, { kind: 'merch' }), NOW)).toEqual([]);
  expect(demand(sale(10, { state: 'closed' }), NOW)).toEqual([]);
  expect(demand({ kind: 'ticket', state: 'open', opens: '', left: 5 }, NOW)).toEqual([]);
});
