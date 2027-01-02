import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import useSales from './useSales';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));

function Show() {
  const { sales, status } = useSales();
  return <p>{status} {sales.length} {sales.map((sale) => sale.state).join(' ')}</p>;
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

test('a sale opens by itself at its time for people already on the page', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2099-01-11T23:59:00-05:00'));
  const sale = (opens) => ({ state: 'early', opens });
  callOrders.mockResolvedValue({ ok: true, sales: [sale('2099-01-12T05:00:00.000Z'), sale('2099-01-01T05:00:00.000Z'), sale('')] });
  render(<Show />);
  await act(async () => {});
  expect(screen.getByText('ready 3 early early early')).toBeInTheDocument();
  act(() => jest.advanceTimersByTime(60000));
  expect(screen.getByText('ready 3 open early early')).toBeInTheDocument();
  jest.useRealTimers();
});
