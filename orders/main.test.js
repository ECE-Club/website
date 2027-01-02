// Runs the whole script against a pretend Google, to check what is saved and how much is read.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const CODE = ['engine.js', 'notices.js', 'layout.js', 'calendar.js', 'emails.js', 'stripe.js', 'cards.js', 'setup.js', 'sheet.js', 'main.js', 'inbox.js', 'send.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const TOKEN = '11111111-1111-4111-8111-111111111111';
const ORDER = {
  action: 'order', token: TOKEN, slug: 'dance', buyerType: 'student', name: 'John Doe', email: 'john@example.com', captcha: 'x',
  lines: [{ item: 'Ticket', option: '', person: 'John Doe', email: 'john@example.com', answers: {} }],
};

// `onRead(tab)` runs after each whole-tab read, to act as a person typing at that moment.
function google({ onRead = () => {}, props = {}, inbox = [], quota = 1500, card = '', turnstile = { success: true }, onWrite = () => {}, onLock = () => {}, folder = null, setup = '' } = {}) {
  const stripe = {};
  const asked = {};
  const log = [];
  const tabs = {};
  const properties = { SHEET_ID: 'x', DOOR_CODE: 'door', CAPTCHA_SECRET: 'x', ...props };
  const sent = [];
  const cached = {};
  const kept = {};
  const raw = [];
  const plain = (v) => (typeof v === 'string' ? v.replace(/^'/, '') : v);
  const sheet = (name) => ({
    getMaxRows: () => 1000,
    getLastColumn: () => tabs[name][0].length,
    appendRow: (cells) => { log.push(`add ${name}`); raw.push(cells); tabs[name].push(cells.map(plain)); },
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
        onWrite(name);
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
      get: (k) => cached[k] ?? null, put: (k, v, seconds) => { cached[k] = v; kept[k] = seconds; }, remove: (k) => { delete cached[k]; },
      getAll: (keys) => Object.fromEntries(keys.filter((k) => k in cached).map((k) => [k, cached[k]])),
      putAll: (all) => Object.assign(cached, all),
    }) },
    LockService: { getScriptLock: () => ({ tryLock: (ms) => { log.push(`lock ${ms}`); return true; }, waitLock: onLock, releaseLock: () => {} }) },
    MailApp: { getRemainingDailyQuota: () => quota - sent.length, sendEmail: (m) => { sent.push(m); } },
    Gmail: { Users: { Messages: {
      list: () => ({ messages: inbox.map((m) => ({ id: m.id })) }),
      get: (me, id) => {
        const m = inbox.find((x) => x.id === id);
        const headers = [['From', m.from], ['Subject', m.subject], ['Authentication-Results', m.auth]].map(([name, value]) => ({ name, value }));
        return { internalDate: String(Date.now()), payload: { headers, parts: [{ mimeType: 'text/plain', body: { data: Buffer.from(m.text) } }] } };
      },
    } } },
    UrlFetchApp: { fetch: (url, options) => {
      if (url.includes('turnstile')) { asked.options = options; asked.captchas = (asked.captchas || 0) + 1; }
      let body = turnstile;
      const path = url.split('api.stripe.com/v1/checkout/sessions')[1];
      if (path === '') {
        stripe.cs_1 = { status: 'open', payment_status: 'unpaid', url: 'https://checkout.stripe.com/c/1' };
        body = { id: 'cs_1', ...stripe.cs_1 };
      } else if (path) body = stripe[path.split('/')[1]];
      return { getContentText: () => JSON.stringify(body), getResponseCode: () => 200 };
    } },
    DriveApp: { getFileById: () => {
      if (!folder) throw new Error('Drive is down');
      return {
        getName: () => 'Orders', makeCopy: (name) => { folder.push({ name, trashed: false }); },
        getParents: () => ({ next: () => ({ getFoldersByName: () => ({ hasNext: () => true, next: () => ({ getFiles: () => {
          const left = folder.map((f) => ({ getName: () => f.name, getDateCreated: () => Date.parse(f.name.slice(7, 17)) || 0, setTrashed: () => { f.trashed = true; } }));
          return { hasNext: () => left.length > 0, next: () => left.shift() };
        } }) }) }) }),
      };
    } },
    Utilities: { formatDate: (date) => date.toISOString().slice(0, 16).replace('T', ' '), getUuid: () => crypto.randomUUID(), newBlob: (bytes, type, name) => ({ name, getDataAsString: () => Buffer.from(bytes).toString() }) },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ setMimeType: () => JSON.parse(text) }) },
  };
  // Each run starts with fresh globals, as on Google.
  const run = (name, ...args) => {
    log.length = 0;
    return new Function(...Object.keys(services), `${CODE}\n${setup}\nreturn { doPost, everyMinute, daily, HEADINGS };`)(...Object.values(services))[name](...args);
  };
  const { HEADINGS, TABS } = new Function(`${CODE}\nreturn { HEADINGS, TABS: tabPlan() };`)();
  properties.TABS = properties.TABS ?? TABS;
  Object.entries(HEADINGS).forEach(([tab, headings]) => { tabs[tab] = [headings.split(', ')]; });
  const add = (tab, row) => tabs[tab].push(tabs[tab][0].map((h) => row[h] ?? ''));
  const rows = (tab) => tabs[tab].slice(1).map((r) => Object.fromEntries(tabs[tab][0].map((h, i) => [h, r[i]])));
  add('Sales', { Slug: 'dance', Name: 'Dance', Type: 'Dance', Kind: 'ticket', Status: 'open', Card: card });
  add('Items', { Sale: 'dance', Name: 'Ticket', Price: 130 });
  return { tabs, raw, asked, stripe, log, cached, kept, add, rows, sent, properties, post: (body) => run('doPost', { postData: { contents: JSON.stringify(body) } }), minute: () => run('everyMinute'), daily: () => run('daily') };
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

