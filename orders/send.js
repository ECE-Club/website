// Sends what emails.js says is owed, and notes each one in the Sheet.

const SITE = 'https://ece.skule.ca';
// Google stops a run at 6 minutes.
const SEND_MS = 4 * 60 * 1000;
// New-order emails stop when this few are left for the day, to keep room for tickets and receipts.
const KEPT_BACK = 500;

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
  const cache = CacheService.getScriptCache();
  // Google can overlap runs.
  if (!emailsOwed(db, now).length || cache.get('sending')) return;
  cache.put('sending', '1', 360);
  try {
    const stop = Date.now() + SEND_MS;
    // Read again: an overlapping run may have sent some since `db` was read.
    for (const email of emailsOwed(readTabs(MINUTE_TABS), now)) {
      const left = MailApp.getRemainingDailyQuota();
      if (Date.now() > stop || left < 1) break;
      if (email.kind === 'placed' && left <= KEPT_BACK) continue;
      try {
        const { to, subject, body, html, ics } = emailText(email, properties().getProperty('SITE_URL') || SITE, CLUB_EMAIL);
        const attachments = ics ? [Utilities.newBlob(ics, 'text/calendar', 'event.ics')] : [];
        MailApp.sendEmail({ to, subject, body, htmlBody: html, name: 'ECE Club', attachments });
      } catch (error) {
        // One bad address or row must not stop the rest.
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
