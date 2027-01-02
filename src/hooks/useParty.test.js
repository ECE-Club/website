import { renderHook } from '@testing-library/react';
import useParty from './useParty';
import useSales from './useSales';
import { useYearContent } from './useSiteContent';
import { DANCE } from '../lib/parties';

jest.mock('./useSales', () => jest.fn());
jest.mock('./useSiteContent', () => ({ useYearContent: jest.fn() }));

const NOW = new Date('2027-01-15T12:00:00-05:00');
const SALE = {
  slug: 'dinner-dance-2027', state: 'open', starts: '2027-02-13T01:00:00.000Z', ends: '2027-02-13T05:00:00.000Z', venue: 'The Hall', details: 'Doors at 7:45 PM.', card: false, discountPer: 'item', etransferDiscount: 0, maxPerOrder: 5,
  items: [{ name: 'Regular ticket', option: '', price: 135, details: '' }, { name: 'Drink ticket', option: '', price: 145, details: 'Ages 19+' }],
};
const party = (sales, saved = { status: 'tba', date: '2027-02-12 20:00', times: 'Evening' }, now = NOW) => {
  useSales.mockReturnValue({ sales });
  useYearContent.mockImplementation((tab) => ({
    status: 'ready',
    rows: tab === 'Dinner Dance' ? Object.entries(saved).map(([Name, Value]) => ({ Name, Value })) : [{ Name: 'Regular ticket', Price: '$1', Includes: 'Entry', Show: 'yes' }],
  }));
  return renderHook(() => useParty(DANCE, now)).result.current;
};

test('the saved words are used until the sale is in the Sheet', () => {
  expect(party([{ ...SALE, slug: 'test-dollar' }])).toMatchObject({ status: 'tba', year: 2027, tickets: [{ Price: '$1' }], settings: { times: 'Evening' } });
});

test('an open sale gives the date, place, prices and link by itself', () => {
  const { status, settings, tickets } = party([SALE]);
  expect(status).toBe('on-sale');
  expect(settings).toMatchObject({ date: '2027-02-12 20:00', times: '8:00 PM to 12:00 AM', venue: 'The Hall', note: 'Doors at 7:45 PM.', 'ticket link': 'https://ece.skule.ca/buy/dinner-dance-2027' });
  expect(tickets).toEqual([{ Name: 'Regular ticket', Price: '$135', Includes: 'Entry' }, { Name: 'Drink ticket', Price: '$145', Includes: 'Ages 19+' }]);
});

test.each([['early', 'announced'], ['sold_out', 'sold-out'], ['paused', 'closed']])('%s is shown as %s', (state, status) => {
  expect(party([{ ...SALE, state }]).status).toBe(status);
});

test('it is over after the date, and next year starts clean in May', () => {
  expect(party([SALE], undefined, new Date('2027-02-14T12:00:00-05:00')).status).toBe('over');
  expect(party([SALE], undefined, new Date('2027-05-02T12:00:00-04:00'))).toMatchObject({ status: 'tba', year: 2028, settings: {}, tickets: [] });
});
