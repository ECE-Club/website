import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Buy from './Buy';
import Order from './Order';
import * as config from '../config';
import { callOrders } from '../lib/orders';
import { track } from '../lib/track';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));
jest.mock('../lib/track', () => ({ track: jest.fn() }));
jest.mock('../config', () => ({ __esModule: true, PAY_EMAIL: 'ece@skule.ca', CAPTCHA_SITE_KEY: '' }));

const item = (name, option, price, left = null) => ({ name, option, price, left });
const DANCE = {
    slug: 'dance', name: 'Test Dance', type: 'Dinner Dance', kind: 'ticket', state: 'open', opens: '', closes: '',
    details: 'A Friday in February', etransferDiscount: 5, discountPer: 'item', card: true, guests: true,
    questions: ['Food allergies'], maxPerOrder: 4, left: null,
    items: [item('Standard ticket', '', 130), item('Early bird', '', 120, 0)],
};
const HOODIE = {
    ...DANCE, slug: 'hoodie', name: 'Test Hoodie', kind: 'merch', details: '', discountPer: 'order', guests: false,
    questions: [], maxPerOrder: 1, items: [item('Hoodie', 'XS', 60, 0), item('Hoodie', 'M', 60, 3)],
};
const ORDER = { token: 'order-token', code: '4K7D2R', status: 'waiting' };

let sale;
let sendOrder;
let view;
let uuid;

beforeEach(() => {
    sessionStorage.clear();
    window.scrollTo = jest.fn();
    uuid = 0;
    Object.defineProperty(window, 'crypto', {
        configurable: true, value: { randomUUID: () => { uuid += 1; return `uuid-${uuid}`; } },
    });
    config.CAPTCHA_SITE_KEY = '';
    sale = DANCE;
    sendOrder = jest.fn().mockResolvedValue({ ok: true, order: ORDER });
    view = jest.fn().mockResolvedValue({ ok: true, order: ORDER });
    callOrders.mockImplementation((action, data) => {
        if (action === 'sale') return Promise.resolve({ ok: true, sale });
        return action === 'order' ? sendOrder(data) : view(data);
    });
});

afterEach(() => jest.useRealTimers());

let browserBack;
function Where() {
    const { pathname, hash } = useLocation();
    const navigate = useNavigate();
    browserBack = () => act(() => navigate(-1));
    return <output data-testid="where">{pathname + hash}</output>;
}

const open = (hash = '') => render(
    <MemoryRouter initialEntries={['/before', `/buy/${sale.slug}${hash}`]} initialIndex={1}>
        <Routes>
            <Route path="/buy/:slug" element={<Buy />} />
            <Route path="*" element={null} />
        </Routes>
        <Where />
    </MemoryRouter>
);

const button = (name) => screen.getByRole('button', { name });
const press = (name) => fireEvent.click(button(name));
const type = (label, value) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const typeNth = (label, n, value) => fireEvent.change(screen.getAllByLabelText(label)[n], { target: { value } });
const where = () => screen.getByTestId('where').textContent;
const sent = (n = 0) => sendOrder.mock.calls[n][0];

async function toDetails(tickets = 1) {
    await screen.findByRole('heading', { level: 1 });
    for (let i = 0; i < tickets; i += 1) press('More Standard ticket');
    press('Continue to details');
}

function fillBuyer() {
    type('Full name', 'John Doe');
    type(/^(U of T )?[Ee]mail$/, 'john.doe@mail.utoronto.ca');
    type('Phone', '416-555-0142');
}

async function toPayment() {
    await toDetails();
    fillBuyer();
    type('Food allergies', 'None');
    press('Continue to payment');
}

const agree = () => fireEvent.click(screen.getByRole('checkbox', { name: /I can send/ }));
const PLACE = 'Place order and see how to pay';

