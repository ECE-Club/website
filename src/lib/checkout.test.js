import { demand, detailErrors } from './checkout';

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

test('asks each ticket holder for a year, a U of T email unless a guest, and an age that fits the ticket', () => {
  const YEAR = 'School year: 2T7, PEY, Guest';
  const AGE = 'Age on the day';
  const party = { kind: 'ticket', maxPerOrder: 5, left: null, questions: [YEAR, AGE, 'Dietary restrictions'], items: [{ name: 'Drink (19+)', option: '', price: 1, left: null }] };
  const errors = (answers, email = 'a.b@mail.utoronto.ca', typed = {}) => detailErrors(party, {
    buyerType: 'student', name: 'John Doe', email, phone: '4165550142', counts: { 'Drink (19+)|': 1 }, people: { 'Drink (19+)|#0': { answers, ...typed } },
  });
  const messages = (...given) => Object.values(errors(...given)).map(({ message }) => message);
  const good = { [YEAR]: '2T7', [AGE]: '19', 'Dietary restrictions': 'None' };
  expect(errors(good)).toEqual({});
  expect(messages({})).toEqual(['Choose one', 'Enter an age', 'Answer this, or write None']);
  expect(messages({ ...good, [AGE]: '18' })).toEqual([expect.stringContaining('ages 19 and over')]);
  expect(messages(good, 'a@example.com')).toEqual(['Use your U of T email. It ends in utoronto.ca']);
  expect(errors({ ...good, [YEAR]: 'Guest' }, 'a@example.com')).toEqual({});
  expect(errors({ ...good, [YEAR]: 'Guest' }, 'a@example.com', { email: '' })).toEqual({});
  expect(Object.keys(errors(good, 'a.b@mail.utoronto.ca', { email: '' }))).toEqual(['Drink (19+)|#0-email']);
});
