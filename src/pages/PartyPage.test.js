import '@testing-library/jest-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PartyPage from './PartyPage';
import * as config from '../config';
import { DANCE, IRON_RING } from '../lib/parties';
import useSales from '../hooks/useSales';
import useContent, { useCurrentYear } from '../hooks/useContent';

jest.mock('../hooks/useSales', () => jest.fn());
jest.mock('../data/saved');
jest.mock('../config', () => ({
  __esModule: true, ALL_YEARS_SHEET_ID: '',
}));
jest.mock('../hooks/useContent', () => ({ __esModule: true, default: jest.fn(), useCurrentYear: jest.fn() }));

const SOON = 'Tickets are not on sale yet. Follow us on Instagram for the announcement.';
const NOT_ON_SALE = 'Tickets are not on sale yet.';
const LINK = 'https://example.com/tickets';

function renderWith(settings, tickets = []) {
  config.ALL_YEARS_SHEET_ID = 'all';
  const rows = Object.entries(settings).map(([Name, Value]) => ({ Name, Value }));
  useContent.mockImplementation((sheetId, tab) =>
    ({ rows: tab === 'Dinner Dance' ? rows : tickets, status: 'ready' }));
  render(<PartyPage party={DANCE} />, { wrapper: MemoryRouter });
}

const getTickets = () => screen.queryByRole('link', { name: 'Buy tickets' });
const greyButton = () => screen.queryByRole('button', { name: 'Buy tickets' });

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2027-01-15T12:00:00-05:00'));
  config.ALL_YEARS_SHEET_ID = '';
  useSales.mockReturnValue({ sales: [], status: 'loading' });
  useCurrentYear.mockReturnValue({ year: '2026-2027', sheetId: 'sheet', years: [], status: 'ready' });
});

afterEach(() => jest.useRealTimers());

test('shows the placeholders when there is no sheet', () => {
  useContent.mockReturnValue({ rows: [], status: 'failed' });
  render(<PartyPage party={DANCE} />, { wrapper: MemoryRouter });
  expect(screen.getByText('ECE Dinner Dance 2T7')).toBeInTheDocument();
  expect(screen.getAllByText('Friday, February 12, 2027')).toHaveLength(2);
  expect(screen.getByText('Venue to be announced')).toBeInTheDocument();
  expect(screen.getByText('Times to be announced')).toBeInTheDocument();
  expect(document.body).toHaveTextContent(SOON);
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://example.com/instagram');
  expect(screen.queryByText('Tickets')).not.toBeInTheDocument();
  expect(screen.getByText(/February 13, 2026/)).toBeInTheDocument();
  expect(getTickets()).not.toBeInTheDocument();
});

test('does not mix placeholders into Drive values', () => {
  renderWith({ Status: 'announced', Venue: 'Test Hall' });
  expect(screen.getByText('ECE Dinner Dance 2T7')).toBeInTheDocument();
  expect(screen.getByText('Test Hall')).toBeInTheDocument();
  expect(screen.queryByText('Friday, February 12, 2027')).not.toBeInTheDocument();
});

test.each([
  ['tba', SOON],
  ['announced', NOT_ON_SALE],
  ['sold-out', 'Tickets are sold out.'],
  ['closed', 'Ticket sales are closed.'],
])('shows the %s message beside a greyed-out button', (Status, message) => {
  renderWith({ Status, Date: '2027-02-12', 'Ticket Link': LINK });
  expect(document.body).toHaveTextContent(message);
  expect(getTickets()).not.toBeInTheDocument();
  expect(greyButton()).toBeDisabled();
});

test('says when tickets go on sale, and counts down to it', () => {
  renderWith({ Status: 'announced', Date: '2027-02-12', Opens: '2027-01-20' });
  expect(screen.getByText('until tickets go on sale')).toBeInTheDocument();
  expect(screen.getByRole('timer')).toHaveTextContent('04days12hours');
  expect(screen.getByText('Tickets go on sale Wednesday, January 20, 2027.')).toBeInTheDocument();
  expect(greyButton()).toBeDisabled();
});