test('draws a ticket sale from its data', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Get your tickets' })).toBeInTheDocument();
    expect(screen.getByText('A Friday in February')).toBeInTheDocument();
    expect(screen.getByText('Standard ticket')).toBeInTheDocument();
    expect(screen.getByText('$130')).toBeInTheDocument();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'More Early bird' })).not.toBeInTheDocument();
    for (let i = 0; i < 6; i += 1) press('More Standard ticket');
    expect(screen.getByText('4 × Standard ticket')).toBeInTheDocument();
    expect(screen.getByText('$500.00')).toBeInTheDocument();
    expect(document.title).toBe('Test Dance | ECE Club');
    expect(document.querySelector('meta[name="robots"]').content).toBe('noindex'); // eslint-disable-line testing-library/no-node-access
});

test('will not continue with nothing chosen', async () => {
    open();
    await screen.findByRole('heading', { level: 1 });
    expect(button('Continue to details')).toBeDisabled();
});

test('draws a hoodie sale from its data', async () => {
    sale = HOODIE;
    open();
    expect(await screen.findByRole('heading', { name: 'Test Hoodie' })).toBeInTheDocument();
    expect(button(/XS/)).toBeDisabled();
    press('M');
    expect(screen.getByText('$55.00')).toBeInTheDocument();
    press('Continue to details');
    expect(screen.queryByText('Ticket 1')).not.toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /^Guest/ })).not.toBeInTheDocument();
    fillBuyer();
    press('Continue to payment');
    agree();
    press(PLACE);
    await screen.findByText(/uuid|order-token/);
    expect(sent().lines).toEqual([{
        item: 'Hoodie', option: 'M', person: 'John Doe', email: 'john.doe@mail.utoronto.ca', answers: {},
    }]);
});

test.each([
    ['sold_out', 'Test Dance is sold out'],
    ['early', 'Test Dance is not on sale yet'],
    ['closed', 'Ticket sales are closed'],
    ['paused', 'Sales are paused'],
])('says why when the sale is %s', async (state, heading) => {
    sale = { ...DANCE, state };
    open();
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue to details' })).not.toBeInTheDocument();
});

test('says so when there is no such sale', async () => {
    callOrders.mockResolvedValue({ ok: false, reason: 'not_found', message: 'There is no sale here.' });
    open();
    expect(await screen.findByText('There is no sale here.')).toBeInTheDocument();
});

test('a ticket takes the buyer name until it is changed', async () => {
    open();
    await toDetails(2);
    type('Full name', 'John Doe');
    const names = screen.getAllByLabelText('Ticket holder’s full name');
    expect(names[0]).toHaveValue('John Doe');
    expect(names[1]).toHaveValue('');
});

const toMerchDetails = async () => {
    sale = { ...HOODIE, guests: true };
    open();
    await screen.findByRole('heading', { name: 'Test Hoodie' });
    press('M');
    press('Continue to details');
};

test('a guest buying merch gives a host', async () => {
    await toMerchDetails();
    expect(screen.queryByLabelText('Host’s full name')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: /^Guest/ }));
    type('Host’s full name', 'Jane Host');
    type('Host’s U of T email', 'jane.host@mail.utoronto.ca');
    type('Full name', 'Maya Chen');
    type('Email', 'maya@example.com');
    type('Phone', '416-555-0196');
    press('Continue to payment');
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(sent()).toEqual({
        token: 'uuid-1', slug: 'hoodie', buyerType: 'guest', name: 'Maya Chen', email: 'maya@example.com',
        phone: '416-555-0196', hostName: 'Jane Host', hostEmail: 'jane.host@mail.utoronto.ca', discountCode: '', captcha: '',
        lines: [{ item: 'Hoodie', option: 'M', person: 'Maya Chen', email: 'maya@example.com', answers: {} }],
    });
});

test('staff buying merch must give a U of T email', async () => {
    await toMerchDetails();
    fireEvent.click(screen.getByRole('radio', { name: /^U of T staff/ }));
    type('Full name', 'Priya Nair');
    type('U of T email', 'priya@example.com');
    type('Phone', '416-555-0178');
    press('Continue to payment');
    expect(screen.getByText('Use your U of T email. It ends in utoronto.ca')).toBeInTheDocument();
});

