// The web app and the every-minute run. Decisions are made in engine.js.

const CACHE_SECONDS = 600;
const WAIT_MS = 100 * 1000;

const setting = (name) => PropertiesService.getScriptProperties().getProperty(name);
// Math.random can be guessed. The start of a new UUID cannot.
const random = () => parseInt(Utilities.getUuid().slice(0, 8), 16) / 4294967296;
const failure = (reason, message) => ({ ok: false, reason, message });

function doPost(e) {
  let answer;
  try {
    answer = handle(String(e.postData.contents));
  } catch (error) {
    console.error(error.stack || error);
    answer = failure('error', 'Something went wrong. Please try again.');
  }
  return ContentService.createTextOutput(JSON.stringify(answer)).setMimeType(ContentService.MimeType.JSON);
}

function handle(text) {
  const read = readRequest(text);
  if (!read.ok) return read;
  const request = read.request;
  if (request.action === 'sale') return sale(request.slug);
  if (request.action === 'list') return list();
  if (request.action === 'view') return view(request.token);
  if (request.action === 'card') return startCard(request.token);
  if (request.action === 'ticket') return ticketView(readTabs(PAGE_TABS), request.token);
  if (request.action === 'order') return order(request);
  if (request.action === 'song') return song(request);
  return doorRefusal(request.door, setting('DOOR_CODE')) || checkin(request);
}

// No card price is shown before Stripe is set up.
function sale(slug) {
  const cache = CacheService.getScriptCache();
  const before = cache.get(`sale:${slug}`);
  if (before) return JSON.parse(before);
  const now = Date.now();
  const answer = saleView(readTabs(SALE_TABS), slug, new Date(now));
  if (!answer.ok) return answer;
  if (!setting('STRIPE_KEY')) answer.sale.card = false;
  // Kept 30 seconds, and never past the moment the sale opens. The order itself always reads the Sheet.
  const wait = Date.parse(answer.sale.opens) - now;
  const keep = wait > 0 ? Math.min(30, Math.floor(wait / 1000)) : 30;
  if (keep > 0) cache.put(`sale:${slug}`, JSON.stringify(answer), keep);
  return answer;
}

// Asked for by most visits to the site, so one reading of the Sheet serves a minute of them.
function list() {
  const cache = CacheService.getScriptCache();
  const before = cache.get('list');
  if (before) return JSON.parse(before);
  const answer = listView(readTabs(SALE_TABS), new Date());
  if (!setting('STRIPE_KEY')) answer.sales.forEach((s) => { s.card = false; });
  try {
    cache.put('list', JSON.stringify(answer), 60);
  } catch (error) {
    // Too long to keep: it is read each time instead.
    console.error(error);
  }
  return answer;
}

// A success already saved, so a retry gets the same answer. A refusal is forgotten, to be tried again.
function saved(id) {
  const cache = CacheService.getScriptCache();
  const before = JSON.parse(cache.get(`r:${id}`));
  if (before && before.ok) return before;
  cache.remove(`r:${id}`);
  return null;
}

// The phone makes one scan id per check-in: a lost reply is not "already used", a second scan is.
function checkin(request) {
  const id = `scan-${request.scan}`;
  return saved(id) || queue(id, { action: 'checkin', token: request.token, sale: request.sale });
}

function order(request) {
  const before = saved(request.token);
  if (before) return before;
  if (!isHuman(request.token, request.captcha)) return failure('captcha', 'Please complete the security check again.');
  delete request.captcha;
  const answer = queue(request.token, request);
  // One captcha answer is for one decision. Kept only for a retry of an order that may not have been saved.
  if (!answer.ok && !['busy', 'error'].includes(answer.reason)) CacheService.getScriptCache().remove(`c:${request.token}`);
  return answer;
}

// A song request for the party's playlist. It takes no turn in the queue, so orders never wait for songs.
function song(request) {
  const before = saved(request.token);
  if (before) return before;
  if (!isHuman(request.token, request.captcha)) return failure('captcha', 'Please complete the security check again.');
  addSong({ Requested: new Date(), Song: request.song, Artist: request.artist });
  const answer = { ok: true };
  CacheService.getScriptCache().put(`r:${request.token}`, JSON.stringify(answer), CACHE_SECONDS);
  return answer;
}

// A captcha answer works once, so a passed one is remembered for this order's retries.
function isHuman(token, captcha) {
  const cache = CacheService.getScriptCache();
  const secret = setting('CAPTCHA_SECRET');
  if (!secret || !captcha) return false;
  if (cache.get(`c:${token}`) === captcha) return true;
  const response = UrlFetchApp.fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'post', payload: { secret, response: captcha }, muteHttpExceptions: true,
  });
  const result = JSON.parse(response.getContentText());
  const passed = result.success === true;
  if (passed) cache.put(`c:${token}`, captcha, CACHE_SECONDS);
  else console.error('Captcha refused:', String(result['error-codes']));
  return passed;
}

