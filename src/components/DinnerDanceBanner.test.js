import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DinnerDanceBanner from './DinnerDanceBanner';
import { useYearContent } from '../hooks/useSiteContent';

jest.mock('../hooks/useSiteContent', () => ({ useYearContent: jest.fn() }));

function renderWith(settings, status = 'ready') {
  const rows = Object.entries(settings).map(([Name, Value]) => ({ Name, Value }));
  useYearContent.mockImplementation((tab) => ({ rows: tab === 'Dinner Dance' ? rows : [], status }));
  return render(<DinnerDanceBanner />, { wrapper: MemoryRouter });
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
