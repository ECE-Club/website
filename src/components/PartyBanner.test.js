import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PartyBanner from './PartyBanner';
import { useYearContent } from '../hooks/useSiteContent';

jest.mock('../hooks/useSiteContent', () => ({ useYearContent: jest.fn() }));

const toRows = (settings) => Object.entries(settings).map(([Name, Value]) => ({ Name, Value }));
function renderWith(settings, status = 'ready', ring = {}) {
  const tabs = { 'Dinner Dance': toRows(settings), 'Iron Ring': toRows(ring) };
  useYearContent.mockImplementation((tab) => ({ rows: tabs[tab] || [], status }));
  return render(<PartyBanner />, { wrapper: MemoryRouter });
}

beforeEach(() => jest.useFakeTimers().setSystemTime(new Date('2027-02-10T23:59:58-05:00')));
afterEach(() => jest.useRealTimers());

test('counts down every second', () => {
  renderWith({ status: 'tba', date: '2027-02-12' });
  expect(screen.getByRole('timer')).toHaveTextContent('01days00hours00min02sec');
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByRole('timer')).toHaveTextContent('01days00hours00min01sec');
  expect(screen.getByRole('heading')).toHaveTextContent('until ECE Dinner Dance 2T7');
});

test('counts down to the day tickets go on sale first', () => {
  jest.setSystemTime(new Date('2027-01-11T23:59:58-05:00'));
  renderWith({ status: 'announced', date: '2027-02-12 20:00', opens: '2027-01-12' });
  expect(screen.getByRole('timer')).toHaveTextContent('00days00hours00min02sec');
  expect(screen.getByRole('heading')).toHaveTextContent('until ECE Dinner Dance 2T7 tickets go on sale');
  expect(screen.getByRole('region')).toHaveTextContent('Friday, February 12, 2027. Limited tickets available, on sale Tuesday, January 12, 2027.');
});

test('says today on the day', () => {
  jest.setSystemTime(new Date('2027-02-12T09:00:00-05:00'));
  renderWith({ status: 'on-sale', date: '2027-02-12' });
  expect(screen.getByText('Today')).toBeInTheDocument();
  expect(screen.getByRole('heading')).toHaveTextContent(/^ECE Dinner Dance 2T7$/);
});

test.each([
  ['tba', 'on sale soon', 'See tickets'],
  ['on-sale', 'on sale now', 'Buy tickets'],
  ['sold-out', 'sold out', 'See tickets'],
])('with status %s says %s and links to the page', (status, words, button) => {
  renderWith({ status, date: '2027-02-12' });
  expect(screen.getByRole('region', { name: 'Dinner Dance' })).toHaveTextContent(words);
  expect(screen.getByRole('link', { name: button })).toHaveAttribute('href', '/dinnerdance');
});

test.each([
  ['there is no date', { status: 'tba' }, 'ready'],
  ['the dance is over', { status: 'on-sale', date: '2027-02-09' }, 'ready'],
  ['the sheet failed', {}, 'failed'],
])('is hidden when %s', (_, settings, status) => {
  const { container } = renderWith(settings, status);
  expect(container).toBeEmptyDOMElement();
});

test('counts down to the Iron Ring once the dance is over', () => {
  renderWith({ status: 'on-sale', date: '2027-02-09' }, 'ready', { status: 'tba', date: '2027-03-13' });
  expect(screen.getByRole('heading')).toHaveTextContent('until ECE Iron Ring After Party 2T7');
  expect(screen.getByRole('link', { name: 'See tickets' })).toHaveAttribute('href', '/ironring');
});
