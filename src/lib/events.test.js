import { calendarLink, findAnnouncements, formatWhen, parseEvent, splitEvents, withSales } from './events';

const row = (cells) => ({ Title: 'Test event', Start: '2027-01-20', Show: 'yes', ...cells });
const event = (cells) => parseEvent(row(cells));
const titles = (events) => events.map(({ title }) => title);

test.each([
  { Title: '' }, { Title: undefined }, { Show: '' }, { Show: 'no' },
  { Start: '' }, { Start: 'January 20' }, { Start: '2027-02-30' }, { Start: '2027-13-01 18:00' },
  { Start: '2027-01-20 24:00' }, { Start: '2027-01-20 18:60' }, { Start: '2027-01-20 6:00 PM' },
])('has no event for %p', (cells) => {
  expect(event(cells)).toBeNull();
});

test('reads times as Toronto time in winter and summer', () => {
  expect(event({ Start: '2027-01-20 18:00' }).start.toISOString()).toBe('2027-01-20T23:00:00.000Z');
  expect(event({ Start: '2027-07-20 18:00', Show: 'YES' }).start.toISOString()).toBe('2027-07-20T22:00:00.000Z');
});

test('reads times correctly on the days the clocks change', () => {
  expect(event({ Start: '2027-03-14 03:30' }).start.toISOString()).toBe('2027-03-14T07:30:00.000Z');
  expect(event({ Start: '2027-11-07 03:30' }).start.toISOString()).toBe('2027-11-07T08:30:00.000Z');
});

test.each(['soon', '2027-02-30', '2027-01-19', '2027-01-20 17:00'])('ignores the bad End %p', (End) => {
  expect(event({ Start: '2027-01-20 18:00', End }).end).toBeNull();
});

test('formats the date, with the time only when the row has one', () => {
  expect(formatWhen(event({ Start: '2027-01-20 18:00' }))).toBe('Wednesday, January 20, 2027, 6:00 PM');
  expect(formatWhen(event({ Start: '2027-01-20' }))).toBe('Wednesday, January 20, 2027');
  expect(formatWhen(event({ Start: '2027-07-20 00:15' }))).toBe('Tuesday, July 20, 2027, 12:15 AM');
});

describe('splitting', () => {
  const upcoming = (cells, now) => splitEvents([row(cells)], new Date(now)).upcoming.length === 1;

  test('keeps an event with an End until that time', () => {
    const cells = { Start: '2027-01-20 18:00', End: '2027-01-20 19:30' };
    expect(upcoming(cells, '2027-01-20T19:30:00-05:00')).toBe(true);
    expect(upcoming(cells, '2027-01-20T19:31:00-05:00')).toBe(false);
  });

  test.each([
    { Start: '2027-01-20 18:00' },
    { Start: '2027-01-20' },
    { Start: '2027-01-18', End: '2027-01-20' },
  ])('keeps %p until the last day ends in Toronto', (cells) => {
    expect(upcoming(cells, '2027-01-21T04:59:00Z')).toBe(true);
    expect(upcoming(cells, '2027-01-21T05:00:00Z')).toBe(false);
  });

  test('sorts upcoming soonest first and past newest first, without academic dates', () => {
    const { upcoming: next, past } = splitEvents([
      row({ Title: 'later', Start: '2027-03-01' }),
      row({ Title: 'old', Start: '2026-09-01' }),
      row({ Title: 'soon', Start: '2027-02-01' }),
      row({ Title: 'recent', Start: '2026-12-01' }),
      row({ Title: 'exams', Type: 'Academic date' }),
      row({ Title: 'hidden', Show: 'no' }),
    ], new Date('2027-01-01T12:00:00-05:00'));
    expect(titles(next)).toEqual(['soon', 'later']);
    expect(titles(past)).toEqual(['recent', 'old']);
  });
});

