const { location } = window;

function load({ id = 'G-TEST', host = 'ece.skule.ca' } = {}) {
  jest.resetModules();
  jest.doMock('../config', () => ({ GA_ID: id }));
  delete window.dataLayer;
  document.head.innerHTML = '';
  delete window.location;
  window.location = { hostname: host, href: `https://${host}/order#secret`, hash: '#secret' };
  return require('./track');
}
const sent = () => (window.dataLayer || []).map((entry) => [...entry]);
const events = () => sent().filter(([kind]) => kind === 'event').map(([, name]) => name);
const page = (pathname, search = '') => ({ pathname, search });

afterEach(() => { window.location = location; });

test('loads Google once and counts each page', () => {
  const { trackPage, track } = load();
  trackPage(page('/', '?utm_source=instagram'));
  trackPage(page('/events'));
  track('order_failed', { reason: 'busy' });
  expect(document.querySelectorAll('script')).toHaveLength(1);
  // Google counts the first page by itself, when `config` is called
  expect(sent().filter(([kind]) => kind === 'config')).toHaveLength(1);
  expect(events()).toEqual(['page_view', 'order_failed']);
  expect(sent()).toContainEqual(['set', { page_location: 'https://ece.skule.ca/?utm_source=instagram' }]);
});

test.each(['/order', '/ticket'])('%s opened from an email does not load Google', (path) => {
  const { trackPage, track } = load();
  trackPage(page(path));
  track('page_crashed');
  expect(document.querySelector('script')).toBeNull();
  expect(sent()).toEqual([]);
});

test('an order opened after checkout is not counted, and its code is not sent', () => {
  const { trackPage } = load();
  trackPage(page('/buy/dance'));
  trackPage(page('/order', '?private'));
  expect(events()).toEqual([]);
  expect(sent().pop()).toEqual(['set', { page_location: 'https://ece.skule.ca/order' }]);
  expect(JSON.stringify(sent())).not.toMatch(/secret|private/);
});

test.each([{ id: '' }, { host: 'localhost' }])('does nothing with %o', (setup) => {
  const { trackPage, track } = load(setup);
  trackPage(page('/'));
  track('order_placed');
  expect(sent()).toEqual([]);
  expect(document.querySelector('script')).toBeNull();
});
