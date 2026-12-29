import useContent, { useCurrentYear } from './useContent';
import saved from '../data/saved';
import { settings } from '../lib/drive';
import { ALL_YEARS_SHEET_ID } from '../config';

// A tab of the All Years sheet.
export function useClubContent(tab) {
  const content = useContent(ALL_YEARS_SHEET_ID, tab);
  return ALL_YEARS_SHEET_ID ? content : { rows: saved[tab], status: 'ready' };
}

// A tab of the current year's sheet.
export function useYearContent(tab) {
  const { sheetId, status } = useCurrentYear(ALL_YEARS_SHEET_ID);
  const content = useContent(sheetId, tab);
  if (!ALL_YEARS_SHEET_ID) return { rows: saved[tab], status: 'ready' };
  return status === 'ready' ? content : { rows: content.rows, status };
}

export function useLinks() {
  const { rows } = useClubContent('Links');
  // The saved links stay underneath, so contact details never vanish if Drive fails.
  return { ...settings(saved.Links), ...settings(rows.filter((row) => row.Value)) };
}
