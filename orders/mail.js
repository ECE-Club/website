// Gmail, outgoing email, the daily note and backup. Decisions are made in notices.js and emails.js.

const CLUB_EMAIL = 'ece@skule.ca';
const SITE = 'https://ece.skule.ca';
const OVERLAP_MS = 3600 * 1000;
const SEND_MS = 5 * 60 * 1000;
// New-order emails stop when this few are left for the day, to keep room for tickets and receipts.
const KEPT_BACK = 500;
const COPIES_KEPT = 14;

const properties = () => PropertiesService.getScriptProperties();

// The plain text of a message, wherever it sits among the parts.
function plainText(part) {
  const data = part.body && part.body.data;
  if (part.mimeType === 'text/plain' && data) {
    return Utilities.newBlob(typeof data === 'string' ? Utilities.base64DecodeWebSafe(data) : data).getDataAsString();
  }
  return (part.parts || []).map(plainText).find(Boolean) || '';
}

function toMail(id) {
  const message = Gmail.Users.Messages.get('me', id, { format: 'full' });
  const all = (name) => message.payload.headers.filter((h) => h.name.toLowerCase() === name).map((h) => h.value);
  return {
    id, date: Number(message.internalDate), from: all('from')[0] || '', subject: all('subject')[0] || '',
    auth: all('authentication-results'), text: plainText(message.payload),
  };
}

// Interac mail not yet dealt with. Nothing is read until startJobs() has set READ_UP_TO.
function readInbox(now) {
  const from = Number(properties().getProperty('READ_UP_TO'));
  if (!from) return { mails: [], readTo: 0 };
  const cache = CacheService.getScriptCache();
  const q = `from:payments.interac.ca after:${Math.floor((from - OVERLAP_MS) / 1000)}`;
  const ids = [];
  let pageToken;
  do {
    const page = Gmail.Users.Messages.list('me', { q, pageToken, includeSpamTrash: true });
    (page.messages || []).forEach((m) => { if (!cache.get(`m:${m.id}`)) ids.push(m.id); });
    pageToken = page.nextPageToken;
  } while (pageToken);
  // Oldest first, so part payments add up in the order they were sent.
  return { mails: ids.reverse().map(toMail), readTo: now.getTime() };
}

// Only after everything was saved, so a crash means the next run reads the same mail again.
function inboxDone(inbox) {
  if (!inbox.readTo) return;
  inbox.mails.forEach((mail) => CacheService.getScriptCache().put(`m:${mail.id}`, '1', 21600));
  properties().setProperty('READ_UP_TO', String(inbox.readTo));
}

// Records one email as sent, under the lock.
function noteSent(email, now) {
  const lock = LockService.getScriptLock();
  lock.waitLock(60000);
  try {
    if (email.line) {
      write([{ tab: 'Lines', where: { Token: email.line.Token }, set: { 'Emailed At': now } }]);
    } else {
      const marks = String(email.order['Emails Sent'] || '').split(' ').concat(email.marks).filter(Boolean).join(' ');
      email.order['Emails Sent'] = marks;
      write([{ tab: 'Orders', where: { Code: email.order.Code }, set: { 'Emails Sent': marks } }]);
    }
  } finally {
    lock.releaseLock();
  }
}

// Sends what is owed, outside the lock. `db` is the tabs as just read.
function sendEmails(db, now) {
  if (properties().getProperty('EMAILS') !== 'on') return;
  const owed = emailsOwed(db, now);
  const cache = CacheService.getScriptCache();
  // Google can overlap runs.
  if (!owed.length || cache.get('sending')) return;
  cache.put('sending', '1', 360);
  try {
    const stop = Date.now() + SEND_MS;
    for (const email of owed) {
      const left = MailApp.getRemainingDailyQuota();
      if (Date.now() > stop || left < 1) break;
      if (email.kind === 'placed' && left <= KEPT_BACK) continue;
      const { to, subject, body, html } = emailText(email, properties().getProperty('SITE_URL') || SITE, CLUB_EMAIL);
      try {
        MailApp.sendEmail({ to, subject, body, htmlBody: html, name: 'ECE Club' });
      } catch (error) {
        // One bad address must not stop the rest.
        console.error(error.stack || error);
        continue;
      }
      noteSent(email, now);
    }
  } finally {
    cache.remove('sending');
  }
}

// Marks everything already due as sent, so past buyers are not emailed.
function markOldOrders() {
  const now = new Date();
  emailsOwed(readTabs(MINUTE_TABS), now).forEach((email) => noteSent(email, now));
}

function startEmails() {
  markOldOrders();
  properties().setProperty('EMAILS', 'on');
}

function stopEmails() {
  properties().deleteProperty('EMAILS');
}

// Keeps the newest copies of the Sheet in a folder beside it.
function backup(now) {
  const file = DriveApp.getFileById(properties().getProperty('SHEET_ID'));
  const parent = file.getParents().next();
  const name = `${file.getName()} backups`;
  const found = parent.getFoldersByName(name);
  const folder = found.hasNext() ? found.next() : parent.createFolder(name);
  file.makeCopy(`${file.getName()} ${Utilities.formatDate(now, 'America/Toronto', 'yyyy-MM-dd HH:mm')}`, folder);
  const copies = [];
  for (const all = folder.getFiles(); all.hasNext();) copies.push(all.next());
  copies.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(COPIES_KEPT).forEach((c) => c.setTrashed(true));
}

// The note is sent even when all is well: no note means the script has stopped.
function daily() {
  const now = new Date();
  MailApp.sendEmail({ to: CLUB_EMAIL, subject: 'Orders: daily check', body: dailyNote(readTabs(MINUTE_TABS), now), name: 'ECE Club' });
  backup(now);
}

// Run once from the editor: one timer each, and start reading Interac mail from now.
function startJobs() {
  const timers = (name) => ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === name);
  timers('everyMinute').slice(1).forEach((t) => ScriptApp.deleteTrigger(t));
  if (!timers('everyMinute').length) ScriptApp.newTrigger('everyMinute').timeBased().everyMinutes(1).create();
  if (!timers('daily').length) ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(7).create();
  if (!properties().getProperty('READ_UP_TO')) properties().setProperty('READ_UP_TO', String(Date.now()));
}
