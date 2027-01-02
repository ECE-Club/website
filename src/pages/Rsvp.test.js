import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Rsvp from './Rsvp';
import Buy from './Buy';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));
jest.mock('../config', () => ({ __esModule: true, PAY_EMAIL: 'ece@skule.ca', CAPTCHA_SITE_KEY: '' }));

const event = (over) => ({
  slug: 'talk', name: 'PEY Talk', type: 'Events', kind: 'rsvp', state: 'open', opens: '', closes: '', details: 'Pizza.', starts: '2027-01-20T23:00:00.000Z', ends: '2027-01-21T01:00:00.000Z',
  venue: 'BA1120', image: '', questions: ['First name', 'Last name', 'UTORid', 'Student number'], maxPerOrder: 1, left: 12, items: [{ name: 'RSVP', option: '', price: 0, left: null }], ...over,
});
const EVENTS = [event({ slug: 'games', name: 'Games Night', details: '' }), event(), event({ slug: 'later', name: 'Later', state: 'early' }), { ...event(), slug: 'hoodie', kind: 'merch' }];
const open = (path = '/rsvp') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes><Route path="/rsvp" element={<Rsvp />} /><Route path="/rsvp/:slug" element={<Rsvp />} /><Route path="/buy/:slug" element={<Buy />} /></Routes>
  </MemoryRouter>,
);
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));
const answers = (order) => callOrders.mockImplementation(async (action) => {
  if (action === 'list') return { ok: true, sales: EVENTS };
  return action === 'sale' ? { ok: true, sale: event() } : order;
});
const fill = () => {
  type('First name', 'Jo');
  type('Last name', 'Doe');
  type('U of T email', 'jo@mail.utoronto.ca');
  type('UTORid', 'doejo1');
  type('Student number', '1001234567');
};

beforeEach(() => {
  callOrders.mockReset();
  window.scrollTo = jest.fn();
  Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'uuid-1' } });
});

test('chooses between events at the same time, checks every box and gives a QR code', async () => {
  answers({ ok: true, order: { lines: [{ token: 'line-1' }] } });
  open();
  const list = await screen.findByLabelText('Which event are you coming to?');
  expect([...list.options].map((o) => o.textContent)).toEqual([
    'Choose an event', expect.stringMatching(/^Games Night, Wed, Jan 20, 6:00\sPM$/), expect.stringMatching(/^PEY Talk, Wed, Jan 20, 6:00\sPM$/),
  ]);
  expect(screen.queryByRole('button', { name: 'RSVP' })).not.toBeInTheDocument();
  type('Which event are you coming to?', 'talk');
  expect(screen.getByText('Pizza.')).toBeInTheDocument();
  press('RSVP');
  expect(screen.getByText('Fix 5 things to continue')).toBeInTheDocument();
  fill();
  type('U of T email', 'jo@gmail.com');
  press('RSVP');
  expect(screen.getByText('Use your U of T email. It ends in utoronto.ca')).toBeInTheDocument();
  type('U of T email', 'jo@mail.utoronto.ca');
  press('RSVP');
  expect(await screen.findByText('You are on the list!')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Open my QR code' })).toHaveAttribute('href', '/ticket#line-1');
  const [, sent] = callOrders.mock.calls.find(([action]) => action === 'order');
  expect(sent).toMatchObject({ slug: 'talk', token: 'uuid-1', name: 'Jo Doe', email: 'jo@mail.utoronto.ca' });
  expect(sent.lines).toEqual([{ item: 'RSVP', option: '', person: 'Jo Doe', email: 'jo@mail.utoronto.ca', answers: { 'First name': 'Jo', 'Last name': 'Doe', UTORid: 'doejo1', 'Student number': '1001234567' } }]);
});

test('a link to one event starts with it chosen, and a refusal keeps what was typed', async () => {
  answers({ ok: false, reason: 'already', message: 'You are already on the list for this event.' });
  open('/buy/talk');
  expect(await screen.findByLabelText('Which event are you coming to?')).toHaveValue('talk');
  fill();
  press('RSVP');
  expect(await screen.findByText('You are already on the list for this event.')).toBeInTheDocument();
  expect(screen.getByLabelText('UTORid')).toHaveValue('doejo1');
});

test('an event that is not open cannot be answered', async () => {
  answers();
  open('/rsvp/later');
  expect(await screen.findByText('RSVPs are not open yet')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'RSVP' })).not.toBeInTheDocument();
});

test('says so when nothing is open', async () => {
  callOrders.mockResolvedValue({ ok: true, sales: [EVENTS[2]] });
  open();
  expect(await screen.findByText('No RSVPs are open right now')).toBeInTheDocument();
});