const SONG = { action: 'song', token: TOKEN, song: '1999', artist: 'Prince', captcha: 'x' };

test('a song is added once however often it is sent, without a lock or reading any order', () => {
  const g = google();
  assert.deepEqual(g.post(SONG), { ok: true });
  assert.deepEqual(g.log, ['open', 'add Songs']);
  assert.deepEqual(g.post(SONG), { ok: true });
  const songs = g.rows('Songs');
  assert.equal(songs.length, 1);
  assert.ok(songs[0].Requested instanceof Date || !isNaN(Date.parse(songs[0].Requested)));
  assert.deepEqual([songs[0].Song, songs[0].Artist, songs[0].Playlist], ['1999', 'Prince', '']);
});

test('a song cannot run as a formula', () => {
  const g = google();
  g.post({ ...SONG, song: '=1+1' });
  assert.equal(g.raw[0][1], "'=1+1");
});

test('a song without a passed security check is not saved', () => {
  const g = google({ turnstile: { success: false } });
  assert.equal(g.post(SONG).reason, 'captcha');
  assert.equal(google().post({ ...SONG, captcha: '' }).reason, 'captcha');
  assert.equal(g.rows('Songs').length, 0);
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

test('an update that changes the tabs runs setup once', () => {
  const g = google({ props: { TABS: 'old' }, setup: 'setup = () => MailApp.sendEmail({ subject: "ran" });' });
  g.minute();
  g.minute();
  assert.deepEqual(g.sent.map((m) => m.subject), ['ran']);
});

test('a setup that fails is reported and not tried every minute', () => {
  const g = google({ props: { TABS: 'old' }, setup: 'setup = () => { throw new Error("no column Item"); };' });
  g.minute();
  g.minute();
  assert.equal(g.sent.length, 1);
  assert.match(g.sent[0].body, /no column Item/);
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

const notice = (code, amount, reference) => ({
  id: `gm-${reference}`, from: 'John Doe <notify@payments.interac.ca>',
  auth: 'mx.google.com; dkim=pass header.i=@payments.interac.ca; dmarc=pass header.from=payments.interac.ca',
  subject: `Interac e-Transfer: You've received $${amount}.00 from John Doe and it has been automatically deposited.`,
  text: `Transfer Details\nMessage: ${code} John Doe\nDate: Jan 1, 2027\nReference Number: ${reference}\nSent From: John Doe\nAmount: $${amount}.00 (CAD)\n`,
});

test('Interac mail becomes payments, part payments add up, and nothing is added twice', () => {
  const inbox = [];
  const g = google({ inbox, props: { READ_UP_TO: '1' } });
  const { order } = g.post(ORDER);
  inbox.push(notice(order.code, 100, 'REF1'));
  g.minute();
  assert.equal(g.rows('Payments')[0].Result, 'partial');
  assert.equal(g.post({ action: 'view', token: TOKEN }).order.paid, 100);
  inbox.unshift(notice(order.code, order.total - 100, 'REF2'));
  g.minute();
  g.minute();
  assert.equal(g.rows('Orders')[0].Status, 'paid');
  assert.deepEqual(g.rows('Payments').map((p) => p.Reference), ['REF1', 'REF2']);
});

test('nothing is read until it is switched on', () => {
  const g = google({ inbox: [notice('4K7D2R', 5, 'REF9')] });
  g.post(ORDER);
  g.minute();
  assert.equal(g.rows('Payments').length, 0);
});

test('an overdue order is voided once the inbox has been read', () => {
  const g = google({ props: { READ_UP_TO: '1' } });
  g.post(ORDER);
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'dance', Status: 'waiting', Deadline: new Date(Date.now() - 3 * 3600 * 1000), Token: TOKEN.replace(/1/g, '3') });
  g.minute();
  assert.deepEqual(g.rows('Orders').map((o) => o.Status), ['waiting', 'void']);
});

test('each email goes once, and new-order emails keep back a reserve', () => {
  const inbox = [];
  const g = google({ inbox, props: { READ_UP_TO: String(Date.now()), EMAILS: 'on' } });
  const { order } = g.post(ORDER);
  g.minute();
  assert.deepEqual(g.sent.map((m) => m.to), ['john@example.com']);
  inbox.push(notice(order.code, order.total, 'REF1'));
  g.minute();
  assert.match(g.sent[1].subject, /Your ticket/);
  assert.match(g.sent[2].subject, /^Paid/);
  g.minute();
  assert.equal(g.sent.length, 3);
  const low = google({ props: { EMAILS: 'on' }, quota: 500 });
  low.post(ORDER);
  low.minute();
  assert.equal(low.sent.length, 0);
});

test('nothing is sent until emails are switched on', () => {
  const g = google();
  g.post(ORDER);
  g.minute();
  assert.equal(g.sent.length, 0);
});

test('a card payment goes through Stripe to paid, and nothing is offered without a key', () => {
  const off = google({ card: 'yes' });
  off.post(ORDER);
  assert.equal(off.post({ action: 'sale', slug: 'dance' }).sale.card, false);
  assert.equal(off.post({ action: 'view', token: TOKEN }).order.card, false);
  assert.equal(off.post({ action: 'card', token: TOKEN }).ok, false);

  const g = google({ card: 'yes', props: { STRIPE_KEY: 'test-value' } });
  assert.equal(g.post({ action: 'sale', slug: 'dance' }).sale.card, true);
  const { order } = g.post(ORDER);
  assert.equal(g.post({ action: 'view', token: TOKEN }).order.card, true);
  assert.equal(g.post({ action: 'card', token: TOKEN }).url, 'https://checkout.stripe.com/c/1');
  assert.equal(g.rows('Orders')[0]['Card Session'], 'cs_1');
  g.stripe.cs_1 = { status: 'complete', payment_status: 'paid', payment_intent: 'pi_1', currency: 'cad', amount_total: order.cardTotal * 100 };
  g.minute();
  assert.equal(g.rows('Orders')[0].Status, 'paid');
  assert.equal(g.rows('Orders')[0]['Card Session'], 'done:cs_1');
  assert.equal(g.rows('Payments')[0].Result, 'approved');
  assert.equal(g.post({ action: 'view', token: TOKEN }).order.total, order.cardTotal);
});

// Cards are on once Stripe is set up. The fake Stripe never looks at the value.
const withCards = () => ({ card: 'yes', props: { STRIPE_KEY: crypto.randomUUID() } });

test('an upper-case link still opens the order and its card payment', () => {
  const g = google(withCards());
  const link = crypto.randomUUID();
  g.post({ ...ORDER, token: link });
  assert.equal(g.post({ action: 'view', token: link.toUpperCase() }).order.card, true);
  assert.equal(g.post({ action: 'card', token: link.toUpperCase() }).ok, true);
});

test('a slower second tap does not overwrite a session already handed out', (t) => {
  t.mock.method(console, 'error', () => {});
  let armed = false;
  const g = google({ ...withCards(), onRead: (tab, tabs) => {
    if (tab !== 'Payments' || !armed) return;
    armed = false;
    tabs.Orders[1][tabs.Orders[0].indexOf('Card Session')] = 'cs_other';
  } });
  g.post(ORDER);
  armed = true;
  assert.equal(g.post({ action: 'card', token: TOKEN }).ok, false);
  assert.equal(g.rows('Orders')[0]['Card Session'], 'cs_other');
});

test('when Gmail fails, typed payments and emails still work and the inbox mark stays', (t) => {
  t.mock.method(console, 'error', () => {});
  const inbox = { map: () => { throw new Error('Gmail is down'); } };
  const g = google({ inbox, props: { READ_UP_TO: '1', EMAILS: 'on' } });
  const { order } = g.post(ORDER);
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'dance', Status: 'waiting', Deadline: new Date(Date.now() - 3 * 3600 * 1000) });
  g.add('Payments', { Ready: true, Reference: 'R1', Amount: order.total, Message: `${order.code} John Doe` });
  g.minute();
  assert.deepEqual(g.rows('Orders').map((o) => o.Status), ['paid', 'waiting']);
  assert.ok(g.sent.length);
  assert.equal(g.properties.READ_UP_TO, '1');
});

