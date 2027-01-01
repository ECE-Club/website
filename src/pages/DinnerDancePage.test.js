import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DinnerDancePage from './DinnerDancePage';
import * as config from '../config';
import useContent, { useCurrentYear } from '../hooks/useContent';

jest.mock('../data/saved');
jest.mock('../config', () => ({
  __esModule: true, ALL_YEARS_SHEET_ID: '',
}));
jest.mock('../hooks/useContent', () => ({ __esModule: true, default: jest.fn(), useCurrentYear: jest.fn() }));

const SOON = 'Details coming soon. Follow us on Instagram for the announcement.';
const NOT_ON_SALE = 'Tickets are not on sale yet.';
const LINK = 'https://example.com/tickets';

function renderWith(settings, tickets = []) {
  config.ALL_YEARS_SHEET_ID = 'all';
  const rows = Object.entries(settings).map(([Name, Value]) => ({ Name, Value }));
  useContent.mockImplementation((sheetId, tab) =>
    ({ rows: tab === 'Dinner Dance' ? rows : tickets, status: 'ready' }));
  render(<DinnerDancePage />, { wrapper: MemoryRouter });
}

const getTickets = () => screen.queryByRole('link', { name: 'Buy tickets' });
const greyButton = () => screen.queryByRole('button', { name: 'Buy tickets' });

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2027-01-15T12:00:00-05:00'));
  config.ALL_YEARS_SHEET_ID = '';
  useCurrentYear.mockReturnValue({ year: '2026-2027', sheetId: 'sheet', years: [], status: 'ready' });
});

afterEach(() => jest.useRealTimers());

test('shows the placeholders when there is no sheet', () => {
  useContent.mockReturnValue({ rows: [], status: 'failed' });
  render(<DinnerDancePage />, { wrapper: MemoryRouter });
  expect(screen.getByText('ECE Dinner Dance 2T7')).toBeInTheDocument();
  expect(screen.getByText('Friday, February 12, 2027')).toBeInTheDocument();
  expect(screen.getAllByText('To be announced')).toHaveLength(3);
  expect(document.body).toHaveTextContent(SOON);
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://example.com/instagram');
  expect(screen.queryByText('Tickets')).not.toBeInTheDocument();
  expect(screen.getByText(/February 13, 2026/)).toBeInTheDocument();
  expect(getTickets()).not.toBeInTheDocument();
});

test('does not mix placeholders into Drive values', () => {
  renderWith({ Status: 'announced', Venue: 'Test Hall' });
  expect(screen.getByText('ECE Dinner Dance')).toBeInTheDocument();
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
  render(<DinnerDancePage />, { wrapper: MemoryRouter });
  expect(document.body).toHaveTextContent(message);
  expect(screen.queryByText('To be announced')).not.toBeInTheDocument();
  expect(screen.queryByText('ECE Dinner Dance 2T7')).not.toBeInTheDocument();
});

test('lists past dinner dances from this year and older ones', () => {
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
  render(<DinnerDancePage />, { wrapper: MemoryRouter });
  expect(screen.getByText('Winter Hall')).toBeInTheDocument();
  expect(screen.getByText('Old Hall')).toBeInTheDocument();
  expect(screen.getAllByText('2T6')).toHaveLength(2);
  expect(screen.queryByText('Pub')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'See 2T6 details' })).toHaveAttribute('href', '/events#2026-12-01');
  expect(screen.getByRole('link', { name: 'See 2T6 photos' })).toHaveAttribute('href', '/events#2026-02-13');
});

test('reads setting names in any case', () => {
  renderWith({ status: 'on-sale', date: '2027-02-12', 'ticket link': LINK });
  expect(getTickets()).toHaveAttribute('href', LINK);
});
