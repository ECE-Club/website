import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Lockers from './Lockers';
import Buy from './Buy';
import Order from './Order';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));
jest.mock('../config', () => ({ __esModule: true, PAY_EMAIL: 'ece@skule.ca', CAPTCHA_SITE_KEY: '' }));

const YEAR = 'Fall 2027 and Winter 2028';
const SALE = {
  slug: 'lockers', name: 'ECE Locker', type: 'Lockers', kind: 'locker', state: 'open', opens: '', closes: '', details: '', etransferDiscount: 0, discountPer: 'item',
  card: false, guests: false, questions: ['Student number', 'UTORid'], maxPerOrder: 1, left: null,
  items: [['Fall 2027', 25, 0], ['Winter 2028', 25, 20], [YEAR, 40, 4]].map(([option, price, left]) => ({ name: 'Locker', option, price, left })),
};
const open = (path = '/lockers') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/lockers" element={<Lockers />} /><Route path="/buy/:slug" element={<Buy />} /><Route path="/order" element={<Order />} /></Routes>
  </MemoryRouter>,
);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  sessionStorage.clear();
  window.scrollTo = jest.fn();
  Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'uuid-1' } });
});

test('points to the form until the sale is set up, and says so when it cannot ask', async () => {
  callOrders.mockResolvedValue({ ok: false, reason: 'not_found' });
  const { unmount } = open();
  expect(await screen.findByRole('link', { name: 'Open the sign-up form' })).toHaveAttribute('href', expect.stringContaining('docs.google.com/forms'));
  unmount();
  callOrders.mockResolvedValue({ ok: false, reason: 'refused' });
  open();
  expect(await screen.findByText(/could not check the lockers/)).toBeInTheDocument();
});

test.each([['sold_out', /Every locker is taken/], ['paused', /Rentals are paused/], ['early', /open again on September 1/]])('cannot be rented when %s', async (state, words) => {
  callOrders.mockResolvedValue({ ok: true, sale: { ...SALE, state } });
  open();
  expect(await screen.findByText(words)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Rent a locker' })).not.toBeInTheDocument();
});

test('rents one locker with a U of T email, a student number and a UTORid, and gives the number once paid', async () => {
  const order = { token: 'order-token', code: '4K7D2R', saleSlug: 'lockers', saleName: 'ECE Locker', kind: 'locker', status: 'waiting', name: 'John Doe', email: 'j@mail.utoronto.ca', total: 40, cardTotal: 40, collectedAt: '', lines: [{ token: '', item: 'Locker', option: YEAR, price: 40, person: 'John Doe' }] };
  callOrders.mockImplementation(async (action) => (action === 'sale' ? { ok: true, sale: SALE } : { ok: true, order }));
  const { unmount } = open();
  expect(await screen.findByText('4 left')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('link', { name: 'Rent a locker' }));
  expect(await screen.findByRole('radio', { name: /^Fall 2027\b.*Sold out/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('radio', { name: /^Winter 2028/ }));
  fireEvent.click(screen.getByRole('radio', { name: new RegExp(YEAR) }));
  press('Continue to details');
  expect(screen.queryByText('Who is buying?')).not.toBeInTheDocument();
  type('Full name', 'John Doe');
  type('U of T email', 'john@example.com');
  type('Phone', '416-555-0142');
  type('Student number', '12ab');
  type('UTORid', 'j@mail');
  press('Continue to payment');
  expect(screen.getByText('Fix 3 things to continue')).toBeInTheDocument();
  type('U of T email', 'j@mail.utoronto.ca');
  type('Student number', '1001234567');
  type('UTORid', 'doejohn1');
  press('Continue to payment');
  fireEvent.click(screen.getByRole('checkbox', { name: /exactly \$40\.00/ }));
  press('Place order and see how to pay');
  expect(await screen.findByText('4K7D2R John Doe')).toBeInTheDocument();
  expect(callOrders.mock.calls.find(([action]) => action === 'order')[1].lines).toEqual([
    { item: 'Locker', option: YEAR, person: 'John Doe', email: 'j@mail.utoronto.ca', answers: { 'Student number': '1001234567', UTORid: 'doejohn1' } },
  ]);
  unmount();
  order.status = 'paid';
  order.lines = [{ ...order.lines[0], token: 'line-1', item: 'Locker 16' }];
  open('/order#order-token');
  expect(await screen.findByRole('heading', { name: 'Locker 16' })).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /ticket|pickup/i })).not.toBeInTheDocument();
});
