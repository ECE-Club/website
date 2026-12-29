import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CodingPuzzle from './CodingPuzzle';
import { problemFor } from '../lib/codingProblem';

const DAY = '2027-01-15';
const { title, slug, topic, hint } = problemFor(DAY);
const button = (name) => screen.getByRole('button', { name });
const solve = () => userEvent.click(button('I solved it'));

beforeEach(() => localStorage.clear());

test('shows the problem of the day and links to it on LeetCode in a new tab', () => {
  render(<CodingPuzzle day={DAY} />);
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  expect(screen.getByText(topic)).toBeInTheDocument();
  const link = screen.getByRole('link', { name: 'Open on LeetCode' });
  expect(link).toHaveAttribute('href', `https://leetcode.com/problems/${slug}/`);
  expect(link).toHaveAttribute('target', '_blank');
});

test('keeps the hint hidden until asked for', () => {
  render(<CodingPuzzle day={DAY} />);
  expect(button('Show hint')).toHaveAttribute('aria-expanded', 'false');
  expect(screen.getByText(hint)).not.toBeVisible();

  userEvent.click(button('Show hint'));
  expect(button('Hide hint')).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(hint)).toBeVisible();

  userEvent.click(button('Hide hint'));
  expect(screen.getByText(hint)).not.toBeVisible();
});

test('solving is announced and still there after a reload', () => {
  const { unmount } = render(<CodingPuzzle day={DAY} />);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(screen.queryByText(/Streak/)).not.toBeInTheDocument();
  solve();
  expect(screen.getByRole('status')).toHaveTextContent('Solved for today. A new problem comes at 4 am Toronto time.');

  unmount();
  render(<CodingPuzzle day={DAY} />);
  expect(screen.getByRole('status')).toHaveTextContent('Solved for today');
  expect(button('I solved it')).toHaveAttribute('aria-disabled', 'true');
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
});

test('the next day starts fresh and the streak carries on', () => {
  const { rerender } = render(<CodingPuzzle key={DAY} day={DAY} />);
  solve();
  rerender(<CodingPuzzle key="2027-01-16" day="2027-01-16" />);
  expect(screen.getByRole('status')).toBeEmptyDOMElement();
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
  solve();
  expect(screen.getByText('Streak: 2 days')).toBeInTheDocument();
});
