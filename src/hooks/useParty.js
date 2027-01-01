import { useYearContent } from './useSiteContent';
import { partyStatus, partyYear, yearOf } from '../lib/party';
import { isShown, settings as toSettings } from '../lib/drive';

// `status` is the sheet's own status, or `loading` or `failed` until there is one.
// Once the year changes, last year's date, place, prices and ticket link are no longer used.
export default function useParty({ tab }, now) {
  const details = useYearContent(tab);
  const prices = useYearContent(`${tab} Tickets`);
  if (details.status !== 'ready') return { status: details.status, settings: {}, tickets: [] };
  const settings = toSettings(details.rows);
  const year = Math.max(yearOf(settings.date) ?? 0, partyYear(now));
  if (settings.date && yearOf(settings.date) < year) return { status: 'tba', settings: {}, tickets: [], year };
  return { status: partyStatus(settings, now), settings, tickets: prices.rows.filter(isShown), year };
}
