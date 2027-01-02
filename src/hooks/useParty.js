import { useYearContent } from './useSiteContent';
import useSales from './useSales';
import { price, shownPrice } from '../components/checkout/Choose';
import { partySettings, partyStatus, partyYear, yearOf } from '../lib/party';
import { isShown, settings as toSettings } from '../lib/drive';

// `status` is the sheet's own status, or `loading` or `failed` until there is one.
// Once the year changes, last year's date, place, prices and ticket link are no longer used.
// The party's sale in the order Sheet, such as dinner-dance-2027, wins over the saved words once it is announced.
export default function useParty({ tab, sale: slug }, now) {
  const details = useYearContent(tab);
  const prices = useYearContent(`${tab} Tickets`);
  const { sales } = useSales();
  if (details.status !== 'ready') return { status: details.status, settings: {}, tickets: [] };
  const saved = toSettings(details.rows);
  const year = Math.max(yearOf(saved.date) ?? 0, partyYear(now));
  const stale = saved.date && yearOf(saved.date) < year;
  const sale = sales.find((one) => one.slug === `${slug}-${year}`);
  const settings = { ...(stale ? {} : saved), ...(sale && partySettings(sale)) };
  const savedTickets = stale ? [] : prices.rows.filter(isShown);
  const tickets = sale?.items.length
    ? sale.items.map((item) => ({
      Name: [item.name, item.option].filter(Boolean).join(', '), Price: price(shownPrice(sale, item)),
      Includes: item.details || savedTickets.find(({ Name }) => Name.toLowerCase() === item.name.toLowerCase())?.Includes,
    }))
    : savedTickets;
  return { status: partyStatus(settings, now), settings, tickets, year, sale };
}