test('the tickets are inside a CN Tower only when the party is there', () => {
  renderWith({ Status: 'announced', Venue: 'CN Tower Observation Level' });
  const box = () => screen.getByRole('region', { name: 'Tickets' });
  expect(box().querySelectorAll('svg')).toHaveLength(2);
  expect(box()).toHaveTextContent('Get your tickets');
  cleanup();
  renderWith({ Status: 'announced', Venue: 'Test Hall' });
  expect(box().querySelectorAll('svg')).toHaveLength(0);
});

test('says the price is not known yet', () => {
  renderWith({ Status: 'tba', Date: '2027-02-12' });
  expect(screen.getByText('Price to be announced')).toBeInTheDocument();
});

test('links to the tickets when on sale', () => {
  renderWith({ Status: 'on-sale', Date: '2027-02-12', 'Ticket Link': LINK });
  expect(getTickets()).toHaveAttribute('href', LINK);
});

test.each(['http://example.com/tickets', 'mailto:a@example.com'])('keeps the button grey for the link %s', (link) => {
  renderWith({ Status: 'on-sale', Date: '2027-02-12', 'Ticket Link': link });
  expect(getTickets()).not.toBeInTheDocument();
  expect(screen.getByText(NOT_ON_SALE)).toBeInTheDocument();
});

test('says goodbye once the event is over', () => {
  renderWith({ Status: 'on-sale', Date: '2027-01-14', 'Ticket Link': LINK });
  expect(screen.getByText("That's a wrap. Thanks for coming!")).toBeInTheDocument();
  expect(greyButton()).not.toBeInTheDocument();
  expect(getTickets()).not.toBeInTheDocument();
});

test('lists only the ticket types marked to show', () => {
  renderWith({ Status: 'announced' }, [
    { Name: 'Shown ticket', Price: 'Shown price', Includes: 'Shown extras', Show: 'Yes' },
    { Name: 'Hidden ticket', Price: '', Includes: '', Show: 'no' },
  ]);
  expect(screen.queryByText('Price to be announced')).not.toBeInTheDocument();
  expect(screen.getByText('Shown ticket')).toBeInTheDocument();
  expect(screen.getByText('Shown price')).toBeInTheDocument();
  expect(screen.getByText('Shown extras')).toBeInTheDocument();
  expect(screen.queryByText('Hidden ticket')).not.toBeInTheDocument();
});

test.each([
  ['loading', 'Loading details...'],
  ['failed', 'We could not load the details right now. Follow us on Instagram for updates.'],
])('shows no placeholder facts while the sheet is %s', (status, message) => {
  config.ALL_YEARS_SHEET_ID = 'all';
  useContent.mockReturnValue({ rows: [], status });
  render(<PartyPage party={DANCE} />, { wrapper: MemoryRouter });
  expect(document.body).toHaveTextContent(message);
  expect(screen.queryByText(/to be announced/)).not.toBeInTheDocument();
  expect(screen.queryByText('ECE Dinner Dance 2T7')).not.toBeInTheDocument();
});

const OWN = { Status: 'on-sale', Date: '2027-02-12', 'Ticket Link': 'https://ece.skule.ca/buy/dance' };
const SALE = { slug: 'dinner-dance-2027', items: [], kind: 'ticket', state: 'open', opens: '', capacity: 200, left: 14, sold: 180, soldToday: 12 };

test('says how the sale is going beside the button', async () => {
  useSales.mockReturnValue({ sales: [SALE], status: 'ready' });
  renderWith(OWN);
  expect(await screen.findByText('Only 14 tickets left')).toBeInTheDocument();
  expect(screen.getByText('180 tickets sold so far, 12 of them today')).toBeInTheDocument();
});

test('the button turns grey by itself once every ticket is taken', async () => {
  useSales.mockReturnValue({ sales: [{ ...SALE, state: 'sold_out', left: 0 }], status: 'ready' });
  renderWith(OWN);
  expect(await screen.findByText('Tickets are sold out.')).toBeInTheDocument();
  expect(greyButton()).toBeDisabled();
});

test('opens our own checkout in the same tab', () => {
  renderWith({ Status: 'on-sale', Date: '2027-02-12', 'Ticket Link': 'https://ece.skule.ca/buy/dance' });
  expect(getTickets()).toHaveAttribute('href', '/buy/dance');
  expect(getTickets()).not.toHaveAttribute('target');
});

