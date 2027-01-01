import React from 'react';
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import readQr from 'jsqr';
import Scanner, { tokenIn } from './Scanner';
import Ticket from '../../pages/Ticket';
import { callOrders } from '../../lib/orders';

jest.mock('jsqr', () => ({ __esModule: true, default: jest.fn() }));
jest.mock('../../lib/orders', () => ({ callOrders: jest.fn() }));

let stop;

beforeEach(() => {
    localStorage.clear();
    window.scrollTo = jest.fn();
    stop = jest.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true, value: { getUserMedia: jest.fn().mockResolvedValue({ getTracks: () => [{ stop }] }) },
    });
    Object.defineProperty(window, 'crypto', { configurable: true, value: { randomUUID: () => 'scan-1' } });
    jest.spyOn(window.HTMLMediaElement.prototype, 'play').mockResolvedValue();
    jest.spyOn(window.HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(1280);
    jest.spyOn(window.HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(720);
    jest.spyOn(window.HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        drawImage: () => {}, getImageData: () => ({ data: [] }),
    });
    readQr.mockReturnValue(null);
});

const sees = (data) => readQr.mockReturnValue({ data });

test('takes the token only from a ticket link', () => {
    expect(tokenIn('https://ece.skule.ca/ticket#ab-12')).toBe('ab-12');
    expect(tokenIn('https://ece.skule.ca/ticket#door')).toBeUndefined();
    expect(tokenIn('https://example.com/other')).toBeUndefined();
    expect(tokenIn('ab-12')).toBeUndefined();
});

test('reports a ticket once, and turns the camera off when closed', async () => {
    sees('https://ece.skule.ca/ticket#line-1');
    const found = jest.fn();
    const view = render(<Scanner onToken={found} onStop={() => {}} />);
    await screen.findByLabelText('Camera');
    await act(() => new Promise((done) => setTimeout(done, 400)));
    expect(found.mock.calls).toEqual([['line-1']]);
    view.unmount();
    expect(stop).toHaveBeenCalled();
});

test('says so for another QR code and for the ticket just checked does nothing', async () => {
    sees('https://example.com/menu');
    const found = jest.fn();
    render(<Scanner skip="line-1" onToken={found} onStop={() => {}} />);
    expect(await screen.findByText('Not one of our tickets')).toBeInTheDocument();
    sees('https://ece.skule.ca/ticket#line-1');
    await act(() => new Promise((done) => setTimeout(done, 400)));
    expect(found).not.toHaveBeenCalled();
});

test('explains when the camera is refused', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValue(new Error('NotAllowedError'));
    render(<Scanner onToken={() => {}} onStop={() => {}} />);
    expect(await screen.findByText('The camera did not start')).toBeInTheDocument();
});

test('turns the camera off when the picture cannot be shown', async () => {
    window.HTMLMediaElement.prototype.play.mockRejectedValue(new Error('NotSupportedError'));
    render(<Scanner onToken={() => {}} onStop={() => {}} />);
    expect(await screen.findByText('The camera did not start')).toBeInTheDocument();
    expect(stop).toHaveBeenCalled();
});

test('on a door phone, scanning opens the check-in and comes back for the next ticket', async () => {
    localStorage.setItem('doorCode', 'door-code');
    callOrders.mockResolvedValue({
        ok: true,
        ticket: { token: 'line-1', kind: 'ticket', saleName: 'Test Dance', status: 'paid', person: 'Sam Lee', item: 'Ticket', option: '', usedAt: '', items: [] },
    });
    sees('https://ece.skule.ca/ticket#line-1');
    render(<MemoryRouter initialEntries={['/ticket#door']}><Ticket /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: 'Scan tickets' }));
    expect(await screen.findByRole('button', { name: 'Name matches: let them in' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Scan next ticket' }));
    expect(await screen.findByLabelText('Camera')).toBeInTheDocument();
});
