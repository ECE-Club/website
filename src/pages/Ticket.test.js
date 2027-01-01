import React from 'react';
import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Ticket from './Ticket';
import { callOrders } from '../lib/orders';

jest.mock('../lib/orders', () => ({ callOrders: jest.fn() }));
jest.mock('qrcode.react', () => ({
    QRCodeSVG: ({ value }) => <output data-testid="qr">{value}</output>,
    QRCodeCanvas: () => <canvas />,
}));

const TICKET = {
    token: 'line-1', kind: 'ticket', saleSlug: 'dance', saleName: 'Test Dance', status: 'paid', person: 'Sam Lee',
    item: 'Standard ticket', option: '', usedAt: '', items: [],
};

let ticket;
let checkin;

beforeEach(() => {
    localStorage.clear();
    window.scrollTo = jest.fn();
    let scans = 0;
    Object.defineProperty(window, 'crypto', {
        configurable: true, value: { randomUUID: () => { scans += 1; return `scan-${scans}`; } },
    });
    ticket = TICKET;
    checkin = jest.fn().mockResolvedValue({ ok: true, ticket: { ...TICKET, usedAt: '2027-02-12T23:42:00Z' } });
    callOrders.mockImplementation((action, data) =>
        (action === 'checkin' ? checkin(data) : Promise.resolve({ ok: true, ticket })));
});

const open = (hash = '#line-1') => render(<MemoryRouter initialEntries={[`/ticket${hash}`]}><Ticket /></MemoryRouter>);
const doorPhone = (event = { slug: 'dance', name: 'Test Dance' }) => {
    localStorage.setItem('doorCode', 'door-code');
    if (event) localStorage.setItem('doorEvent', JSON.stringify(event));
};
const press = (name) => fireEvent.click(screen.getByRole('button', { name }));
const LET_IN = 'Name matches: let them in';

test('shows the name, sale, status and a QR code of this page', async () => {
    open();
    expect(await screen.findByRole('heading', { name: 'Sam Lee' })).toBeInTheDocument();
    expect(callOrders).toHaveBeenCalledWith('ticket', { token: 'line-1' });
    expect(screen.getByText('Standard ticket')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Test Dance' })).toBeInTheDocument();
    expect(screen.getByText('Paid')).toBeInTheDocument();
    expect(screen.getByTestId('qr').textContent).toBe('http://localhost/ticket#line-1');
    expect(screen.queryByRole('button', { name: LET_IN })).not.toBeInTheDocument();
});

test.each(['waiting', 'void', 'refunded'])('shows no QR code when %s', async (status) => {
    ticket = { ...TICKET, status };
    open();
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByTestId('qr')).not.toBeInTheDocument();
});

test('lists what a merch pickup code covers', async () => {
    ticket = { ...TICKET, kind: 'merch', items: [{ item: 'Hoodie', option: 'M' }, { item: 'Hoodie', option: 'M' }] };
    open('#order-token');
    expect(await screen.findByText('Show this QR code to pick up')).toBeInTheDocument();
    expect(screen.getByText('Hoodie, M')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
});

test('saves a branded picture with the QR code', async () => {
    const drawn = [];
    const context = new Proxy({}, {
        get: (target, key) => target[key] || ((...args) => { drawn.push([key, ...args]); }),
    });
    HTMLCanvasElement.prototype.getContext = () => context;
    HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,x';
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Save ticket to my phone' }));
    const words = drawn.filter(([what]) => what === 'fillText').map(([, text]) => text);
    expect(words).toEqual(expect.arrayContaining(['ECE Club presents', 'Test Dance', 'Sam Lee', 'Standard ticket']));
    expect(drawn.filter(([what]) => what === 'drawImage')).toHaveLength(2); // logo and QR code
    expect(click).toHaveBeenCalled();
    click.mockRestore();
});

test('a phone gets its door code at /ticket#door', () => {
    open('#door');
    fireEvent.change(screen.getByLabelText('Door code'), { target: { value: ' door-code ' } });
    press('Save door code');
    expect(localStorage.getItem('doorCode')).toBe('door-code');
    expect(callOrders).not.toHaveBeenCalled();
    press('Stop door check-in on this phone');
    expect(localStorage.getItem('doorCode')).toBeNull();
});

test('opening a ticket on a door phone checks nobody in', async () => {
    doorPhone();
    open();
    expect(await screen.findByRole('heading', { name: 'Valid. Check their ID.' })).toBeInTheDocument();
    expect(checkin).not.toHaveBeenCalled();
});

test('lets them in when the name matches', async () => {
    doorPhone();
    open();
    fireEvent.click(await screen.findByRole('button', { name: LET_IN }));
    expect(await screen.findByRole('heading', { name: 'Checked in. Let them in.' })).toBeInTheDocument();
    expect(checkin).toHaveBeenCalledWith({ token: 'line-1', door: 'door-code', scan: expect.any(String), sale: 'dance' });
});

test('stops when the name does not match, without checking in', async () => {
    doorPhone();
    open();
    fireEvent.click(await screen.findByRole('button', { name: 'Name does not match' }));
    expect(screen.getByRole('heading', { name: 'Stop. Name does not match.' })).toBeInTheDocument();
    expect(checkin).not.toHaveBeenCalled();
});

test('says when a used ticket was used', async () => {
    doorPhone();
    ticket = { ...TICKET, usedAt: '2027-02-12T23:42:00Z' };
    open();
    expect(await screen.findByRole('heading', { name: 'Stop. Already used.' })).toBeInTheDocument();
    expect(screen.getByText(/scanned at 6:42/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: LET_IN })).not.toBeInTheDocument();
});

