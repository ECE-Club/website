// Runs the whole script against a pretend Google, to check what is saved and how much is read.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CODE = ['engine.js', 'setup.js', 'sheet.js', 'main.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const TOKEN = '11111111-1111-4111-8111-111111111111';
const ORDER = {
  action: 'order', token: TOKEN, slug: 'dance', buyerType: 'student', name: 'John Doe', email: 'john@example.com', captcha: 'x',
  lines: [{ item: 'Ticket', option: '', person: 'John Doe', email: 'john@example.com', answers: {} }],
};

// `onRead(tab)` runs after each whole-tab read, to act as a person typing at that moment.
function google({ onRead = () => {} } = {}) {
  const log = [];
  const tabs = {};
  const properties = { SHEET_ID: 'x', DOOR_CODE: 'door', CAPTCHA_SECRET: 'x' };
  const cached = {};
  const plain = (v) => (typeof v === 'string' ? v.replace(/^'/, '') : v);
  const sheet = (name) => ({
    getMaxRows: () => 1000,
    getDataRange: () => ({ getValues: () => {
      log.push(`read ${name}`);
      const values = tabs[name].map((row) => row.slice());
      onRead(name, tabs);
      return values;
    } }),
    getRange: (row, column, rows, columns) => ({
      getValues: () => Array.from({ length: rows }, (_, r) => Array.from({ length: columns }, (__, c) => (tabs[name][row - 1 + r] || [])[column - 1 + c] ?? '')),
      setValues: (values) => {
        log.push(`write ${name}`);
        values.forEach((cells, r) => {
          const at = row - 1 + r;
          while (tabs[name].length <= at) tabs[name].push(tabs[name][0].map(() => ''));
          cells.forEach((cell, c) => { tabs[name][at][column - 1 + c] = plain(cell); });
        });
      },
    }),
  });
  const services = {
    SpreadsheetApp: { openById: () => { log.push('open'); return { getSheetByName: sheet }; }, flush: () => {} },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => properties[k] ?? null, setProperty: (k, v) => { properties[k] = v; },
      deleteProperty: (k) => { delete properties[k]; }, getProperties: () => ({ ...properties }),
    }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => cached[k] ?? null, put: (k, v) => { cached[k] = v; }, remove: (k) => { delete cached[k]; },
      getAll: (keys) => Object.fromEntries(keys.filter((k) => k in cached).map((k) => [k, cached[k]])),
      putAll: (all) => Object.assign(cached, all),
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => { log.push('lock'); return true; }, releaseLock: () => {} }) },
    UrlFetchApp: { fetch: () => ({ getContentText: () => '{"success":true}' }) },
    Utilities: { getUuid: () => crypto.randomUUID() },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }) },
  };
  // Each run starts with fresh globals, as on Google.
  const run = (name, ...args) => {
    log.length = 0;
    return new Function(...Object.keys(services), `${CODE}\nreturn { doPost, everyMinute, HEADINGS };`)(...Object.values(services))[name](...args);
  };
  const { HEADINGS } = new Function(`${CODE}\nreturn { HEADINGS };`)();
  Object.entries(HEADINGS).forEach(([tab, headings]) => { tabs[tab] = [headings.split(', ')]; });
  const add = (tab, row) => tabs[tab].push(tabs[tab][0].map((h) => row[h] ?? ''));
  const rows = (tab) => tabs[tab].slice(1).map((r) => Object.fromEntries(tabs[tab][0].map((h, i) => [h, r[i]])));
  add('Sales', { Slug: 'dance', Name: 'Dance', Type: 'Dance', Kind: 'ticket', Status: 'open' });
  add('Items', { Sale: 'dance', Name: 'Ticket', Price: 130 });
  return { log, cached, add, rows, post: (body) => run('doPost', { postData: { contents: JSON.stringify(body) } }), minute: () => run('everyMinute') };
}
const count = (log, start) => log.filter((l) => l.startsWith(start)).length;

test('an order opens the book once and reads each tab once', () => {
  const g = google();
  const answer = g.post(ORDER);
  assert.equal(answer.ok, true);
  assert.equal(count(g.log, 'open'), 1);
  assert.deepEqual(g.log.filter((l) => l.startsWith('read')).sort(), ['read Discounts', 'read Items', 'read Lines', 'read Orders', 'read Sales']);
  assert.deepEqual(g.log.filter((l) => l.startsWith('write')), ['write Lines', 'write Orders']);
  assert.equal(g.rows('Orders')[0].Code, answer.order.code);
  assert.equal(g.rows('Lines')[0].Order, answer.order.code);
});

test('a retry after a lost reply never doubles the order, even once the saved answer is gone', () => {
  const g = google();
  const first = g.post(ORDER);
  assert.deepEqual(g.post(ORDER), first);
  Object.keys(g.cached).forEach((k) => delete g.cached[k]);
  assert.deepEqual(g.post(ORDER), first);
  assert.equal(g.rows('Orders').length, 1);
  assert.equal(g.rows('Lines').length, 1);
});

test('a row typed by a person while an order is placed is not overwritten', () => {
  let typed = false;
  const g = google({ onRead: (tab) => {
    if (tab !== 'Lines' || typed) return;
    typed = true;
    g.add('Lines', { Order: 'M-001', Person: 'By Hand' });
    g.add('Orders', { Code: 'M-001', Name: 'By Hand' });
  } });
  const { order } = g.post(ORDER);
  assert.deepEqual(g.rows('Lines').map((l) => l.Order), ['M-001', order.code]);
  assert.deepEqual(g.rows('Orders').map((o) => o.Code), ['M-001', order.code]);
});

test('a check-in finds its row again when the tab moved after it was read', () => {
  let moved = true;
  const g = google({ onRead: (tab, tabs) => {
    if (tab !== 'Lines' || moved) return;
    moved = true;
    tabs.Lines.splice(1, 0, tabs.Lines[0].map(() => ''));
  } });
  g.add('Orders', { Code: 'M-001', Sale: 'dance', Kind: 'ticket', Status: 'paid' });
  g.add('Lines', { Token: TOKEN, Order: 'M-001', Person: 'Jo' });
  moved = false;
  const scan = { action: 'checkin', token: TOKEN, door: 'door', scan: '22222222-2222-4222-8222-222222222222' };
  assert.equal(g.post(scan).ok, true);
  assert.equal(g.rows('Lines').find((l) => l.Token === TOKEN).Admitted, true);
  assert.equal(g.post({ ...scan, scan: '33333333-3333-4333-8333-333333333333' }).reason, 'used');
});

test('the every-minute run takes no lock when there is nothing to do', () => {
  const g = google();
  g.post(ORDER);
  g.minute();
  assert.equal(count(g.log, 'lock'), 0);
  assert.equal(count(g.log, 'write'), 0);
});

test('the every-minute run fills blanks and matches a payment under the lock', () => {
  const g = google();
  const { order } = g.post(ORDER);
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'dance', Status: 'waiting' });
  g.add('Payments', { Ready: true, Reference: 'R1', Amount: order.total, Message: `${order.code} John Doe` });
  g.minute();
  assert.equal(count(g.log, 'lock'), 1);
  assert.ok(g.rows('Orders')[1].Token);
  assert.equal(g.rows('Orders')[0].Status, 'paid');
  assert.equal(g.rows('Payments')[0].Result, 'matched');
  g.minute();
  assert.equal(count(g.log, 'lock'), 0);
});