test('shows the photos of past dinner dances from this year and older ones on the page', () => {
  config.ALL_YEARS_SHEET_ID = 'all';
  useCurrentYear.mockReturnValue({
    year: '2026-2027', sheetId: 'sheet', years: [{ Year: '2025-2026', 'Sheet ID': 'last' }], status: 'ready',
  });
  const dance = (Start, Location) => ({ Title: 'Dance', Start, Location, Type: 'dinner dance', Show: 'yes' });
  const sheets = {
    sheet: [dance('2026-12-01', 'Winter Hall'), { ...dance('2026-11-01', 'Pub'), Type: '' }],
    last: [{ ...dance('2026-02-13', 'Old Hall'), Photos: '/imgs/events/a.webp' }],
  };
  useContent.mockImplementation((sheetId, tab) =>
    ({ rows: (tab === 'Events' && sheets[sheetId]) || [], status: 'ready' }));
  render(<PartyPage party={DANCE} />, { wrapper: MemoryRouter });
  expect(screen.getByText(/Winter Hall/)).toBeInTheDocument();
  expect(screen.getByText(/Old Hall/)).toBeInTheDocument();
  expect(screen.getAllByText('2T6')).toHaveLength(2);
  expect(screen.queryByText(/Pub/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Dinner Dance 2T6, photo 1' }));
  expect(screen.getByRole('dialog', { name: 'Dinner Dance 2T6 photos' })).toBeInTheDocument();
});

test('asks for songs until the Dinner Dance is over, and not for the Iron Ring', () => {
  const ask = () => screen.queryByRole('button', { name: 'Request a song' });
  renderWith({ Status: 'announced', Date: '2027-02-12' });
  expect(ask()).toBeInTheDocument();
  cleanup();
  renderWith({ Status: 'announced', Date: '2027-01-14' });
  expect(ask()).not.toBeInTheDocument();
  cleanup();
  render(<PartyPage party={IRON_RING} />, { wrapper: MemoryRouter });
  expect(ask()).not.toBeInTheDocument();
});

test('reads setting names in any case', () => {
  renderWith({ status: 'on-sale', date: '2027-02-12', 'ticket link': LINK });
  expect(getTickets()).toHaveAttribute('href', LINK);
});

test('moves to next year by itself in May, without last year\'s details', () => {
  const last = { Status: 'on-sale', Date: '2027-02-12', Venue: 'Old Hall', 'Ticket Link': LINK };
  const prices = [{ Name: 'Regular', Price: '$135', Show: 'yes' }];
  jest.setSystemTime(new Date('2027-04-30T12:00:00-04:00'));
  renderWith(last, prices);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ECE Dinner Dance 2T7');
  expect(screen.getByText("That's a wrap. Thanks for coming!")).toBeInTheDocument();
  cleanup();
  jest.setSystemTime(new Date('2027-05-01T12:00:00-04:00'));
  renderWith(last, prices);
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ECE Dinner Dance 2T8');
  expect(screen.getByText('Usually in February.')).toBeInTheDocument();
  expect(screen.getByText('Price to be announced')).toBeInTheDocument();
  expect(screen.queryByText('Old Hall')).not.toBeInTheDocument();
  expect(greyButton()).toBeDisabled();
});

test('the Iron Ring page has its own name, month and past years', () => {
  config.ALL_YEARS_SHEET_ID = 'all';
  const event = (Start, Location, Type) => ({ Title: 'Party', Start, Location, Type, Show: 'yes' });
  const events = [event('2026-02-28', 'Ring Pub', 'Iron Ring'), event('2026-02-13', 'Dance Hall', 'Dinner Dance')];
  useContent.mockImplementation((_, tab) => ({ rows: tab === 'Events' ? events : [], status: 'ready' }));
  render(<PartyPage party={IRON_RING} />, { wrapper: MemoryRouter });
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ECE Iron Ring After Party 2T7');
  expect(screen.getByText('Usually in March.')).toBeInTheDocument();
  expect(screen.getByText(/Ring Pub/)).toBeInTheDocument();
  expect(screen.queryByText(/Dance Hall/)).not.toBeInTheDocument();
});
