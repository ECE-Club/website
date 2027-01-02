const WALL_CLOCK = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Toronto', hourCycle: 'h23',
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
});

// The date as UTC midnight, so that formatting it in UTC never shifts the day.
export function parseDay(value = '') {
  const day = /^\d{4}-\d{2}-\d{2}(?!\d)/.exec(value.trim())?.[0];
  const date = new Date(`${day}T00:00:00Z`);
  return day && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(day) ? date : null;
}

// What a Toronto clock shows at an instant, as if that reading were UTC.
function wallClock(instant) {
  const part = Object.fromEntries(WALL_CLOCK.formatToParts(instant).map((p) => [p.type, p.value]));
  return Date.parse(`${part.year}-${part.month}-${part.day}T${part.hour}:${part.minute}:00Z`);
}

// "2027-02-12 20:00" on a Toronto clock, the way dates are written in the tables. At midnight, only the day.
export function torontoText(instant) {
  const at = new Date(instant);
  return Number.isNaN(at.getTime()) ? '' : new Date(wallClock(at)).toISOString().slice(0, 16).replace('T', ' ').replace(' 00:00', '');
}

// startHour is when a new day begins on the Toronto clock.
export function torontoDay(now, startHour = 0) {
  return new Date(wallClock(now) - startHour * 3600000).toISOString().slice(0, 10);
}

export function torontoTime(day, hours, minutes) {
  const wall = day.getTime() + (hours * 60 + minutes) * 60000;
  const offsetAt = (instant) => wallClock(instant) - instant;
  // The second pass corrects times near a clock change, where the first offset is the wrong one.
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}
