import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import Puzzles from './Puzzles';

afterEach(() => jest.useRealTimers());

test('a page left open moves to the new day at 4 am Toronto time', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2027-01-15T03:59:00-05:00'));
  // act waits for the coding puzzle, which loads on its own
  await act(async () => { render(<Puzzles />); });
  expect(screen.getByText('Thursday, January 14, 2027')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(90000));
  expect(screen.getByText('Friday, January 15, 2027')).toBeInTheDocument();
});
