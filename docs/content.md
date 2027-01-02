# Changing content

**Coming events, RSVPs, merch, parties and lockers are not changed here.** They are rows in the order Sheet: see [Running the website](operate.md). This guide is for what is kept in the code: the team page, articles, links, announcements, past events and puzzles.

Content is kept apart from the pages, as tables with named columns. Dates sort themselves: an event moves from Upcoming to Past on its own.

You do not need to install anything. In every guide below you can edit on GitHub: open the file, press the pencil, and when you save choose **Create a new branch** and open a pull request. To add a picture, open its folder and use **Add file, Upload files**. GitHub checks your change. It is on the live site a few minutes after it is merged, see "How a change goes live" in the [README](../README.md).

## Add or edit an event kept in the code

Put a new event in the order Sheet instead: it needs no pull request. Use this for an announcement, or for the words and photos of a past event. If an event is in both with the same name, the Sheet wins.

1. **Picture (optional).** Shrink it first, for example at [squoosh.app](https://squoosh.app): WebP, about 480 px wide. Put it in `public/imgs/event_icons`.
2. **Text.** In `src/data/saved.js`, find `Events: rows('Events',` and copy this in below it. To edit an event, change its text there instead.

```js
    {
      Title: 'PEY Panel',
      Start: '2027-01-20 18:00',
      End: '2027-01-20 20:00',
      Location: 'MC102',
      Description: 'Fourth-year students talk about their PEY Co-op terms. Food is provided.',
      Link: 'https://example.com/sign-up',
      'Link Label': 'Sign up',
      Image: '/imgs/event_icons/PEYPanel.webp',
    },
```

3. Leave out any line you do not need. Only `Title` and `Start` are required. If the text has an apostrophe, put it in double quotes: `"Here's the plan"`.
4. Open the pull request.

The order does not matter: the site sorts by date and moves the event to Past when it is over. After the event, change the description to say how it went, and add pictures from it in `public/imgs/events`:

```js
      Photos: '/imgs/events/2027-pey-panel-1.webp, /imgs/events/2027-pey-panel-2.webp',
```

To take an event down, add `Show: 'no',`.

## Change the team page

**Names, roles and contacts** come from the team's Google Sheet, in the tab that is published to the web. Edit the row there: the site follows within a few minutes, with no release. Everything on that tab is public.

**Photos** are in this repository, in the folder that `TEAM_FOLDER` in `src/config.js` names:

1. Shrink the photo to about 600 px wide, as WebP. The page shows the middle as a square.
2. Name it after the person's first and last name in the sheet, with no spaces, accents or punctuation: `Zoë O'Brien-Lee` is `ZoeOBrienLee.webp`. Capital letters matter.
3. Add it to the folder and open a pull request. Until then the page shows a plain figure.

**A whole new team** each May: follow the [yearly handover](handover.md).

## Where content lives

| Content | Tab |
|---|---|
| Events and announcements | Events |
| Email, Instagram, Discord, Linktree | Links |
| Resources page | Resources |
| Merch page: details and size guide of saved products | Merch. Price, sizes and Checkout come from the order Sheet |
| Articles page | Articles |
| Coding puzzle | No tab: the list in `src/data/codingProblems.js` |
| Dinner Dance and Iron Ring, until their row in the order Sheet is announced | Dinner Dance, Dinner Dance Tickets, Iron Ring, Iron Ring Tickets |
| Meet the Team | The team's own Google Sheet, see "Change the team page" above |

These tables are in `src/data/saved.js`. Change a row there and open a pull request: see "How a change goes live" in the [README](../README.md). The tests check that dates can be read, links are valid and pictures exist.

The columns of every tab are listed in `src/lib/tabs.js`. Keep the names exactly as they are.

## Changing the coding puzzle

The site shows one problem a day from `src/data/codingProblems.js`, in order, and starts again at the end. Visitors solve it on the page in Python, C++, Java or JavaScript. To add a problem, copy one in that file, change it, and open a pull request:

- **title**, **topic** and **text**: the problem in your own words. Each line becomes its own paragraph, so put each rule in a list on its own line. State every rule that the tests check, and keep it doable in under 10 minutes.
- **name**, **params** and **returns**: the function to write. The types are `int`, `double`, `bool`, `string`, `int[]` and `string[]`. Avoid names that mean something in one of the languages, such as `byte` or `from`.
- **tests**: 4 to 8, each with the values to pass in and the right answer. The first two are shown as examples.
- **hint**: one short sentence that fits every language.
- **solutions**: a full function in each language. Do not use a backslash or a backtick. `npm test` only runs the JavaScript one, so paste the others into the page and press Run tests.

Neighbours need different topics, and so do the last and the first. Keep at least 40 problems. `npm test` checks this.

Most problems are adapted from Exercism, so keep the licence at the top of the file. Mark any others with a comment, as the ones already there are. Do not copy from sites such as LeetCode, whose problems are not free to reuse.

Adding or removing a problem changes which one falls on each day, today included. If that matters, publish right after the 4 am reset.

JavaScript runs in the visitor's browser. The other languages run on two free public services, Compiler Explorer and, if that fails, Wandbox. If a language stops working on the site, the service may have retired its version: `src/lib/codeServices.js` says where to find a new one.

## Filling in a row

- **Dates:** `2027-02-12` or `2027-02-12 18:00`, Toronto time, 24-hour clock.
- **Show:** `yes` to show the row. Anything else hides it from the page, but the code is public, so people can still read it.
- **Type** (Events): `Announcement` for a notice at the top of the page, which needs no date. `Dinner Dance` or `Iron Ring` adds the event to that page's past years. Otherwise leave it empty.
- **Images:** put the picture in `public/imgs` and write its path, such as `/imgs/event_icons/PingPong.webp`. Shrink them first: about 480 px wide for an event picture, 1600 px for a photo, and always under 300 KB. The club's originals are in Event Photos on the shared drive.
- **Photos** (Events): pictures of what happened, shown under the summary. Separate several with commas.
- **Available** (Merch): `yes` turns on Checkout with the address in `Link`, for something sold elsewhere. Leave it `no` for products sold from the order Sheet.
- **Dinner Dance and Iron Ring status:** use the order Sheet, see [Running the website](operate.md#dinner-dance-and-iron-ring). Only to sell somewhere else: `tba`, `announced`, `on-sale`, `sold-out` or `closed`. The ticket button is grey until the status is `on-sale` and `ticket link` starts with `https:`. Put the start time in `date` (`2027-02-12 20:00`). The homepage banner counts down to that time and goes away after it. After the date, the page thanks people for coming by itself. On May 1 both pages move to next year by themselves (2T7 becomes 2T8) and stop showing the old date, place, prices and ticket link. They say the date is to be announced until you fill in the new one.

Only post photos of people who agreed to it.

## Google Drive

The site can also read these tables from Google Sheets, but the club chose to keep them here. That is why `ALL_YEARS_SHEET_ID` in `src/config.js` is empty.
