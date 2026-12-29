import { isShown, safeLink, settings } from './drive';
import { formatDate } from './dinnerDance';
import { findAnnouncements, formatWhen, splitEvents } from './events';

const slug = (title) => title.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const file = (...lines) => `${lines.filter(Boolean).join('\n')}\n`;
const list = (rows, toLines) => `${rows.map((row) => toLines(row).filter(Boolean).join('\n')).join('\n\n')}\n`;

const eventFile = (event) => file(
  event.title, event.start && `When: ${formatWhen(event)}`, event.location && `Where: ${event.location}`,
  event.description && `\n${event.description}`, safeLink(event.link) && `\n${event.linkLabel || 'More info'}: ${event.link}`,
);

// The site's content as text files, for the terminal. Each key is a path in the home folder.
export function siteFiles({ links, events, resources, dance, merch, articles }, now) {
  const { upcoming, past } = splitEvents(events, now);
  const { date, venue, address, times } = settings(dance);
  const tba = 'to be announced';
  return {
    'README.txt': file(
      'ECE Club, University of Toronto',
      'Your first stop for life as an undergraduate ECE student at UofT.',
      '',
      '\nThese files are the website. Read one with "cat events.txt", or look around with "ls".',
      'You can write your own with "vim notes.txt". They stay in this browser.',
    ),
    'events.txt': file(
      'Upcoming', ...upcoming.map((event) => `  ${event.startDay}  ${event.title}`),
      upcoming.length === 0 && '  Nothing scheduled right now',
      '\nPast', ...past.map((event) => `  ${event.startDay}  ${event.title}`),
      '\nEach one has its own file in events/.',
    ),
    ...Object.fromEntries([...upcoming, ...past].map((event) => [`events/${event.startDay}-${slug(event.title)}.txt`, eventFile(event)])),
    ...Object.fromEntries(findAnnouncements(events).map((notice) => [`announcements/${slug(notice.title)}.txt`, eventFile(notice)])),
    'dinner-dance.txt': file(
      'ECE Dinner Dance', `Date: ${formatDate(date) || tba}`, `Venue: ${venue || tba}`, `Address: ${address || tba}`, `Times: ${times || tba}`,
    ),
    'resources.txt': list(resources.filter(isShown), (row) => [row.Title, row.Description, safeLink(row.Link)]),
    'articles.txt': list(articles.filter(isShown), (row) => [row.Title, row.Description, safeLink(row.Link)]),
    'merch.txt': list(merch.filter((row) => row.Name), (row) => [
      row.Name, row.Price, row.Sizes && `Sizes: ${row.Sizes}`, row.Available?.toLowerCase() === 'yes' ? safeLink(row.Link) : 'Sales are closed.',
    ]),
    'circuit.txt': file(
      'The circuit behind every page is a resistor and a capacitor in parallel, driven by a current source.',
      '\nThe source is a NMOS current mirror: the right transistor and its resistor set the current, and the left one copies it.',
      'Time constant: RC',
    ),
    'contact.txt': file(
      links.email && `Email: ${links.email}`, `Instagram: ${safeLink(links.instagram)}`, `Discord: ${safeLink(links.discord)}`,
      `Linktree: ${safeLink(links.linktree)}`, 'Common room: BA1120',
    ),
  };
}
