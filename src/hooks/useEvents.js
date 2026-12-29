import useContent, { useCurrentYear } from './useContent';
import { splitEvents } from '../lib/events';
import { savedEvents } from '../data/savedEvents';
import { ALL_YEARS_SHEET_ID } from '../config';

export default function useEvents(now) {
  const { year, sheetId, years, status } = useCurrentYear(ALL_YEARS_SHEET_ID);
  const current = useContent(sheetId, 'Events');
  const olderYears = years.filter((older) => older.Year < year);
  const lastYear = useContent(olderYears[0]?.['Sheet ID'], 'Events');
  if (!ALL_YEARS_SHEET_ID) {
    return { status: 'ready', ...splitEvents(savedEvents, now), olderYears: [] };
  }
  return {
    status: status === 'ready' ? current.status : status,
    // The sheets change over in May, when last year's can still list events to come.
    upcoming: splitEvents([...current.rows, ...lastYear.rows], now).upcoming,
    past: splitEvents(current.rows, now).past,
    olderYears,
  };
}