test.each([
    ['used', 'Stop. Already used.'],
    ['unpaid', 'Stop. Not paid.'],
    ['void', 'Stop. Order cancelled.'],
    ['refunded', 'Stop. Refunded.'],
])('stops when the check-in is refused as %s', async (reason, heading) => {
    doorPhone();
    checkin.mockResolvedValue({ ok: false, reason, message: 'No.', usedAt: '2027-02-12T23:42:00Z' });
    open();
    fireEvent.click(await screen.findByRole('button', { name: LET_IN }));
    expect(await screen.findByRole('heading', { name: heading })).toBeInTheDocument();
});

test('forgets a wrong door code', async () => {
    doorPhone();
    checkin.mockResolvedValue({ ok: false, reason: 'door', message: 'No.' });
    open();
    fireEvent.click(await screen.findByRole('button', { name: LET_IN }));
    expect(await screen.findByRole('heading', { name: 'Wrong door code' })).toBeInTheDocument();
    expect(localStorage.getItem('doorCode')).toBeNull();
    expect(screen.getByLabelText('Door code')).toBeInTheDocument();
});

test('a door phone that could not load the ticket offers no check-in', async () => {
    doorPhone();
    callOrders.mockResolvedValue({ ok: false, reason: 'error', message: 'Something broke.' });
    open();
    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await screen.findByText('Something broke.');
    expect(callOrders).not.toHaveBeenCalledWith('checkin', expect.anything());
    expect(screen.queryByRole('heading', { name: 'Not checked in.' })).not.toBeInTheDocument();
});

// A lost reply must not turn the person just let in into "already used".
test('trying a check-in again sends the same scan', async () => {
    doorPhone();
    checkin.mockResolvedValueOnce({ ok: false, reason: 'error', message: 'No.' });
    open();
    fireEvent.click(await screen.findByRole('button', { name: LET_IN }));
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
    await screen.findByRole('heading', { name: 'Checked in. Let them in.' });
    expect(checkin.mock.calls[1][0].scan).toBe(checkin.mock.calls[0][0].scan);
});

test('the first ticket asks staff to confirm the event', async () => {
    doorPhone(null);
    open('#line-1');
    expect(await screen.findByRole('heading', { name: 'Test Dance' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /let them in/ })).not.toBeInTheDocument();
    press('Yes, check in this event');
    expect(JSON.parse(localStorage.getItem('doorEvent'))).toEqual({ slug: 'dance', name: 'Test Dance' });
    press('Name matches: let them in');
    await screen.findByRole('heading', { name: 'Checked in. Let them in.' });
    expect(checkin.mock.calls[0][0].sale).toBe('dance');
});

test('stops a ticket for another event until this phone is switched', async () => {
    doorPhone({ slug: 'formal', name: 'Winter Formal' });
    open('#line-1');
    expect(await screen.findByRole('heading', { name: 'Stop. Wrong event.' })).toBeInTheDocument();
    expect(screen.getByText('This ticket is for Test Dance.')).toBeInTheDocument();
    expect(screen.getByText('Winter Formal')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /let them in/ })).not.toBeInTheDocument();
    press('Switch this phone to Test Dance');
    expect(screen.getByRole('button', { name: /let them in/ })).toBeInTheDocument();
    expect(checkin).not.toHaveBeenCalled();
});

test('stops when the script says the ticket is for another event', async () => {
    doorPhone();
    checkin.mockResolvedValue({ ok: false, reason: 'other_sale', message: 'This ticket is for Iron Ring.' });
    open('#line-1');
    fireEvent.click(await screen.findByRole('button', { name: 'Name matches: let them in' }));
    expect(await screen.findByRole('heading', { name: 'Stop. Wrong event.' })).toBeInTheDocument();
    expect(screen.getByText('This ticket is for Iron Ring.')).toBeInTheDocument();
});
