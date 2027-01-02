import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import ErrorBoundary from './ErrorBoundary';

test('a part that fails shows what to do instead of a blank page', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const Broken = () => { throw new Error('broken'); };
  render(<ErrorBoundary><Broken /></ErrorBoundary>);
  expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
});