test('tickets do not ask who is buying, and a guest can leave the email empty', async () => {
    const YEAR = 'School year: 2T7, Guest';
    sale = { ...DANCE, questions: [YEAR] };
    open();
    await toDetails(2);
    expect(screen.queryByText('Who is buying?')).not.toBeInTheDocument();
    type('Full name', 'John Doe');
    type('Email', 'john.doe@mail.utoronto.ca');
    type('Phone', '416-555-0142');
    typeNth('School year', 0, '2T7');
    typeNth('School year', 1, 'Guest');
    expect(screen.getByLabelText('U of T email')).toHaveValue('john.doe@mail.utoronto.ca');
    expect(screen.getByLabelText('Email (optional)')).toHaveValue('');
    typeNth('Ticket holder’s full name', 1, 'Maya Chen');
    press('Continue to payment');
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(sent()).toMatchObject({ buyerType: '', lines: [{ email: 'john.doe@mail.utoronto.ca', answers: { [YEAR]: '2T7' } }, { person: 'Maya Chen', email: '', answers: { [YEAR]: 'Guest' } }] });
});

test('marks mistakes and keeps what was typed', async () => {
    open();
    await toDetails();
    type('Full name', 'John Doe');
    type('Email', 'john.doe@mail.utoronto');
    type('Phone', '416-555');
    type('Food allergies', 'None');
    typeNth('Ticket holder’s email', 0, 'john.doe@mail.utoronto.ca');
    press('Continue to payment');
    expect(screen.getByText('Fix 2 things to continue')).toBeInTheDocument();
    expect(screen.getByText(/Email and phone, marked in red/)).toBeInTheDocument();
    expect(screen.getByText(/This looks incomplete/)).toBeInTheDocument();
    expect(screen.getByText('Enter all 10 digits')).toBeInTheDocument();
    expect(screen.getByLabelText('Phone')).toBeInvalid();
    expect(screen.getByLabelText('Full name')).toHaveValue('John Doe');
});

test('asks for the e-transfer promise only when there is money to send', async () => {
    open();
    await toPayment();
    expect(screen.getByRole('checkbox', { name: /exactly \$125\.00/ })).toBeInTheDocument();
    expect(button(PLACE)).toBeDisabled();
    agree();
    expect(button(PLACE)).toBeEnabled();
    expect(screen.queryByRole('radio', { name: /Card/ })).not.toBeInTheDocument();
});

test('a free order has no e-transfer to promise', async () => {
    sale = { ...DANCE, etransferDiscount: 0, items: [item('Standard ticket', '', 0)] };
    open();
    await toPayment();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByText(/e-transfer/i)).not.toBeInTheDocument();
    expect(button('Place order')).toBeEnabled();
});

test('does not promise an amount once a discount code is typed', async () => {
    open();
    await toPayment();
    type('Discount code (if you have one)', 'FRIEND');
    expect(screen.getByRole('checkbox', { name: /the amount shown after I order/ })).toBeInTheDocument();
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(sent().discountCode).toBe('FRIEND');
});

