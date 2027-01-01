import { callOrders } from './orders';
import callWithRetry from './retry';

jest.mock('../config', () => ({ __esModule: true, ORDERS_URL: 'https://example.com/exec' }));

afterEach(() => jest.useRealTimers());

const answering = (json) => ({ json: () => Promise.resolve(json) });
// Google sends an HTML page when it turns a request away
const errorPage = { json: () => Promise.reject(new SyntaxError('Unexpected token <')) };

test('posts the action as plain text and returns the answer', async () => {
    window.fetch = jest.fn().mockResolvedValue(answering({ ok: true }));
    expect(await callOrders('view', { token: 't' })).toEqual({ ok: true });
    expect(window.fetch).toHaveBeenCalledWith('https://example.com/exec', {
        method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: '{"token":"t","action":"view"}',
    });
});

test.each([
    ['a network failure', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['an HTML error page', () => Promise.resolve(errorPage)],
])('answers busy after %s', async (_, send) => {
    window.fetch = jest.fn(send);
    expect(await callOrders('view', {})).toMatchObject({ ok: false, reason: 'busy', message: expect.any(String) });
});

test('tries a busy request again up to 6 times, 1 to 4 seconds apart', async () => {
    jest.useFakeTimers();
    window.fetch = jest.fn().mockResolvedValue(errorPage);
    let answer;
    callWithRetry('order', { token: 'same' }).then((result) => { answer = result; });
    const wait = async (ms) => {
        jest.advanceTimersByTime(ms);
        for (let i = 0; i < 10; i += 1) await Promise.resolve(); // eslint-disable-line no-await-in-loop
    };
    await wait(0);
    await wait(999);
    expect(window.fetch).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 6; i += 1) await wait(4000); // eslint-disable-line no-await-in-loop
    expect(window.fetch).toHaveBeenCalledTimes(7);
    expect(answer.reason).toBe('busy');
    expect(new Set(window.fetch.mock.calls.map(([, options]) => options.body)).size).toBe(1);
});

test('does not retry a refusal', async () => {
    window.fetch = jest.fn().mockResolvedValue(answering({ ok: false, reason: 'sold_out' }));
    expect((await callWithRetry('order', {})).reason).toBe('sold_out');
    expect(window.fetch).toHaveBeenCalledTimes(1);
});
