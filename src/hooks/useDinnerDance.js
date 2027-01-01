import { useYearContent } from './useSiteContent';
import { dinnerDanceStatus } from '../lib/dinnerDance';
import { isShown, settings as toSettings } from '../lib/drive';

// `status` is the sheet's own status, or `loading` or `failed` until there is one.
export default function useDinnerDance(now) {
  const details = useYearContent('Dinner Dance');
  const prices = useYearContent('Dinner Dance Tickets');
  const settings = toSettings(details.rows);
  const status = details.status === 'ready' ? dinnerDanceStatus(settings, now) : details.status;
  return { status, settings, tickets: prices.rows.filter(isShown) };
}
