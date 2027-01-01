import { parseWhen } from './events';
import { parseDay, torontoDay, torontoTime } from './toronto';

const STATUSES = ['tba', 'announced', 'on-sale', 'sold-out', 'closed'];

// The year of the next party. The parties are in winter, so from May on the site is about next year's.
export function partyYear(now) {
  const [year, month] = torontoDay(now).split('-').map(Number);
  return month >= 5 ? year + 1 : year;
}

export function partyStatus(settings, now) {
  const date = parseDay(settings.date);
  if (date && torontoDay(now) > date.toISOString().slice(0, 10)) return 'over';
  const status = settings.status?.trim().toLowerCase();
  return STATUSES.includes(status) ? status : 'tba';
}

export function formatDate(value) {
  const date = parseDay(value);
  if (!date) return '';
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });
}

// What is left until the party starts, or null once it has. Without a time, it starts when the day does in Toronto.
export function timeLeft(value, now) {
  const date = parseDay(value);
  const start = parseWhen(value)?.at ?? (date && torontoTime(date, 0, 0));
  const seconds = start ? Math.floor((start - now) / 1000) : 0;
  if (seconds <= 0) return null;
  return {
    days: Math.floor(seconds / 86400), hours: Math.floor(seconds / 3600) % 24, min: Math.floor(seconds / 60) % 60, sec: seconds % 60,
  };
}

export const yearOf = (value) => parseDay(value)?.getUTCFullYear();

// 2T7 for 2027
export function className(year) {
  return year ? `${Math.floor((year % 100) / 10)}T${year % 10}` : '';
}
