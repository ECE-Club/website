import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import Events from './Events';
import * as config from '../config';
import useContent, { useCurrentYear } from '../hooks/useContent';

jest.mock('../hooks/useContent', () => ({ __esModule: true, default: jest.fn(), useCurrentYear: jest.fn() }));
jest.mock('../data/saved');
jest.mock('../config', () => ({
  __esModule: true, ALL_YEARS_SHEET_ID: '',
}));

const NOTHING = 'Nothing scheduled right now. Follow us on Instagram for updates.';
const FAILED = 'We could not load events right now. Follow us on Instagram for updates.';
const LOADING = 'Loading events...';

const row = (cells) => ({ Title: 'Test event', Start: '2027-01-20', Show: 'yes', ...cells });
const ready = (...rows) => ({ rows, status: 'ready' });
const headings = (level) => screen.queryAllByRole('heading', { level }).map((h) => h.textContent);
const calendarLinks = () => screen.queryAllByRole('link', { name: /add to google calendar/i });

function renderDrive(sheets, years = { status: 'ready' }) {
  config.ALL_YEARS_SHEET_ID = 'all';
  useCurrentYear.mockReturnValue({
    year: '2026-2027',
    sheetId: 'now',
    years: [
      { Year: '2026-2027', 'Sheet ID': 'now' },
      { Year: '2025-2026', 'Sheet ID': 'last' },
      { Year: '2024-2025', 'Sheet ID': 'broken' },
    ],
    ...years,
  });
  useContent.mockImplementation((sheetId) => sheets[sheetId] ?? { rows: [], status: 'failed' });
  render(<Events />);
}

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2027-01-15T12:00:00-05:00'));
  config.ALL_YEARS_SHEET_ID = '';
  useCurrentYear.mockReturnValue({ year: '', sheetId: '', years: [], status: 'failed' });
  useContent.mockReturnValue({ rows: [], status: 'failed' });
});

afterEach(() => jest.useRealTimers());

test('shows the saved events and the announcement without a Drive sheet', () => {
  render(<Events />);
  expect(headings(1)).toEqual(['Events']);
  expect(headings(2)).toEqual(['Announcements', 'Upcoming', 'Past']);
  expect(headings(3)).toEqual(['Lockers', 'Next dance', 'Past panel', 'Past dance']);
  expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', 'https://example.com/lockers');
  expect(screen.getAllByRole('link', { name: 'More info' })).toHaveLength(1);
  expect(calendarLinks()).toHaveLength(1);
});

test('shows upcoming and past events from Drive, older years under their own heading', () => {
  renderDrive({
    now: ready(
      row({
        Title: 'Next one', Start: '2027-01-20 18:00', Location: 'BA1120', Description: 'Come by',
        Link: 'https://example.com/next', 'Link Label': 'Details', Image: 'https://drive.google.com/open?id=abc',
      }),
      row({ Title: 'Last one', Start: '2026-10-01', Link: 'http://example.com/unsafe' }),
    ),
    last: ready(row({ Title: 'Year before', Start: '2026-03-01' })),
  });
  expect(headings(3)).toEqual(['Next one', 'Last one', '2025-2026', 'Year before']);
  expect(screen.getByText('Wednesday, January 20, 2027, 6:00 PM')).toBeInTheDocument();
  expect(screen.getByText('BA1120')).toBeInTheDocument();
  expect(screen.getByText('Come by')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Details' })).toHaveAttribute('href', 'https://example.com/next');
  expect(screen.queryByRole('link', { name: 'More info' })).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: /Next one/ })).toHaveAttribute('src', 'https://drive.google.com/thumbnail?id=abc&sz=w800');
  expect(screen.getByRole('img', { name: /Next one/ })).toHaveAttribute('loading', 'lazy');
  expect(calendarLinks()).toHaveLength(1);
  expect(document.body).not.toHaveTextContent('Magellan');
  expect(document.body).not.toHaveTextContent(NOTHING);
});

test.each([
  ['the list of years', {}, { status: 'loading', year: '', sheetId: '', years: [] }],
  ['this year', { now: { rows: [], status: 'loading' } }, undefined],
])('says it is loading %s', (_, sheets, years) => {
  renderDrive(sheets, years);
  expect(screen.getByText(LOADING)).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(NOTHING);
});

test.each([
  ['the list of years', { status: 'failed', year: '', sheetId: '', years: [] }],
  ['this year', undefined],
])('says so when %s fails', (_, years) => {
  renderDrive({}, years);
  expect(document.body).toHaveTextContent(FAILED);
  expect(screen.getByRole('link', { name: 'Instagram' })).toHaveAttribute('href', 'https://example.com/instagram');
  expect(screen.queryByText('2025-2026')).not.toBeInTheDocument();
});

test('says nothing is scheduled when the sheet is empty', () => {
  renderDrive({ now: ready(), last: ready() });
  expect(document.body).toHaveTextContent(NOTHING);
  expect(headings(2)).toEqual(['Upcoming', 'Past']);
  expect(headings(3)).toEqual([]);
});

test("shows this year's announcements, which need no Start, only under Announcements", () => {
  renderDrive({
    now: ready(
      row({ Title: 'Lockers', Start: '', Type: 'ANNOUNCEMENT' }),
      row({ Title: 'Dated news', Type: 'Announcement' }),
      row({ Title: 'Hidden news', Type: 'Announcement', Show: 'no' }),
    ),
    last: ready(row({ Title: 'Old news', Type: 'Announcement' })),
  });
  expect(headings(2)).toEqual(['Announcements', 'Upcoming', 'Past']);
  expect(headings(3)).toEqual(['Lockers', 'Dated news']);
  expect(document.body).toHaveTextContent(NOTHING);
});

test("keeps last year's remaining events in Upcoming, in date order", () => {
  renderDrive({
    now: ready(row({ Title: 'New year', Start: '2027-03-01' })),
    last: ready(row({ Title: 'Still to come', Start: '2027-02-01' })),
  });
  expect(headings(3)).toEqual(['Still to come', 'New year']);
});
