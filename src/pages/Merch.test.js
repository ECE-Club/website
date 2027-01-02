import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import Merch from './Merch';
import { MemoryRouter } from 'react-router-dom';
import useSales from '../hooks/useSales';
import { useLinks, useYearContent } from '../hooks/useSiteContent';

jest.mock('../hooks/useSales', () => jest.fn());
jest.mock('../hooks/useSiteContent', () => ({ useLinks: jest.fn(), useYearContent: jest.fn() }));

function renderWith(rows, status = 'ready', sales = []) {
  useSales.mockReturnValue({ sales, status: 'ready' });
  useYearContent.mockReturnValue({ rows, status });
  render(<Merch />, { wrapper: MemoryRouter });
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

const sale = (over) => ({ slug: 'mug', name: 'Mug', kind: 'merch', state: 'open', details: '', image: '', card: false, discountPer: 'order', maxPerOrder: 5, etransferDiscount: 0, items: [{ name: 'Mug', option: '', price: 12 }], ...over });

test('the checkout button is grey until the sale is open in the Sheet', () => {
  renderWith([product('/imgs/a.png')]);
  expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled();
  expect(screen.getByText(/Sales are closed/)).toBeInTheDocument();
});

test('an open sale turns on the button and sets the price, and a new product needs no saved row', () => {
  const shirt = sale({ slug: 'shirt', name: 'Shirt', image: '/imgs/s.png', items: [{ name: 'Shirt', option: 'S', price: 20 }, { name: 'Shirt', option: 'XXL', price: 25 }] });
  renderWith([{ ...product('/imgs/a.png'), Price: '$99' }], 'ready', [sale(), shirt, sale({ slug: 'dance', name: 'Dance', kind: 'ticket' })]);
  expect(screen.getAllByRole('link', { name: 'Checkout' }).map((link) => link.getAttribute('href'))).toEqual(['/buy/mug', '/buy/shirt']);
  expect(screen.getByText('$12 CAD')).toBeInTheDocument();
  expect(screen.getByText('From $20 CAD')).toBeInTheDocument();
  expect(screen.queryByText('Dance')).not.toBeInTheDocument();
});

test('a sold out product says so', () => {
  renderWith([product('/imgs/a.png')], 'ready', [sale({ state: 'sold_out' })]);
  expect(screen.getByText(/Sold out/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Checkout' })).toBeDisabled();
});
