import { read, readJson, remove, write } from './storage';

afterEach(() => { jest.restoreAllMocks(); localStorage.clear(); });

test('something unreadable counts as nothing saved', () => {
  localStorage.setItem('key', '{broken');
  expect(readJson('localStorage', 'key')).toBe(null);
});

test('with storage blocked, what was written is still there until the page closes', () => {
  const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
  jest.spyOn(window, 'localStorage', 'get').mockImplementation(blocked);
  expect(read('localStorage', 'key')).toBe(null);
  write('localStorage', 'key', '{"a":1}');
  expect(readJson('localStorage', 'key')).toEqual({ a: 1 });
  remove('localStorage', 'key');
  expect(read('localStorage', 'key')).toBe(null);
});