test('the every-minute run waits 20 seconds for the lock', () => {
  const g = google();
  g.post(ORDER);
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'dance', Status: 'waiting' });
  g.minute();
  assert.ok(g.log.includes('lock 20000'));
});

test('an email an overlapping run has just sent is not sent again', () => {
  let armed = false;
  const g = google({ props: { EMAILS: 'on' }, onRead: (tab, tabs) => {
    if (tab !== 'Payments' || !armed) return;
    armed = false;
    tabs.Orders[1][tabs.Orders[0].indexOf('Emails Sent')] = 'placed';
  } });
  g.post(ORDER);
  armed = true;
  g.minute();
  assert.equal(g.sent.length, 0);
});

test('one row that cannot be written up does not stop the other emails', (t) => {
  t.mock.method(console, 'error', () => {});
  const g = google({ props: { EMAILS: 'on' } });
  g.add('Sales', { Slug: 'bad', Name: 'Bad', Venue: { toString: () => { throw new Error('broken cell'); } } });
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'bad', Status: 'void', Email: 'bad@example.com' });
  g.post(ORDER);
  g.minute();
  assert.deepEqual(g.sent.map((m) => m.to), ['john@example.com']);
});

test('a refused captcha logs Cloudflare\'s reasons and nothing else', (t) => {
  const logged = t.mock.method(console, 'error', () => {});
  const g = google({ turnstile: { success: false, 'error-codes': ['invalid-input-response'] } });
  assert.equal(g.post(ORDER).reason, 'captcha');
  assert.deepEqual(logged.mock.calls.map((c) => c.arguments), [['Captcha refused:', 'invalid-input-response']]);
  assert.equal(g.asked.options.muteHttpExceptions, true);
});

