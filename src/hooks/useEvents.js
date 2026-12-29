import useContent, { useCurrentYear } from './useContent';
import { useYearContent } from './useSiteContent';
import { findAnnouncements, splitEvents } from '../lib/events';
import { ALL_YEARS_SHEET_ID } from '../config';

export default function useEvents(now) {
  const { year, years } = useCurrentYear(ALL_YEARS_SHEET_ID);
  const current = useYearContent('Events');
  const olderYears = years.filter((older) => older.Year < year);
  const lastYear = useContent(olderYears[0]?.['Sheet ID'], 'Events');
  return {
    status: current.status,
    announcements: findAnnouncements(current.rows),
    // The sheets change over in May, when last year's can still list events to come.
    upcoming: splitEvents([...current.rows, ...lastYear.rows], now).upcoming,
    past: splitEvents(current.rows, now).past,
    olderYears,
  };
}
