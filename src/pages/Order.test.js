import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Order, { PayByCard } from './Order';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));

const ORDER = {
    token: 'order-token', code: '4K7D2R', saleSlug: 'dance', saleName: 'Test Dance', kind: 'ticket', status: 'waiting',
    name: 'John Doe', email: 'john@example.com', total: 250, cardTotal: 260, collectedAt: '',
    lines: [
        { token: '', item: 'Standard ticket', option: '', price: 130, person: 'John Doe' },
        { token: '', item: 'Standard ticket', option: '', price: 130, person: 'Sam Lee' },
    ],
};
const PAID = { ...ORDER, status: 'paid', lines: ORDER.lines.map((line, i) => ({ ...line, token: `line-${i + 1}` })) };

let order;

beforeEach(() => {
    order = ORDER;
    localStorage.clear();
    window.scrollTo = jest.fn();
    Object.defineProperty(navigator, 'clipboard', {
        configurable: true, value: { writeText: jest.fn().mockResolvedValue() },
    });
    callOrders.mockImplementation(() => Promise.resolve({ ok: true, order }));
});

afterEach(() => jest.useRealTimers());

const open = (hash = '#order-token') => render(
    <MemoryRouter initialEntries={[`/order${hash}`]}><Order /></MemoryRouter>
);

test('shows the amount, the address and the message, each with a copy button', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Send $250.00 by e-transfer' })).toBeInTheDocument();
    expect(callOrders).toHaveBeenCalledWith('view', { token: 'order-token' });
    expect(screen.getByText('ece@skule.ca', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('4K7D2R John Doe')).toBeInTheDocument();
    for (const name of ['Copy address', 'Copy amount', 'Copy message']) {
        await act(async () => { fireEvent.click(screen.getByRole('button', { name })); }); // eslint-disable-line no-await-in-loop
    }
    expect(navigator.clipboard.writeText.mock.calls).toEqual([['ece@skule.ca'], ['250.00'], ['4K7D2R John Doe']]);
});

test('shows the same code after a refresh', async () => {
    const first = open();
    await screen.findByText('4K7D2R John Doe');
    first.unmount();
    open();
    expect(await screen.findByText('4K7D2R John Doe')).toBeInTheDocument();
});

test('after "I have sent it" says it is looking, and can go back', async () => {
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'I have sent it' }));
    expect(screen.getByRole('heading', { name: 'Looking for your payment' })).toBeInTheDocument();
    expect(screen.getByText('just now')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I have not sent it yet/ }));
    expect(screen.getByRole('heading', { name: 'Send $250.00 by e-transfer' })).toBeInTheDocument();
});

test.each(['waiting', 'paid', 'void', 'refunded'])('shows no deadline when %s', async (status) => {
    order = status === 'paid' ? PAID : { ...ORDER, status };
    open();
    await screen.findByRole('heading', { level: 1 });
    expect(document.body).not.toHaveTextContent(/\d+ (hours?|days?|minutes?)|deadline|g\.skule/i);
});

test('links to each ticket once paid', async () => {
    order = PAID;
    open();
    expect(await screen.findByRole('heading', { name: 'Your 2 tickets' })).toBeInTheDocument();
    expect(screen.getByText('We received your $250.00.')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Open ticket' }).map((link) => link.getAttribute('href')))
        .toEqual(['/ticket#line-1', '/ticket#line-2']);
});

test('links to the pickup code for paid merch', async () => {
    order = { ...PAID, kind: 'merch' };
    open();
    expect(await screen.findByRole('link', { name: 'Open pickup code' })).toHaveAttribute('href', '/ticket#order-token');
    expect(screen.getByText('We will email you to set a pickup time')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Open ticket' })).not.toBeInTheDocument();
});

test.each([
    ['void', 'This order was cancelled'],
    ['refunded', 'This order was refunded'],
])('says when the order is %s', async (status, heading) => {
    order = { ...ORDER, status };
    open();
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.getByText('Do not send money for this order')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Start a new order' })).toHaveAttribute('href', '/buy/dance');
});

test('checks again every minute while waiting and in view', async () => {
    jest.useFakeTimers();
    let visibility = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility });
    open();
    await screen.findByRole('heading', { level: 1 });
    const wait = () => act(async () => { jest.advanceTimersByTime(60000); });

    await wait();
    expect(callOrders).toHaveBeenCalledTimes(2);
    visibility = 'hidden';
    await wait();
    expect(callOrders).toHaveBeenCalledTimes(2);
    visibility = 'visible';
    order = PAID;
    await wait();
    expect(screen.getByRole('heading', { name: 'Your 2 tickets' })).toBeInTheDocument();
    await wait();
    expect(callOrders).toHaveBeenCalledTimes(3);
    delete document.visibilityState;
});

