import { webcrypto } from 'crypto';
import uuid from './uuid';

test('an older phone without randomUUID makes an id of the same form', () => {
  Object.defineProperty(window, 'crypto', { configurable: true, value: { getRandomValues: (bytes) => webcrypto.getRandomValues(bytes) } });
  const ids = Array.from({ length: 50 }, uuid);
  ids.forEach((id) => expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/));
  expect(new Set(ids).size).toBe(50);
});
