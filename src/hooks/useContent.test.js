import { act, renderHook, waitFor } from '@testing-library/react';
import useContent, { useCurrentYear } from './useContent';
import { tabUrl } from '../lib/drive';

const CSV = 'Name,Value\na,1\n';
const ROWS = [{ Name: 'a', Value: '1' }];
const OLD_ROWS = [{ Name: 'old', Value: '0' }];

const respond = (body, ok = true) => Promise.resolve({ ok, text: () => Promise.resolve(body) });
const copyKey = (sheetId, tab) => `content:${tabUrl(sheetId, tab)}`;
const saveCopy = (sheetId, tab, rows) => localStorage.setItem(copyKey(sheetId, tab), JSON.stringify(rows));

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

const watchTab = (sheetId, tab = 'Links') =>
  renderHook((props) => useContent(props.sheetId, props.tab), { initialProps: { sheetId, tab } });

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn(() => respond(CSV));
});

test('loads a tab and keeps a copy', async () => {
  const { result } = watchTab('load');
  expect(result.current).toEqual({ rows: [], status: 'loading' });
  await waitFor(() => expect(result.current).toEqual({ rows: ROWS, status: 'ready' }));
  expect(global.fetch).toHaveBeenCalledWith(tabUrl('load', 'Links'));
  expect(JSON.parse(localStorage.getItem(copyKey('load', 'Links')))).toEqual(ROWS);
});

test('shows the last good copy at once, then refreshes', async () => {
  saveCopy('cached', 'Links', OLD_ROWS);
  const { result } = watchTab('cached');
  expect(result.current).toEqual({ rows: OLD_ROWS, status: 'ready' });
  await waitFor(() => expect(result.current.rows).toEqual(ROWS));
});

describe.each([
  ['a network error', () => Promise.reject(new Error('offline'))],
  ['a non-200 answer', () => respond(CSV, false)],
  ['headings that do not match', () => respond('Other,Headings\n1,2\n')],
])('on %s', (_, answer) => {
  beforeEach(() => global.fetch.mockImplementation(answer));

  test('fails without a copy and stores nothing', async () => {
    const { result } = watchTab('bad');
    await waitFor(() => expect(result.current).toEqual({ rows: [], status: 'failed' }));
    expect(localStorage.getItem(copyKey('bad', 'Links'))).toBeNull();
  });

  test('keeps the copy', async () => {
    saveCopy('bad', 'Links', OLD_ROWS);
    const { result } = watchTab('bad');
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    await act(() => new Promise((done) => setTimeout(done)));
    expect(result.current).toEqual({ rows: OLD_ROWS, status: 'ready' });
    expect(JSON.parse(localStorage.getItem(copyKey('bad', 'Links')))).toEqual(OLD_ROWS);
  });
});

test.each([
  ['', 'Links'],
  ['some-id', 'No Such Tab'],
  ['some-id', 'toString'],
])('fails without a request for sheet "%s", tab "%s"', (sheetId, tab) => {
  const { result } = watchTab(sheetId, tab);
  expect(result.current).toEqual({ rows: [], status: 'failed' });
  expect(global.fetch).not.toHaveBeenCalled();
});

test.each(['not json', '{"a":1}', 'null'])('ignores a bad copy: %s', async (bad) => {
  localStorage.setItem(copyKey('corrupt', 'Links'), bad);
  const { result } = watchTab('corrupt');
  expect(result.current).toEqual({ rows: [], status: 'loading' });
  await waitFor(() => expect(result.current.rows).toEqual(ROWS));
});

test('works when localStorage throws', async () => {
  const get = jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
  const set = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('full'); });
  const { result } = watchTab('throws');
  await waitFor(() => expect(result.current).toEqual({ rows: ROWS, status: 'ready' }));
  get.mockRestore();
  set.mockRestore();
});

test('never shows the old rows and ignores a late answer', async () => {
  const slow = deferred();
  const next = deferred();
  global.fetch.mockReturnValueOnce(slow.promise).mockReturnValueOnce(next.promise);
  const { result, rerender } = watchTab('first');

  rerender({ sheetId: 'second', tab: 'Links' });
  next.resolve({ ok: true, text: () => Promise.resolve('Name,Value\nnew,2\n') });
  await waitFor(() => expect(result.current.rows).toEqual([{ Name: 'new', Value: '2' }]));

  slow.resolve({ ok: true, text: () => Promise.resolve(CSV) });
  await act(() => new Promise((done) => setTimeout(done)));
  expect(result.current.rows).toEqual([{ Name: 'new', Value: '2' }]);

  global.fetch.mockReturnValue(deferred().promise);
  rerender({ sheetId: 'third', tab: 'Links' });
  expect(result.current).toEqual({ rows: [], status: 'loading' });
});

test('two users of one tab make one request', async () => {
  const { result: first } = watchTab('shared');
  const { result: second } = watchTab('shared');
  await waitFor(() => expect(first.current.status).toBe('ready'));
  await waitFor(() => expect(second.current.status).toBe('ready'));
  expect(global.fetch).toHaveBeenCalledTimes(1);
});

describe('useCurrentYear', () => {
  test('picks the first current row and lists years newest first', async () => {
    global.fetch.mockImplementation(() => respond(
      'Year,Sheet ID,Current\n2T4-2T5,id-a,\n2T6-2T7,id-c,Yes\n2T5-2T6,id-b,yes\n'
    ));
    const { result } = renderHook(() => useCurrentYear('all-years'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(global.fetch).toHaveBeenCalledWith(tabUrl('all-years', 'Years'));
    expect(result.current.year).toBe('2T6-2T7');
    expect(result.current.sheetId).toBe('id-c');
    expect(result.current.years.map((row) => row.Year)).toEqual(['2T6-2T7', '2T5-2T6', '2T4-2T5']);
  });

  test('is empty when there is no All Years sheet', () => {
    const { result } = renderHook(() => useCurrentYear(''));
    expect(result.current).toEqual({ year: '', sheetId: '', years: [], status: 'failed' });
  });
});