test('says so when the order is not found', async () => {
    callOrders.mockResolvedValue({ ok: false, reason: 'not_found', message: 'We could not find that order.' });
    open();
    expect(await screen.findByText('We could not find that order.')).toBeInTheDocument();
});

test('asks for nothing without a token', () => {
    open('');
    expect(screen.getByText(/link is not complete/)).toBeInTheDocument();
    expect(callOrders).not.toHaveBeenCalled();
});

test('asks only for what is left after a part payment', async () => {
    order = { ...ORDER, paid: 100 };
    open();
    expect(await screen.findByRole('heading', { name: 'Send $150.00 by e-transfer' })).toBeInTheDocument();
    expect(screen.getByText('We have received $100.00')).toBeInTheDocument();
});

test('offers a card only when the script says so, and opens Stripe', async () => {
    const go = jest.fn();
    callOrders.mockResolvedValue({ ok: true, url: 'https://checkout.stripe.com/c/1' });
    render(<PayByCard order={{ ...ORDER, token: 'order-token' }} go={go} />);
    await act(async () => { fireEvent.click(screen.getByText('Pay $260.00 by card')); });
    expect(callOrders).toHaveBeenCalledWith('card', { token: 'order-token' });
    expect(go).toHaveBeenCalledWith('https://checkout.stripe.com/c/1');
});

test('puts the card button on a waiting order that may use it', async () => {
    order = { ...ORDER, card: true };
    open();
    expect(await screen.findByText('Pay $260.00 by card')).toBeInTheDocument();
});

test('shows no card button without it', async () => {
    open();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText(/by card$/)).not.toBeInTheDocument();
});

test('back from Stripe it says not to pay again', async () => {
    render(<MemoryRouter initialEntries={['/order?card=done#order-token']}><Order /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Confirming your card payment' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /by e-transfer/ })).not.toBeInTheDocument();
});

test('still says not to send again after a reload', async () => {
    const first = open();
    fireEvent.click(await screen.findByRole('button', { name: 'I have sent it' }));
    first.unmount();
    open();
    expect(await screen.findByRole('heading', { name: 'Looking for your payment' })).toBeInTheDocument();
});

test('shows what is still owed when only part of it arrives', async () => {
    jest.useFakeTimers();
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'I have sent it' }));
    order = { ...ORDER, paid: 100 };
    await act(async () => { jest.advanceTimersByTime(60000); });
    expect(screen.getByRole('heading', { name: 'Send $150.00 by e-transfer' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'I have sent it' }));
    expect(screen.getByRole('heading', { name: 'Looking for your payment' })).toBeInTheDocument();
});

test('the card button works again after Back from Stripe', async () => {
    callOrders.mockResolvedValue({ ok: true, url: 'https://checkout.stripe.com/c/1' });
    render(<PayByCard order={ORDER} go={() => {}} />);
    await act(async () => { fireEvent.click(screen.getByText('Pay $260.00 by card')); });
    expect(screen.getByRole('button', { name: 'Opening...' })).toBeDisabled();
    const restored = new Event('pageshow');
    Object.defineProperty(restored, 'persisted', { value: true });
    act(() => { window.dispatchEvent(restored); });
    expect(screen.getByRole('button', { name: 'Pay $260.00 by card' })).toBeEnabled();
});

test('says a payment is being checked, and moves on once the order is paid', async () => {
    jest.useFakeTimers();
    order = { ...ORDER, checking: true, card: true };
    open();
    expect(await screen.findByRole('heading', { name: 'We need to check your payment' })).toBeInTheDocument();
    expect(screen.getByText('Do not send more money yet')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/by hand|\d+ (hours?|days?)/i);
    order = PAID;
    await act(async () => { jest.advanceTimersByTime(60000); });
    expect(screen.getByRole('heading', { name: 'Your 2 tickets' })).toBeInTheDocument();
});

test('a slow script is not asked again while it is still answering', async () => {
    jest.useFakeTimers();
    open();
    await screen.findByRole('heading', { level: 1 });
    callOrders.mockClear();
    callOrders.mockReturnValue(new Promise(() => {}));
    await act(async () => { jest.advanceTimersByTime(240000); });
    expect(callOrders).toHaveBeenCalledTimes(1);
});
