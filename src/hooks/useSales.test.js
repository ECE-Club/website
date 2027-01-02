import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import useSales from './useSales';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));

function Show() {
  const { sales, status } = useSales();
  return <p>{status} {sales.length}</p>;
}

test('a failure is asked again, then one answer serves everything on the page', async () => {
  callOrders.mockResolvedValue({ ok: false, reason: 'busy' });
  const { unmount } = render(<Show />);
  expect(await screen.findByText('failed 0')).toBeInTheDocument();
  unmount();
  callOrders.mockResolvedValue({ ok: true, sales: [{}, {}] });
  render(<><Show /><Show /></>);
  expect(await screen.findAllByText('ready 2')).toHaveLength(2);
  expect(callOrders).toHaveBeenCalledTimes(2);
});