// Leaves the request in a list. Whoever has the lock saves every waiting request in one write.
function queue(id, request) {
  const cache = CacheService.getScriptCache();
  const properties = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  const started = Date.now();
  let failures = 0;
  properties.setProperty(`q:${id}`, JSON.stringify({ at: started, request }));
  try {
    while (Date.now() - started < WAIT_MS) {
      const answer = cache.get(`r:${id}`);
      if (answer) return JSON.parse(answer);
      if (!lock.tryLock(500)) continue;
      try {
        if (!cache.get(`r:${id}`)) saveWaiting();
      } catch (error) {
        // The Sheet changed under us or Google failed: read it again, but not forever.
        if (++failures === 3) throw error;
        console.error(error.stack || error);
      } finally {
        lock.releaseLock();
      }
    }
    return failure('busy', 'We are very busy. Please try again.');
  } finally {
    properties.deleteProperty(`q:${id}`);
  }
}

function waitingEntries() {
  return Object.entries(PropertiesService.getScriptProperties().getProperties()).filter(([name]) => name.startsWith('q:'))
    .map(([name, value]) => Object.assign({ id: name.slice(2) }, JSON.parse(value)));
}

// Call only while holding the lock.
function saveWaiting() {
  const cache = CacheService.getScriptCache();
  const entries = waitingEntries();
  const answered = Object.keys(cache.getAll(entries.map((e) => `r:${e.id}`))).map((name) => name.slice(2));
  const db = readTabs(CHANGE_TABS);
  const { answers, changes } = runBatch(db, entries, answered, new Date(), random);
  // If the write fails part way, the retry finds its own check-in saved. That is not "used".
  entries.filter((e) => e.request.action === 'checkin' && answers[e.id]).forEach(({ id, request }) => {
    const key = `s:${request.token}`;
    if (answers[id].ok) cache.put(key, id, CACHE_SECONDS);
    else if (answers[id].reason === 'used' && cache.get(key) === id) answers[id] = ticketView(db, request.token);
  });
  write(changes);
  cache.putAll(Object.fromEntries(Object.keys(answers).map((id) => [`r:${id}`, JSON.stringify(answers[id])])), CACHE_SECONDS);
}

// The mark moves at the end of every good run. If it stands still, payments are not being matched.
function tellIfStuck(now, readTo) {
  const cache = CacheService.getScriptCache();
  if (!readTo || now.getTime() - readTo < 30 * 60 * 1000 || cache.get('told')) return;
  cache.put('told', '1', 21600);
  try {
    MailApp.sendEmail({
      to: CLUB_EMAIL, subject: 'Payments are not being read', name: 'ECE Club',
      body: 'The order script has not read the payment emails for 30 minutes. Open Executions at script.google.com to see why. Orders still come in, but e-transfers are not matched.',
    });
  } catch (error) {
    console.error(error.stack || error);
  }
}

// The tabs and dropdowns this code expects.
const tabPlan = () => JSON.stringify([HEADINGS, DROPDOWNS]);

// Runs setup by itself after an update that changes the tabs. Tried once: a setup that keeps failing
// would use up the day's running time, and payments would stop.
function setupIfChanged() {
  const properties = PropertiesService.getScriptProperties();
  if (properties.getProperty('TABS') === tabPlan()) return;
  properties.setProperty('TABS', tabPlan());
  try {
    setup();
  } catch (error) {
    console.error(error.stack || error);
    MailApp.sendEmail({
      to: CLUB_EMAIL, subject: 'The order Sheet needs a new tab or column', name: 'ECE Club',
      body: `The order script was updated but could not change the Sheet: ${error.message}\n\nFix that, then open the script at script.google.com, choose setup and press Run.`,
    });
  }
}

function everyMinute() {
  const now = new Date();
  const properties = PropertiesService.getScriptProperties();
  tellIfStuck(now, Number(properties.getProperty('READ_UP_TO')));
  waitingEntries().filter((e) => isStale(e.at, now)).forEach((e) => properties.deleteProperty(`q:${e.id}`));
  // Gmail is read and Stripe asked before the lock is taken.
  // Without Gmail the rest still runs, and readTo 0 voids nothing and leaves READ_UP_TO.
  let inbox = { mails: [], readTo: 0 };
  try {
    inbox = readInbox(now);
  } catch (error) {
    console.error(error.stack || error);
  }
  // Looks without the lock first, so buyers do not wait for a run with nothing to do.
  let db = readTabs(MINUTE_TABS);
  const sessions = askStripe(db);
  if (fillBlanks(db, now, random).length || pendingPayments(db).length || noticeRows(db, inbox.mails).length
    || toVoid(db, now, inbox.readTo).length || cardChanges(db, sessions, now).length || refundsDue(db).length) {
    const lock = LockService.getScriptLock();
    // Long enough to get a turn in a rush of orders.
    if (!lock.tryLock(20000)) return;
    try {
      db = readTabs(MINUTE_TABS);
      const save = (changes) => { apply(db, changes); write(changes); };
      save(fillBlanks(db, now, random));
      save(noticeRows(db, inbox.mails));
      save(cardChanges(db, sessions, now));
      pendingPayments(db).forEach((payment) => save(matchPayment(db, payment, now).changes));
      save(toVoid(db, now, inbox.readTo));
      save(refundsDue(db));
    } finally {
      lock.releaseLock();
    }
    db = readTabs(MINUTE_TABS);
  }
  inboxDone(inbox);
  expireSessions(db, sessions);
  sendEmails(db, now);
  setupIfChanged();
}
