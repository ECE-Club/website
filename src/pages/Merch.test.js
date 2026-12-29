import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Merch from './Merch';
import { useLinks, useYearContent } from '../hooks/useSiteContent';

jest.mock('../hooks/useSiteContent', () => ({ useLinks: jest.fn(), useYearContent: jest.fn() }));

function renderWith(rows, status = 'ready') {
  useYearContent.mockReturnValue({ rows, status });
  render(<Merch />);
}

const product = (Images) => ({ Name: 'Mug', Images, Available: 'no' });
const shown = () => screen.getByRole('img').getAttribute('alt');
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));

beforeEach(() => useLinks.mockReturnValue({ instagram: 'https://example.com/instagram' }));

test('one picture has no arrows, and no details button without pictures for it', () => {
  renderWith([product('/imgs/a.png')]);
  expect(shown()).toBe('Mug, picture 1');
  expect(screen.queryByRole('button', { name: /image/ })).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'View Details' })).not.toBeInTheDocument();
});

test('arrows go round three pictures both ways', () => {
  renderWith([product('/imgs/a.png, /imgs/b.png, /imgs/c.png')]);
  press('Previous image');
  expect(shown()).toBe('Mug, picture 3');
  press('Next image');
  expect(shown()).toBe('Mug, picture 1');
  press('Next image');
  expect(shown()).toBe('Mug, picture 2');
});

test.each([
  ['loading', 'Loading merch...'],
  ['failed', 'We could not load merch right now.'],
  ['ready', 'No merch right now.'],
])('says so when the rows are %s and empty', (status, message) => {
  renderWith([], status);
  expect(screen.getByText(message)).toBeInTheDocument();
});
