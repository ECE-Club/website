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

**Until the Google Drive sheets are connected** (`ALL_YEARS_SHEET_ID` in `src/config.js` is empty), these tables are in `src/data/saved.js`. Change a row there and open a pull request.

**Once they are connected**, change the row in the sheet. The site shows it within a few minutes, with no code and no publishing.

The columns of every tab are listed in `src/lib/tabs.js`. Keep tab names and headings exactly as they are: the site ignores a tab whose headings do not match.

## Filling in a row

- **Dates:** `2027-02-12` or `2027-02-12 18:00`, Toronto time, 24-hour clock.
- **Show:** `yes` to show the row. Anything else hides it, but anyone who opens the sheet can still read it.
- **Type** (Events): `Announcement` for a notice at the top of the page, which needs no date. `Dinner Dance` adds the event to that page's past years. Otherwise leave it empty.
- **Images:** paste the photo's Google Drive link. The photo must be shared as "Anyone with the link". A path such as `/imgs/event_icons/PingPong.png` uses a picture from this repository.
- **Photos** (Events): pictures of what happened, shown under the summary. Separate several with commas.
- **Available** (Merch): `yes` shows the Buy button.
- **Dinner Dance status:** `tba`, `announced`, `on-sale`, `sold-out` or `closed`. After the date, the page thanks people for coming by itself.

Only post photos of people who agreed to it.

## Connecting the Google Drive sheets (once)

1. Someone who manages the shared drive sets the sheet "Website - All Years" and the year's `Website` folder to "Anyone with the link: Viewer". Nothing else in the drive should be public.
2. Copy the long ID from the address of "Website - All Years" into `ALL_YEARS_SHEET_ID` in `src/config.js`.
3. Publish, then check every page.

In the sheets, format every tab as plain text (Format, Number, Plain text), and keep Years and Team as the first tabs.