test('finds shown announcements in the shape of an event card, and keeps them off the timeline', () => {
  const rows = [
    row({ Title: 'News', Start: '', Type: 'announcement', Link: 'https://example.com', 'Link Label': 'Go' }),
    row({ Title: 'Dated', Type: 'Announcement' }),
    row({ Title: 'Hidden', Type: 'Announcement', Show: 'no' }),
    row({ Title: 'Plain' }),
  ];
  const [news, dated, ...rest] = findAnnouncements(rows);
  expect(news).toMatchObject({ title: 'News', link: 'https://example.com', linkLabel: 'Go' });
  expect(dated.title).toBe('Dated');
  expect(rest).toEqual([]);
  const { upcoming, past } = splitEvents(rows, new Date('2027-01-01'));
  expect(titles([...upcoming, ...past])).toEqual(['Plain']);
});

describe('calendar link', () => {
  const params = (cells) => {
    const url = new URL(calendarLink(event(cells)));
    expect(url.origin + url.pathname).toBe('https://calendar.google.com/calendar/render');
    return Object.fromEntries(url.searchParams);
  };

  test('carries the title, times, location and description', () => {
    expect(params({
      Title: 'Pizza & pop', Start: '2027-01-20 18:00', End: '2027-01-20 19:30',
      Location: 'BA1120', Description: 'Free #1',
    })).toEqual({
      action: 'TEMPLATE', text: 'Pizza & pop', dates: '20270120T230000Z/20270121T003000Z',
      location: 'BA1120', details: 'Free #1',
    });
  });

  test('lasts one hour without an End', () => {
    expect(params({ Start: '2027-07-20 18:00' }).dates).toBe('20270720T220000Z/20270720T230000Z');
  });

  test('is all day when Start has no time, ending the day after the last one', () => {
    expect(params({ Start: '2027-01-31' }).dates).toBe('20270131/20270201');
    expect(params({ Start: '2027-01-20', End: '2027-01-22' }).dates).toBe('20270120/20270123');
    expect(params({ Start: '2027-01-20 18:00', End: '2027-01-22' }).dates).toBe('20270120/20270123');
  });
});

describe('withSales', () => {
  const sale = (over) => ({ slug: 'talk', name: 'PEY Talk', type: 'Events', kind: 'rsvp', state: 'open', starts: '2027-01-20T23:00:00.000Z', ends: '2027-01-21T05:00:00.000Z', venue: 'BA1120', details: '', image: '/imgs/a.webp, /imgs/b.webp', ...over });

  test('adds the Sheet events, with Toronto times and the extra pictures as photos', () => {
    const [event] = splitEvents(withSales([], [sale(), sale({ slug: 'x', starts: '' }), sale({ slug: 'm', kind: 'merch' })]), new Date('2027-01-15T12:00:00Z')).upcoming;
    expect(event).toMatchObject({ title: 'PEY Talk', startDay: '2027-01-20', endDay: '2027-01-21', location: 'BA1120', image: '/imgs/a.webp', photos: '/imgs/b.webp' });
    expect(event.sale.slug).toBe('talk');
  });

  test('an event in both is shown once, with the blanks of the Sheet filled in', () => {
    const saved = [
      { Title: 'pey talk', Start: '2027-01-19', Description: 'Saved words', Show: 'yes' },
      { Title: 'ECE Dinner Dance 2T7', Start: '2027-02-12 20:00', Type: 'Dinner Dance', Description: 'A night out', Show: 'yes' },
    ];
    const rows = withSales(saved, [sale(), sale({ slug: 'dinner-dance-2027', name: 'The Dance', kind: 'ticket', type: 'Dinner Dance', details: 'Doors at 7:45 PM.', starts: '2027-02-13T01:00:00.000Z' })]);
    expect(rows.map((row) => [row.Title, row.Start, row.Description])).toEqual([['PEY Talk', '2027-01-20 18:00', 'Saved words'], ['The Dance', '2027-02-12 20:00', 'A night out']]);
  });
});
