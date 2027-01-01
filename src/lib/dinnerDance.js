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

// What is left until the day begins in Toronto, or null once it has.
export function timeLeft(value, now) {
  const date = parseDay(value);
  const seconds = date ? Math.floor((torontoTime(date, 0, 0) - now) / 1000) : 0;
  if (seconds <= 0) return null;
  return {
    days: Math.floor(seconds / 86400), hours: Math.floor(seconds / 3600) % 24, min: Math.floor(seconds / 60) % 60, sec: seconds % 60,
  };
}

export function className(value) {
  const year = parseDay(value)?.getUTCFullYear();
  return year ? `${Math.floor((year % 100) / 10)}T${year % 10}` : '';
}