const SCAN = { action: 'checkin', token: TOKEN, door: 'door', scan: '22222222-2222-4222-8222-222222222222' };
const withTicket = (g) => {
  g.add('Orders', { Code: 'M-001', Sale: 'dance', Kind: 'ticket', Status: 'paid' });
  g.add('Lines', { Token: TOKEN, Order: 'M-001', Person: 'Jo' });
};

test('the door\'s sale is checked before anyone is let in', () => {
  const g = google();
  withTicket(g);
  assert.equal(g.post({ ...SCAN, sale: 'other' }).reason, 'other_sale');
  assert.notEqual(g.rows('Lines')[0].Admitted, true);
  assert.equal(g.post({ ...SCAN, sale: 'dance' }).ticket.saleSlug, 'dance');
});

test('a check-in saved just before the write failed is not "used" for the same scan', (t) => {
  t.mock.method(console, 'error', () => {});
  let fail = true;
  const g = google({ onWrite: () => {
    if (!fail) return;
    fail = false;
    throw new Error('Google failed');
  } });
  withTicket(g);
  const answer = g.post(SCAN);
  assert.equal(answer.ok, true);
  assert.equal(answer.ticket.person, 'Jo');
  assert.equal(g.post({ ...SCAN, scan: '33333333-3333-4333-8333-333333333333' }).reason, 'used');
});

test('a line is added where it belongs even when a lookup formula heading is broken', () => {
  const g = google();
  const column = g.tabs.Lines[0].indexOf('Sale');
  g.tabs.Lines[0][column] = '#REF!';
  g.add('Lines', { '#REF!': 'typed here' });
  const { order } = g.post(ORDER);
  assert.equal(g.rows('Lines')[0].Order, order.code);
  assert.equal(g.rows('Lines')[0]['#REF!'], 'typed here');
});

test('a part payment of an order cancelled by hand is flagged for refund', () => {
  const g = google();
  g.add('Orders', { Code: 'M-001', Name: 'By Hand', Sale: 'dance', Status: 'void' });
  g.add('Payments', { Reference: 'R1', Result: 'partial', 'Order Code': 'M-001', Amount: 10 });
  g.minute();
  assert.equal(g.rows('Payments')[0].Result, 'flagged: void, refund due');
});

