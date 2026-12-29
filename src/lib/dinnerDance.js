import { parseDay, torontoDay } from './toronto';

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

export function className(value) {
  const year = parseDay(value)?.getUTCFullYear();
  return year ? `${Math.floor((year % 100) / 10)}T${year % 10}` : '';
}
