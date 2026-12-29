import { render } from '@testing-library/react';
import Page from '../components/Page';
import useTitle from './useTitle';

function Homepage() {
  useTitle();
  return null;
}

test('names the page in the tab, and goes back to the site title on the homepage', () => {
  const { rerender } = render(<Page title="Events" />);
  expect(document.title).toBe('Events | ECE Club');
  rerender(<Homepage />);
  expect(document.title).toBe('ECE Club | University of Toronto');
});
