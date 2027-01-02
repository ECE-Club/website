import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import useSales from './useSales';
import useAnswer from '../components/checkout/useAnswer';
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

test('a sale page opens at once with what the site already knows, then shows the newest numbers', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2099-01-05T12:00:00-05:00'));
  callOrders.mockResolvedValue({ ok: true, sales: [{ slug: 'dance', left: 9 }] });
  const { unmount } = render(<Show />);
  await act(async () => {});
  unmount();
  const Page = () => { const { answer } = useAnswer('sale', 'slug', 'dance'); return <p>{answer ? `${answer.sale.left} left` : 'loading'}</p>; };
  let reply;
  callOrders.mockReturnValue(new Promise((done) => { reply = done; }));
  render(<Page />);
  expect(screen.getByText('9 left')).toBeInTheDocument();
  await act(async () => reply({ ok: true, sale: { slug: 'dance', left: 4 } }));
  expect(screen.getByText('4 left')).toBeInTheDocument();
  jest.useRealTimers();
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

test('a sale opens as soon as a sleeping device wakes up', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2099-02-11T20:00:00-05:00'));
  callOrders.mockResolvedValue({ ok: true, sales: [{ state: 'early', opens: '2099-02-12T05:00:00.000Z' }] });
  render(<Show />);
  await act(async () => {});
  // The clock moves on, but timers stood still
  jest.setSystemTime(new Date('2099-02-12T00:05:00-05:00'));
  act(() => jest.advanceTimersByTime(1000));
  expect(screen.getByText('ready 1 open')).toBeInTheDocument();
  jest.useRealTimers();
});

test('a page left open asks again after a failure', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2099-03-01T12:00:00-05:00'));
  callOrders.mockResolvedValue({ ok: false, reason: 'busy' });
  render(<Show />);
  await act(async () => {});
  expect(screen.getByText('failed 0')).toBeInTheDocument();
  callOrders.mockResolvedValue({ ok: true, sales: [{}] });
  await act(async () => { jest.advanceTimersByTime(70000); });
  expect(screen.getByText('ready 1')).toBeInTheDocument();
  jest.useRealTimers();
});