test('retries a failed send with the same token', async () => {
    open();
    await toPayment();
    agree();
    jest.useFakeTimers();
    sendOrder.mockResolvedValueOnce({ ok: false, reason: 'busy' }).mockResolvedValueOnce({ ok: false, reason: 'busy' });
    await act(async () => { press(PLACE); });
    expect(screen.getByText('Placing your order, please keep this page open')).toBeInTheDocument();
    for (let i = 0; i < 2; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
    expect(sendOrder).toHaveBeenCalledTimes(3);
    expect(new Set(sendOrder.mock.calls.map(([data]) => data.token)).size).toBe(1);
    expect(where()).toBe('/order#order-token');
});

test('shows how to pay as soon as the order is placed, without waiting to read it back', async () => {
    const order = { ...ORDER, saleName: 'Test Dance', kind: 'ticket', name: 'John Doe', total: 125, lines: [] };
    sendOrder.mockResolvedValue({ ok: true, order });
    let reply;
    view.mockReturnValue(new Promise((resolve) => { reply = resolve; }));
    render(
        <MemoryRouter initialEntries={['/buy/dance']}>
            <Routes><Route path="/buy/:slug" element={<Buy />} /><Route path="/order" element={<Order />} /></Routes>
        </MemoryRouter>
    );
    await toPayment();
    agree();
    press(PLACE);
    expect(await screen.findByText('4K7D2R John Doe')).toBeInTheDocument();
    // The script is still asked, and what it says wins
    await act(async () => { reply({ ok: true, order: { ...order, status: 'void' } }); });
    expect(await screen.findByRole('heading', { name: 'This order was cancelled' })).toBeInTheDocument();
});

test('after 6 retries it says so and keeps the token', async () => {
    open();
    await toPayment();
    agree();
    jest.useFakeTimers();
    sendOrder.mockResolvedValue({ ok: false, reason: 'busy', message: 'We could not reach the ticket system.' });
    view.mockResolvedValue({ ok: false, reason: 'not_found' });
    await act(async () => { press(PLACE); });
    for (let i = 0; i < 6; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
    expect(sendOrder).toHaveBeenCalledTimes(7);
    expect(screen.getByText('We could not reach the ticket system.')).toBeInTheDocument();
    await act(async () => { press(PLACE); });
    expect(sent(7).token).toBe('uuid-1');
    for (let i = 0; i < 6; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
});

test('shows why an order was refused', async () => {
    sendOrder.mockResolvedValue({ ok: false, reason: 'limit', message: 'Only 1 ticket is left.' });
    open();
    await toPayment();
    agree();
    press(PLACE);
    expect(await screen.findByText('Only 1 ticket is left.')).toBeInTheDocument();
    expect(where()).toBe('/buy/dance#pay');
});

test('two taps make one order', async () => {
    sendOrder.mockReturnValue(new Promise(() => {}));
    open();
    await toPayment();
    agree();
    const place = button(PLACE);
    fireEvent.click(place);
    fireEvent.click(place);
    expect(sendOrder).toHaveBeenCalledTimes(1);
});

test('a refresh keeps the token and the typed details', async () => {
    sendOrder.mockReturnValue(new Promise(() => {}));
    view.mockResolvedValue({ ok: false, reason: 'not_found' }); // the first try never arrived
    const first = open();
    await toPayment();
    agree();
    press(PLACE);
    first.unmount();
    open('#pay');
    await screen.findByRole('heading', { name: 'Check your order' });
    await waitFor(() => expect(button(PLACE)).toBeEnabled());
    await act(async () => { press(PLACE); });
    expect(sent(1)).toEqual(sent(0));
    expect(sent(1).token).toBe('uuid-1');
});

async function orderThenComeBack() {
    const first = open();
    await toPayment();
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    first.unmount();
    open();
}

test('offers an unpaid order on coming back, or a fresh one', async () => {
    await orderThenComeBack();
    expect(await screen.findByRole('heading', { name: 'You already have an order' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open my order' })).toHaveAttribute('href', '/order#order-token');
    press('Start another order');
    await toPayment();
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(sent(1).token).not.toBe(sent(0).token);
});

test.each(['paid', 'void'])('starts fresh when the earlier order is %s', async (status) => {
    view.mockResolvedValue({ ok: true, order: { ...ORDER, status } });
    await orderThenComeBack();
    expect(await screen.findByRole('heading', { name: 'Get your tickets' })).toBeInTheDocument();
});

test('sends the Turnstile answer when there is a site key', async () => {
    config.CAPTCHA_SITE_KEY = 'site-key';
    let solve;
    window.turnstile = { render: jest.fn((box, options) => { solve = options.callback; return 0; }), reset: jest.fn() };
    open();
    await toPayment();
    agree();
    press(PLACE);
    expect(screen.getByText('Complete the security check first.')).toBeInTheDocument();
    act(() => solve('human'));
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(sent().captcha).toBe('human');
    delete window.turnstile;
});

test('asks for a first and a last name', async () => {
    open();
    await toDetails();
    type('Full name', 'John');
    press('Continue to payment');
    expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription(/Enter a first and last name/);
});

test('closed merch is not called ticket sales', async () => {
    sale = { ...HOODIE, state: 'closed' };
    open();
    expect(await screen.findByRole('heading', { name: 'Sales are closed' })).toBeInTheDocument();
});

test('catches here what the script would refuse without saying where', async () => {
    open();
    await toDetails();
    fillBuyer();
    type('Phone', '416-555-0142 ext 5');
    type(/^(U of T )?[Ee]mail$/, 'john,doe@mail.utoronto.ca');
    press('Continue to payment');
    expect(screen.getByLabelText('Phone')).toBeInvalid();
    expect(screen.getByLabelText('Email')).toBeInvalid();
});

test('shows both prices when a card can be used', async () => {
    open();
    expect(await screen.findByText('Save $5 a ticket by e-transfer')).toBeInTheDocument();
    expect(screen.getByText('Standard ticket: $130, or $125 by e-transfer.')).toBeInTheDocument();
});

test('shows only the e-transfer price when the sale takes no card', async () => {
    sale = { ...DANCE, card: false };
    open();
    await toDetails();
    press('Back');
    expect(screen.getByText('1 × Standard ticket').parentElement).toHaveTextContent('$125.00');
    expect(screen.getByText('$125')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/\$130|Save \$|discount|by card/i);
});

test('says what to do when the security check is blocked', async () => {
    config.CAPTCHA_SITE_KEY = 'site-key';
    delete window.turnstile;
    open();
    await toPayment();
    act(() => { document.querySelector('script[src*="turnstile"]').dispatchEvent(new Event('error')); });
    expect(screen.getByRole('alert')).toHaveTextContent(/did not load.*Reload.*blocker.*ece@skule\.ca/);
    expect(screen.queryByRole('button', { name: PLACE })).not.toBeInTheDocument();
    expect(button('Reload the page')).toBeEnabled();
    expect(document.querySelector('script[src*="turnstile"]')).toBeNull();
});

test('says why when everything picked sells out while ordering', async () => {
    const early = item('Early bird', '', 120, 3);
    sale = { ...DANCE, items: [DANCE.items[0], early] };
    sendOrder.mockImplementation(() => {
        sale = { ...DANCE, items: [{ ...DANCE.items[0], left: 0 }, early] };
        return Promise.resolve({ ok: false, reason: 'sold_out', message: 'Sorry, this is sold out.' });
    });
    open();
    await toPayment();
    agree();
    press(PLACE);
    expect(await screen.findByRole('heading', { name: 'Get your tickets' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Sorry, this is sold out.');
    press('More Early bird');
    expect(screen.getByRole('heading', { name: 'Get your tickets' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

const LOST = { ok: false, reason: 'busy', message: 'We could not reach the ticket system.' };
const SAVED = { ok: true, order: ORDER };
const NONE = { ok: false, reason: 'not_found', message: 'We could not find that.' };

// Runs through every retry's pause
const settle = async () => {
    for (let i = 0; i < 20; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
};

async function placeAndLose() {
    open();
    await toPayment();
    agree();
    jest.useFakeTimers();
    press(PLACE);
    await settle();
}

test('opens the order that was saved when only the reply was lost', async () => {
    sendOrder.mockResolvedValue(LOST);
    await placeAndLose();
    expect(where()).toBe('/order#order-token');
});

test('looks for the order before sending it again', async () => {
    sendOrder.mockResolvedValue(LOST);
    view.mockResolvedValue(LOST);
    await placeAndLose();
    const tries = sendOrder.mock.calls.length;
    press(PLACE);
    await settle();
    expect(sendOrder).toHaveBeenCalledTimes(tries);
    view.mockResolvedValue(SAVED);
    press(PLACE);
    await settle();
    expect(sendOrder).toHaveBeenCalledTimes(tries);
    expect(where()).toBe('/order#order-token');
});

test('says the first order was saved when it was changed since, and can place a new one', async () => {
    sendOrder.mockResolvedValue(LOST);
    view.mockResolvedValue(NONE);
    await placeAndLose();
    view.mockResolvedValue(SAVED);
    sendOrder.mockResolvedValue({ ok: true, order: { ...ORDER, token: 'second' } });
    press('Change details');
    type('Phone', '416-555-0000');
    press('Continue to payment');
    const tries = sendOrder.mock.calls.length;
    press(PLACE);
    await settle();
    expect(screen.getByText('Your first order was saved')).toBeInTheDocument();
    expect(button('Open the first order')).toBeEnabled();
    expect(sendOrder).toHaveBeenCalledTimes(tries);
    press('Place the changed one as a new order');
    await settle();
    expect(sent(tries).token).not.toBe(sent(0).token);
    expect(sent(tries).phone).toBe('416-555-0000');
    expect(where()).toBe('/order#second');
});

test('asks for shorter answers instead of sending too much', async () => {
    sale = { ...DANCE, questions: Array.from({ length: 30 }, (_, n) => `Question ${n}`) };
    open();
    await toDetails();
    fillBuyer();
    sale.questions.forEach((question) => type(question, 'é'.repeat(150)));
    press('Continue to payment');
    agree();
    press(PLACE);
    expect(await screen.findByText(/too long to send/)).toBeInTheDocument();
    expect(sendOrder).not.toHaveBeenCalled();
});

test('the browser Back button goes back one step and keeps what was typed', async () => {
    open();
    await toPayment();
    expect(where()).toBe('/buy/dance#pay');
    browserBack();
    expect(screen.getByRole('heading', { name: 'Your details' })).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveValue('John Doe');
    browserBack();
    expect(screen.getByText('1 × Standard ticket')).toBeInTheDocument();
    browserBack();
    expect(where()).toBe('/before');
});

test('the Back on the page and in the browser agree', async () => {
    open();
    await toPayment();
    press('Back');
    expect(where()).toBe('/buy/dance#details');
    browserBack();
    expect(where()).toBe('/buy/dance');
});

test('a refresh stays on the same step', async () => {
    const first = open();
    await toPayment();
    first.unmount();
    open('#pay');
    expect(await screen.findByRole('heading', { name: 'Check your order' })).toBeInTheDocument();
});

test('the address cannot skip the details', async () => {
    open('#pay');
    expect(await screen.findByRole('heading', { name: 'Get your tickets' })).toBeInTheDocument();
    expect(where()).toBe('/buy/dance');
});

test('a refresh while the order was being placed opens it once it is saved', async () => {
    sendOrder.mockReturnValue(new Promise(() => {}));
    const first = open();
    await toPayment();
    agree();
    press(PLACE);
    first.unmount();
    open('#pay');
    await screen.findByText('/order#order-token');
    expect(sendOrder).toHaveBeenCalledTimes(1);
});

test('Back from a placed order offers that order, not the payment step', async () => {
    open();
    await toPayment();
    agree();
    press(PLACE);
    await screen.findByText('/order#order-token');
    browserBack();
    expect(await screen.findByRole('heading', { name: 'You already have an order' })).toBeInTheDocument();
});

// The clock starts when the tickets are chosen
async function toPaymentOnTheClock() {
    const first = open();
    await screen.findByRole('heading', { level: 1 });
    jest.useFakeTimers();
    await toPayment();
    return first;
}
const pass = (minutes) => act(async () => { jest.advanceTimersByTime(minutes * 60000); });

test('gives 8 minutes, which a refresh does not extend, then empties the order and leaves', async () => {
    const first = await toPaymentOnTheClock();
    expect(screen.getByRole('timer')).toHaveTextContent('8:00');
    await pass(3);
    expect(screen.getByRole('timer')).toHaveTextContent('5:00');
    first.unmount();
    open('#pay');
    await act(async () => {});
    expect(screen.getByRole('timer')).toHaveTextContent('5:00');
    await pass(4.5);
    expect(screen.getByRole('alert')).toHaveTextContent('Less than a minute');
    await pass(0.5);
    expect(where()).toBe('/dinnerdance');
    expect(sendOrder).not.toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem('checkout:dance'))).toMatchObject({ counts: {}, name: '', until: 0 });
});

test('an order being sent when the time runs out is not thrown away', async () => {
    let reply;
    sendOrder.mockReturnValue(new Promise((resolve) => { reply = resolve; }));
    await toPaymentOnTheClock();
    agree();
    press(PLACE);
    await pass(9);
    expect(where()).toBe('/buy/dance#pay');
    await act(async () => { reply({ ok: true, order: ORDER }); });
    expect(where()).toBe('/order#order-token');
});

test('a lost order is not called "nothing was ordered" when the time runs out', async () => {
    sendOrder.mockResolvedValue({ ok: false, reason: 'busy', message: 'Busy.' });
    view.mockResolvedValue({ ok: false, reason: 'busy', message: 'Busy.' });
    await toPaymentOnTheClock();
    agree();
    press(PLACE);
    for (let i = 0; i < 20; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
    const { token } = sent();
    for (let i = 0; i < 125; i += 1) await act(async () => { jest.advanceTimersByTime(4000); }); // eslint-disable-line no-await-in-loop
    expect(where()).toBe('/buy/dance#pay');
    expect(screen.getByText(/could not check if your order was saved/)).toBeInTheDocument();
    expect(JSON.parse(sessionStorage.getItem('checkout:dance')).token).toBe(token);
});

test('a page opened before the sale asks again when it opens, but not for a sale that is only announced', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2027-01-11T23:59:30-05:00'));
    sale = { ...DANCE, state: 'early', opens: '2027-01-12T05:00:00.000Z' };
    const first = open();
    await act(async () => {});
    expect(screen.getByRole('heading', { name: /not on sale yet/ })).toBeInTheDocument();
    sale = DANCE;
    await act(async () => { jest.advanceTimersByTime(29000); });
    expect(callOrders).toHaveBeenCalledTimes(1);
    await act(async () => { jest.advanceTimersByTime(8000); });
    expect(screen.queryByRole('heading', { name: /not on sale yet/ })).not.toBeInTheDocument();
    first.unmount();

    callOrders.mockClear();
    sale = { ...DANCE, state: 'early', opens: '2026-12-01T05:00:00.000Z' };
    open();
    await act(async () => {});
    await act(async () => { jest.advanceTimersByTime(120000); });
    expect(callOrders).toHaveBeenCalledTimes(1);
});

test('the typed details are not kept on the computer once the order is placed', async () => {
    open();
    await toPayment();
    agree();
    press(PLACE);
    await screen.findByText(/order-token/);
    expect(JSON.parse(sessionStorage.getItem('checkout:dance'))).toMatchObject({ placed: 'order-token', name: '', email: '', people: {} });
});

test('counts each step and the order once, without personal details', async () => {
    track.mockClear();
    open();
    await toPayment();
    agree();
    press(PLACE);
    await waitFor(() => expect(where()).toBe('/order#order-token'));
    expect(track.mock.calls).toEqual([['checkout_opened'], ['checkout_details'], ['checkout_payment'], ['order_placed']]);
});

test('counts a refused order with its reason', async () => {
    track.mockClear();
    sendOrder.mockResolvedValue({ ok: false, reason: 'captcha', message: 'Try the check again.' });
    open();
    await toPayment();
    agree();
    press(PLACE);
    await screen.findByText('Try the check again.');
    expect(track).toHaveBeenLastCalledWith('order_failed', { reason: 'captcha' });
});

test('works with the browser\'s storage blocked', async () => {
    const spy = jest.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => { throw new Error('blocked'); });
    open();
    await toPayment();
    agree();
    press(PLACE);
    expect(await screen.findByText(/order-token/)).toBeInTheDocument();
    spy.mockRestore();
});
