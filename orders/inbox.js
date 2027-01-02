// Reads Interac mail, and does the daily note and backup. Decisions are made in notices.js.

const CLUB_EMAIL = 'ece@skule.ca';
const OVERLAP_MS = 3600 * 1000;
const COPIES_KEPT = 14;
// Google stops a run at 6 minutes, so a flood of mail is read over several runs.
const MAILS_PER_RUN = 200;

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
  // READ_UP_TO moves only once every mail has been read.
  return { mails: ids.reverse().slice(0, MAILS_PER_RUN).map(toMail), readTo: ids.length > MAILS_PER_RUN ? 0 : now.getTime() };
}

// Only after everything was saved, so a crash means the next run reads the same mail again.
function inboxDone(inbox) {
  inbox.mails.forEach((mail) => CacheService.getScriptCache().put(`m:${mail.id}`, '1', 21600));
  if (inbox.readTo) properties().setProperty('READ_UP_TO', String(inbox.readTo));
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
  for (const all = folder.getFiles(); all.hasNext();) {
    const copy = all.next();
    // Anything else that people keep in the folder is left alone.
    if (copy.getName().startsWith(`${file.getName()} 20`)) copies.push(copy);
  }
  copies.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(COPIES_KEPT).forEach((c) => c.setTrashed(true));
}

// The note is sent even when all is well: no note means the script has stopped.
function daily() {
  const now = new Date();
  const db = readTabs(MINUTE_TABS);
  const notes = [];
  try {
    backup(now);
  } catch (error) {
    console.error(error.stack || error);
    notes.push(`The backup of the Sheet failed: ${error.message}`);
  }
  // Ones due in the last hour may simply be on their way.
  const unsent = emailsOwed(db, new Date(now.getTime() - 3600 * 1000)).filter((email) => now - new Date(email.order.Created) > 3600 * 1000);
  if (unsent.length) notes.push(`Emails not sent yet: ${unsent.length}. The first is for order ${unsent[0].order.Code}. Check its address, and that emails are switched on.`);
  const note = dailyNote(db, now, Number(properties().getProperty('READ_UP_TO')));
  MailApp.sendEmail({ to: CLUB_EMAIL, subject: 'Tickets, merch and lockers: daily check', body: notes.concat(note).join('\n\n'), name: 'ECE Club' });
}

// Run once from the editor: one timer each, and start reading Interac mail from now.
function startJobs() {
  const timers = (name) => ScriptApp.getProjectTriggers().filter((t) => t.getHandlerFunction() === name);
  timers('everyMinute').slice(1).forEach((t) => ScriptApp.deleteTrigger(t));
  if (!timers('everyMinute').length) ScriptApp.newTrigger('everyMinute').timeBased().everyMinutes(1).create();
  if (!timers('daily').length) ScriptApp.newTrigger('daily').timeBased().everyDays(1).atHour(7).create();
  if (!properties().getProperty('READ_UP_TO')) properties().setProperty('READ_UP_TO', String(Date.now()));
}