test('one captcha answer is good for one decision, and for retries of an order that was not decided', (t) => {
  t.mock.method(console, 'error', () => {});
  const g = google();
  const guess = { ...ORDER, discountCode: 'GUESS' };
  assert.equal(g.post(guess).reason, 'discount');
  assert.equal(g.post(guess).reason, 'discount');
  assert.equal(g.asked.captchas, 2);

  let fails = 3;
  const down = google({ onRead: () => { if (fails-- > 0) throw new Error('Google failed'); } });
  assert.equal(down.post(ORDER).reason, 'error');
  assert.equal(down.post(ORDER).ok, true);
  assert.equal(down.asked.captchas, 1);
});

test('the sale page is kept for 15 seconds, and never past the moment it opens', () => {
  const g = google();
  const first = g.post({ action: 'sale', slug: 'dance' });
  assert.equal(g.kept['sale:dance'], 15);
  assert.deepEqual(g.post({ action: 'sale', slug: 'dance' }), first);
  assert.equal(count(g.log, 'read'), 0);

  const soon = google();
  soon.tabs.Sales[1][soon.tabs.Sales[0].indexOf('Opens')] = new Date(Date.now() + 5000);
  assert.equal(soon.post({ action: 'sale', slug: 'dance' }).sale.state, 'early');
  assert.ok(soon.kept['sale:dance'] <= 5);

  const draft = google();
  assert.equal(draft.post({ action: 'sale', slug: 'nothing' }).reason, 'not_found');
  assert.deepEqual(Object.keys(draft.cached), []);
});

test('an email that was sent but not noted is noted later, not sent again', (t) => {
  t.mock.method(console, 'error', () => {});
  let broken = true;
  const g = google({ props: { EMAILS: 'on' }, onLock: () => { if (broken) throw new Error('Lock timeout'); } });
  g.post(ORDER);
  g.minute();
  g.minute();
  assert.equal(g.sent.length, 1);
  broken = false;
  g.minute();
  assert.equal(g.sent.length, 1);
  assert.equal(g.rows('Orders')[0]['Emails Sent'], 'placed');
  g.tabs.Orders[1][g.tabs.Orders[0].indexOf('Emails Sent')] = '';
  g.minute();
  assert.equal(g.sent.length, 2);
});

test('cancelled orders cannot use up the emails kept for tickets', () => {
  const g = google({ props: { EMAILS: 'on' }, quota: 400 });
  g.add('Orders', { Code: 'M-001', Name: 'A B', Sale: 'dance', Status: 'void', Email: 'void@example.com' });
  g.add('Orders', { Code: 'M-002', Name: 'C D', Sale: 'dance', Kind: 'ticket', Status: 'paid', Email: 'paid@example.com' });
  g.minute();
  assert.deepEqual(g.sent.map((m) => m.to), ['paid@example.com']);
});

test('a flood of mail is read over several runs, and the mark moves only at the end', () => {
  const mark = String(Date.now() - 1000);
  const inbox = Array.from({ length: 450 }, (_, i) => notice('NOCODE', 5, `REF${i}`));
  const g = google({ inbox, props: { READ_UP_TO: mark } });
  const after = [200, 400, 450].map((rows) => {
    g.minute();
    assert.equal(g.rows('Payments').length, rows);
    return g.properties.READ_UP_TO === mark;
  });
  assert.deepEqual(after, [true, true, false]);
});

test('the club is told once when payments stop being read', () => {
  const g = google({ props: { READ_UP_TO: String(Date.now() - 3600 * 1000) }, inbox: { map: () => { throw new Error('Gmail is down'); } } });
  const error = console.error;
  console.error = () => {};
  try { g.minute(); g.minute(); } finally { console.error = error; }
  assert.deepEqual(g.sent.map((m) => m.subject), ['Payments are not being read']);
});

test('the morning email says when the backup failed or emails are stuck', (t) => {
  t.mock.method(console, 'error', () => {});
  const g = google();
  g.add('Orders', { Code: 'M-001', Name: 'A B', Sale: 'dance', Status: 'paid', Email: 'a@example.com', Created: new Date(Date.now() - 2 * 3600 * 1000) });
  g.daily();
  assert.match(g.sent[0].body, /backup of the Sheet failed: Drive is down/);
  assert.match(g.sent[0].body, /Emails not sent yet: 1\. The first is for order M-001/);
});

test('a backup keeps the newest 14 copies and leaves other files alone', () => {
  const folder = [{ name: 'Before the audit', trashed: false }];
  for (let day = 10; day < 24; day += 1) folder.push({ name: `Orders 2026-12-${day} 07:00`, trashed: false });
  const g = google({ folder });
  g.daily();
  assert.deepEqual(folder.filter((f) => f.trashed).map((f) => f.name), ['Orders 2026-12-10 07:00']);
  assert.doesNotMatch(g.sent[0].body, /backup of the Sheet failed/);
});
