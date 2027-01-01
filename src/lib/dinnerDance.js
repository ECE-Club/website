import { parseWhen } from './events';
import { parseDay, torontoDay, torontoTime } from './toronto';

const STATUSES = ['tba', 'announced', 'on-sale', 'sold-out', 'closed'];

export function dinnerDanceStatus(settings, now) {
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

// What is left until the dance starts, or null once it has. Without a time, it starts when the day does in Toronto.
export function timeLeft(value, now) {
  const date = parseDay(value);
  const start = parseWhen(value)?.at ?? (date && torontoTime(date, 0, 0));
  const seconds = start ? Math.floor((start - now) / 1000) : 0;
  if (seconds <= 0) return null;
  return {
    days: Math.floor(seconds / 86400), hours: Math.floor(seconds / 3600) % 24, min: Math.floor(seconds / 60) % 60, sec: seconds % 60,
  };
}

export const limitText = ({ capacity }) => (capacity ? `Limited to ${capacity} tickets` : 'Limited tickets');

export function className(value) {
  const year = parseDay(value)?.getUTCFullYear();
  return year ? `${Math.floor((year % 100) / 10)}T${year % 10}` : '';
}
