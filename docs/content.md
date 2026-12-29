# Changing content

Content is kept apart from the pages, as tables with named columns. Dates sort themselves: an event moves from Upcoming to Past on its own.

## Where content lives

| Content | Tab |
|---|---|
| Events and announcements | Events |
| Email, Instagram, Discord, Linktree | Links |
| Resources page | Resources |
| Merch page | Merch |
| Articles page | Articles |
| Dinner Dance page | Dinner Dance, Dinner Dance Tickets |
| Meet the Team | The team's own sheet, see [handover](handover.md) |

These tables are in `src/data/saved.js`. Change a row there and open a pull request: see "How a change goes live" in the [README](../README.md). The tests check that dates can be read, links are valid and pictures exist.

The columns of every tab are listed in `src/lib/tabs.js`. Keep the names exactly as they are.

## Filling in a row

- **Dates:** `2027-02-12` or `2027-02-12 18:00`, Toronto time, 24-hour clock.
- **Show:** `yes` to show the row. Anything else hides it from the page, but the code is public, so people can still read it.
- **Type** (Events): `Announcement` for a notice at the top of the page, which needs no date. `Dinner Dance` adds the event to that page's past years. Otherwise leave it empty.
- **Images:** put the picture in `public/imgs` and write its path, such as `/imgs/event_icons/PingPong.png`. Shrink photos first: about 1600 px wide and under 250 KB. The club's originals are in Event Photos on the shared drive.
- **Photos** (Events): pictures of what happened, shown under the summary. Separate several with commas.
- **Available** (Merch): `yes` shows the Buy button.
- **Dinner Dance status:** `tba`, `announced`, `on-sale`, `sold-out` or `closed`. After the date, the page thanks people for coming by itself.

Only post photos of people who agreed to it.

## Google Drive

The site can also read these tables from Google Sheets, but the club chose to keep them here. That is why `ALL_YEARS_SHEET_ID` in `src/config.js` is empty.
