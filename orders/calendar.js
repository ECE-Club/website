// The event as a calendar entry: a Google Calendar link, and an .ics file for Apple and Outlook. No Google calls.

const HOUR_MS = 3600 * 1000;
// A cell such as TBD counts as empty.
const dateOf = (value) => (value && !isNaN(new Date(value).getTime()) ? value : '');
// 20270213T010000Z
const stamp = (time) => new Date(time).toISOString().replace(/[-:]|\.\d{3}/g, '');

// Null until the sale says when it starts. Without an end, four hours.
function eventEntry({ sale, saleName, title, lines, link, uid }) {
  const starts = sale && dateOf(sale['Event Starts']);
  if (!starts) return null;
  const from = new Date(starts).getTime();
  const to = dateOf(sale['Event Ends']) ? new Date(sale['Event Ends']).getTime() : from + 4 * HOUR_MS;
  return {
    uid, from, to, name: saleName, where: String(sale.Venue || ''), link,
    details: [title, ...lines, link].join('\n'),
  };
}

const googleLink = (entry) => `https://calendar.google.com/calendar/render?${[
  ['action', 'TEMPLATE'], ['text', entry.name], ['dates', `${stamp(entry.from)}/${stamp(entry.to)}`],
  ['details', entry.details], ['location', entry.where],
].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('&')}`;

// Text inside an .ics file, with its special characters escaped.
const icsText = (value) => String(value).replace(/\r/g, '').replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
// Long lines are continued on the next one after a space.
const fold = (line) => line.match(/.{1,60}/gu).join('\r\n ');

// The same uid again replaces the entry, so a resent ticket does not add a second one.
const icsFile = (entry, now) => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ECE Club//Orders//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
  `UID:${entry.uid}@ece.skule.ca`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(entry.from)}`, `DTEND:${stamp(entry.to)}`,
  `SUMMARY:${icsText(entry.name)}`, `LOCATION:${icsText(entry.where)}`, `DESCRIPTION:${icsText(entry.details)}`, `URL:${entry.link}`,
  'END:VEVENT', 'END:VCALENDAR', '',
].map((line) => (line ? fold(line) : line)).join('\r\n');

if (typeof module !== 'undefined') module.exports = { dateOf, eventEntry, googleLink, icsFile };
