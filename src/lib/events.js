import { isShown } from './drive';
import { parseDay, torontoDay, torontoTime } from './toronto';

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// "2027-01-20" or "2027-01-20 18:00", on a Toronto clock.
export function parseWhen(value = '') {
  const match = /^(\d{4}-\d{2}-\d{2})(?: +(\d{1,2}):(\d{2}))?$/.exec(value.trim());
  const date = match && parseDay(match[1]);
  if (!date) return null;
  const [, day, hours, minutes] = match;
  if (hours === undefined) return { at: torontoTime(date, 0, 0), day, timed: false };
  if (Number(hours) > 23 || Number(minutes) > 59) return null;
  return { at: torontoTime(date, Number(hours), Number(minutes)), day, timed: true };
}

function endsBeforeStart(start, end) {
  return end.day < start.day || (start.timed && end.timed && end.at <= start.at);
}

const hasType = (row, type) => row.Type?.toLowerCase() === type;

const cardFields = (row) => ({
  title: row.Title,
  location: row.Location,
  description: row.Description,
  link: row.Link,
  linkLabel: row['Link Label'],
  image: row.Image,
  photos: row.Photos,
});

export function findAnnouncements(rows) {
  return rows.filter((row) => row.Title && isShown(row) && hasType(row, 'announcement')).map(cardFields);
}

export function parseEvent(row) {
  const start = parseWhen(row.Start);
  if (!row.Title || !isShown(row) || !start) return null;
  const end = parseWhen(row.End);
  const goodEnd = end && !endsBeforeStart(start, end) ? end : null;
  return {
    ...cardFields(row),
    type: row.Type,
    start: start.at,
    startDay: start.day,
    allDay: !start.timed,
    end: goodEnd?.at ?? null,
    endDay: goodEnd?.day ?? start.day,
    endTimed: Boolean(goodEnd?.timed),
  };
}

function isPast(event, now) {
  return event.endTimed ? now > event.end : torontoDay(now) > event.endDay;
}

export function splitEvents(rows, now) {
  const events = rows
    .filter((row) => !hasType(row, 'academic date') && !hasType(row, 'announcement'))
    .map(parseEvent)
    .filter(Boolean)
    .sort((a, b) => a.start - b.start);
  return {
    upcoming: events.filter((event) => !isPast(event, now)),
    past: events.filter((event) => isPast(event, now)).reverse(),
  };
}

const compactDay = (day) => day.replace(/-/g, '');
const compactTime = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '');

function calendarDates({ start, startDay, allDay, end, endDay, endTimed }) {
  if (allDay || (!endTimed && endDay > startDay)) {
    // Google treats the last day as exclusive.
    const after = new Date(parseDay(endDay).getTime() + DAY).toISOString().slice(0, 10);
    return `${compactDay(startDay)}/${compactDay(after)}`;
  }
  return `${compactTime(start)}/${compactTime(endTimed ? end : new Date(start.getTime() + HOUR))}`;
}

export function calendarLink(event) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: calendarDates(event),
    location: event.location ?? '',
    details: event.description ?? '',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

export function formatWhen({ start, allDay }) {
  const zone = { timeZone: 'America/Toronto' };
  const day = start.toLocaleDateString('en-US', {
    ...zone, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
  if (allDay) return day;
  const time = start.toLocaleTimeString('en-US', { ...zone, hour: 'numeric', minute: '2-digit' });
  // Newer browsers put a narrow no-break space before AM and PM.
  return `${day}, ${time.replace('\u202f', ' ')}`;
}
