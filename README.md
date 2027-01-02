# ECE Club website

The guide for webmasters and execs. The site is [ece.skule.ca](https://ece.skule.ca).

**In one minute:** the site is a React app, built into plain files. Everything that changes often (events, RSVPs, tickets, merch, lockers) is a row in one Google Sheet, which the club calls the **order Sheet**. A Google Apps Script in the club's account connects the two, takes orders, reads e-transfer notices and sends the emails. There is no server, database or login of our own.

**So most jobs need no code.** To change what is on sale or coming up, edit the Sheet. To change the site itself, open a pull request here.

## Index

**Start**
- [New here? Do this first](#new-here-do-this-first)
- [Things everyone should know](#things-everyone-should-know)
- [Websites and accounts we use](#websites-and-accounts-we-use)

**Change something**
- [Where do I change it?](#where-do-i-change-it)
- [Which rows to fill in the Sheet](#which-rows-to-fill-in-the-sheet): [RSVP event](#a-free-event-with-rsvps) · [Paid event](#a-paid-event) · [Dinner Dance and Iron Ring](#dinner-dance-and-iron-ring) · [Merch](#merch) · [Lockers](#lockers) · [Discount code](#a-discount-code)
- [Change an order that was already placed](#change-an-order-that-was-already-placed)
- [What changes by itself](#what-changes-by-itself)

**Understand it**
- [System design](#system-design): [the whole picture](#the-whole-picture) · [an order, step by step](#orders-and-payments) · [the tabs](#the-tabs) · [the script](#the-script) · [the door](#the-door) · [puzzles](#puzzles)
- [Where things are in the code](#where-things-are-in-the-code)
- [Security and its limits](#security-and-its-limits)

**Work on the code**
- [Run it on your computer](#run-it-on-your-computer)
- [Change the code, the script and the keys](#change-the-code-the-script-and-the-keys)
- [How a change goes live](#how-a-change-goes-live), and [how to undo it](#undo-a-bad-release)
- [Before you ask for a review](#before-you-ask-for-a-review)
- [Check that it is healthy](#check-that-it-is-healthy)
- [Google Drive](#google-drive): what the site needs there
- [Packages](#packages)

**The other guides**

| Guide | Read it for |
|---|---|
| [Running the website](docs/operate.md) | Every column of the Sheet, and why something does not show on the site |
| [Orders and payments](docs/orders.md) | Payments, refunds, emails, the door, backups, and setting up the script |
| [Changing content](docs/content.md) | The team page, links, past events, photos and puzzles |
| [Visitors](docs/visitors.md) | How many people visit and what they do, and the weekly emails |
| [Yearly handover](docs/handover.md) | What to do each May, and how publishing is set up |

## New here? Do this first

1. **Get access.** Ask last year's webmaster for the things in [Pass on access](docs/handover.md#1-pass-on-access): this repository, the club's shared drive, and for webmasters the club Google account.
2. **Read** [Things everyone should know](#things-everyone-should-know) and look at [the whole picture](#the-whole-picture).
3. **Open the order Sheet** and find the tabs Sales, Items, Orders and Lines. Look only, for now.
4. **Try a row.** In Sales, add an event of your own as `draft`. Nobody sees a draft. Compare it with [the RSVP table](#a-free-event-with-rsvps), then delete only that row.
5. **Webmasters:** [run the site on your computer](#run-it-on-your-computer), change one word, and take it through a [pull request](#how-a-change-goes-live).

## Things everyone should know

1. **The Sheet is live.** A change reaches the site in about 2 minutes, with no undo button for what people already saw. Work in `draft`, then change Status.
2. **Never rename or delete a tab or a column heading.** The script finds everything by those names.
3. **Do not type in the tabs that fill themselves:** RSVPs, Summary and Door (except the sale in Door's B1).
4. **Never reuse or change a Slug.** It is the sale's address, and its orders are tied to it.
5. **To stop a sale in a hurry,** set its Status to `paused`.
6. **The Sheet holds personal details.** Do not share it or post from it. Use a filter view, not a normal filter, which changes what everyone sees.
7. **Nothing is sold or booked from April 29 to September 2,** unless the row's Opens date is inside that time.
8. **No daily email at about 7 am means the script has stopped.** See [When something goes wrong](docs/orders.md#when-something-goes-wrong).
9. **This repository is public.** Never put a password, key, private link or personal detail in it.
10. **Merging updates the website and the order script.** A change in `orders` is live payment code minutes after the merge. See [The order script](#the-order-script).
11. **Started on your computer, the site still talks to the live script.** An order placed there is a real order.
12. **The club account is `ece@skule.ca`.** E-transfers go there, and it owns the Sheet, the script and the emails.

## Websites and accounts we use

Sign in to the Google ones as `ece@skule.ca`. Passwords are passed on through a password manager, never here.

| Website | What we do there | Link |
|---|---|---|
| The site | What visitors see | [ece.skule.ca](https://ece.skule.ca) |
| Order Sheet | Events, RSVPs, sales, orders, payments | [Search Drive for "ECE Club Website"](https://drive.google.com/drive/search?q=%22ECE%20Club%20Website%22) |
| Shared drive | Pictures, the team sheet, past events | [drive.google.com](https://drive.google.com/drive/shared-drives) |
| Club Gmail | Interac notices, questions, the daily and weekly emails | [mail.google.com](https://mail.google.com) |
| Apps Script | The order script, its keys, timers and errors | [script.google.com](https://script.google.com/home) |
| Google Analytics | Visitors | [analytics.google.com](https://analytics.google.com) |
| GitHub | Code, pull requests and publishing | [ECE-Club/website](https://github.com/ECE-Club/website), [publishing runs](https://github.com/ECE-Club/website/actions) |
| Plesk | The web server. It copies each new version by itself | The address is kept with its password |
| Cloudflare | Turnstile, the "are you human" check on orders | [dash.cloudflare.com](https://dash.cloudflare.com) |
| Stripe | Card payments. Off until set up | [dashboard.stripe.com](https://dashboard.stripe.com) |
| Instagram, Discord, Linktree | Linked from the site. Change the links in [saved.js](src/data/saved.js) | [Instagram](https://www.instagram.com/ece__club/), [Discord](https://discord.com/invite/rhawdWcJR5), [Linktree](https://linktr.ee/ece__club) |

The Drive link finds the Sheet only for people who have access to it. Its own address is private, so it is not written here.

**Pages that are not in the menu:** [/rsvp](https://ece.skule.ca/rsvp) (the RSVP form), `/buy/` and a Slug (a sale), [/ticket#door](https://ece.skule.ca/ticket#door) (check-in at the door), [version.txt](https://ece.skule.ca/version.txt) (which version is live).

### If one of them is down

| Service | What it is for | If it is down | Where it is set |
|---|---|---|---|
| GitHub | Code, checks and publishing | You cannot publish. The live site keeps working | [.github/workflows](.github/workflows) |
| Plesk web server | Serves the site | The whole site is down | On the server, see [handover](docs/handover.md#how-publishing-is-set-up) |
| Google Apps Script and the order Sheet | Events, RSVPs, tickets, merch, lockers, payments and their emails | The pages show their saved words, and nobody can RSVP or order. Work from the Sheet by hand, see [orders](docs/orders.md#working-by-hand-with-the-script-off) | `ORDERS_URL` in [src/config.js](src/config.js), code in [orders](orders) |
| Cloudflare Turnstile | The security check on orders and RSVPs | Nobody can order or RSVP | `CAPTCHA_SITE_KEY` in [src/config.js](src/config.js), its secret in the script's properties |
| Google Sheets | The members on Meet the Team | That page shows an error. Other pages work | `TEAM_SHEET_URL` in [src/config.js](src/config.js) |
| Google Analytics | Counts visits, see [visitors](docs/visitors.md) | Nothing visitors notice. Those visits are not counted | `GA_ID` in [src/config.js](src/config.js), what is counted in [src/lib/track.js](src/lib/track.js) |
| Google Fonts | The site's fonts | Text shows in a standard font | [public/index.html](public/index.html), names in [src/theme.js](src/theme.js) |
| Compiler Explorer | Runs Python, C++ and Java for the coding puzzle | Wandbox is used instead | [src/lib/codeServices.js](src/lib/codeServices.js) |
| Wandbox | Backup for Compiler Explorer | Nothing, unless both are down. Then only JavaScript works | [src/lib/codeServices.js](src/lib/codeServices.js) |

The site also has plain links to other places, such as Google Forms, Instagram, Discord and Google Calendar. If one is down, only that link fails.

Puzzle answers, streaks and the chosen language are kept in localStorage, the browser's own storage. The club never receives them, only counts of how many people started or solved a puzzle. Clearing browser data resets them.

## Where do I change it?

| I want to change | Where | Live in |
|---|---|---|
| An event, RSVP, party, product, price or locker | Order Sheet, tabs **Sales** and **Items**: [which rows](#which-rows-to-fill-in-the-sheet) | About 2 minutes |
| A discount or class rep code | Order Sheet, tab **Discounts**: [how](#a-discount-code) | At once |
| An order, a name on a ticket, a payment | Order Sheet, tabs **Orders**, **Lines**, **Payments**: [how](#change-an-order-that-was-already-placed) | A minute or two |
| Team names, roles and contacts | The [team sheet](docs/content.md#change-the-team-page) in the shared drive | A few minutes |
| Team photos | `public/imgs`, the folder named in [src/config.js](src/config.js) | After a merge |
| An announcement, or a past event's words and photos | `Events` in [saved.js](src/data/saved.js): [how](docs/content.md#add-or-edit-an-event-kept-in-the-code) | After a merge |
| The Resources page, social links | [saved.js](src/data/saved.js): [how](docs/content.md#where-content-lives) | After a merge |
| The coding puzzles | [codingProblems.js](src/data/codingProblems.js): [how](docs/content.md#changing-the-coding-puzzle) | After a merge |
| A page's look, or the menu | [src/pages](src/pages), [src/components](src/components) | After a merge |
| Order rules, emails, timers | [orders](orders): [how](#the-order-script) | After the script is deployed |
| Keys and the door code | Script Properties: [which](#keys-and-settings) | At once |
| Security and caching rules | [public/.htaccess](public/.htaccess) | After a merge |

"After a merge" means about 5 to 15 minutes after the pull request is merged. You can edit those files on GitHub without installing anything.

## Which rows to fill in the Sheet

Everything starts with **one row in Sales**. Its **Kind** decides how it works, and its **Status** decides who sees it.

| You are adding | Kind | Rows in Items | Where it shows |
|---|---|---|---|
| A free event with RSVPs | `rsvp` | None | Homepage, [Events](https://ece.skule.ca/events), [/rsvp](https://ece.skule.ca/rsvp) |
| A paid event | `ticket` | One for each kind of ticket | Homepage, [Events](https://ece.skule.ca/events), `/buy/` and its Slug |
| Dinner Dance or Iron Ring | `ticket` | One for each kind of ticket | [Its own page](https://ece.skule.ca/dinnerdance) too |
| Merch | `merch` | One for each size | [Merch](https://ece.skule.ca/merch) |
| Lockers | `locker` | Already there: Fall, Winter, Both | [Lockers](https://ece.skule.ca/lockers) |

| Status | What visitors see |
|---|---|
| `draft` | Nothing |
| `announced` | It is on the site, with the button off |
| `open` | They can RSVP or buy, from the Opens date if there is one |
| `paused` | It is on the site, with the button off. Use it to stop in a hurry |

Write dates as `2027-01-20 18:00`, Toronto time. Write Price, Capacity and Limit as plain numbers: `40`, not `40 people`. Leave every column that is not named below empty.

### A free event with RSVPs

**Sales:** Slug, Name, Type, Kind `rsvp`, Status, Event Starts, Event Ends, Venue, Details. Add Image for a [picture](docs/operate.md#pictures), Capacity for a limit, and Questions to ask more than the usual name, UTORid, email and student number.

Who is coming is in the **RSVPs** tab. [Full steps](docs/operate.md#events-and-rsvps)

### A paid event

1. **Sales:** as above, but Kind `ticket`. Add Opens, and Capacity.
2. **Items:** a row for each kind of ticket: Sale (the same Slug), Name and Price. Add Limit if that kind can run out.

A ticket with `19+` in its name needs a question that starts with `Age` in Questions, or nobody's age is checked.

### Dinner Dance and Iron Ring

The same as a paid event, but the Slug must be exactly `dinner-dance-` or `iron-ring-` and the year of the party, such as `dinner-dance-2027`. Make a new row each year. [Full steps](docs/operate.md#dinner-dance-and-iron-ring)

### Merch

1. **Sales:** Slug such as `hoodie-2027`, Name, Type `Merch`, Kind `merch`, Status, Image.
2. **Items:** a row for each size: Sale (the Slug), Name, Option (the size), Price, and Limit (how many you have).

The club emails each buyer to set a pickup time: the daily email lists who is waiting. When someone picks it up, scan their QR code, or write the date in Collected At in Orders. [Full steps](docs/operate.md#merch)

### Lockers

The sale `lockers` stays forever and the years change by themselves, so there is no row to add. Use the **Lockers** tab to see who has one, and Blocked Until to keep one back. [Full steps](docs/operate.md#lockers)

### A discount code

**Discounts:** Code, Sale (the Slug), Off (dollars, or a percentage such as `10%`), Limit (how many orders) and Expires. Item is empty for once per order, an item's name for each of that item, or `all` for every item. Give any code for a free ticket a Limit, and make it long and random.

## Change an order that was already placed

Find it by its code or the person's name in **Orders**. Its tickets or items are in **Lines**.

| What happened | What to do |
|---|---|
| They cancel, or an RSVP is no longer coming | Orders: Status `void`. If they paid, send the money back and use `refunded` instead |
| They need more time to pay | Orders: change Deadline |
| The name on a ticket is wrong | Lines: change Person, then clear Emailed At to send it again |
| The email address is wrong | Orders and Lines: change Email, then clear Emails Sent (Orders) and Emailed At (Lines) |
| They want another size | Lines: change Option, if that size is left |
| They paid in cash | Payments: add a row with a new Reference such as `CASH-1`, the Amount, and the order's code in Approved Order. Then tick Ready |
| A payment is red or says `flagged` | Payments: check the notice. To accept it, put the code in Approved Order, a reason in Note, and clear Result |
| The event's time or place changed | Sales: change it, then clear Emailed At on its lines to send the tickets again |

Changing Status emails the buyer. For tickets and merch, the `void` email says that the payment did not arrive in time, so use `refunded` for anyone who paid. More cases are in the [orders guide](docs/orders.md#everyday-jobs).

## What changes by itself

- **Puzzles:** new ones appear at 4 am Toronto time. The circuit is made from the date. The coding problem is the next one in `src/data/codingProblems.js`.
- **The order Sheet:** a change to an event, RSVP, party, product or locker appears within about 2 minutes.
- **Events:** they move from upcoming to past when they end, or after their last day if they have no end time.
- **Dinner Dance and Iron Ring:** after the date, the page thanks people for coming. On May 1 it moves on to next year.
- **Summer:** sales and RSVPs stop on April 29 and come back on September 3.
- **Team page:** edits to the published sheet appear without a release. Google can take a few minutes.

Everything else needs a pull request.

## System design

### The whole picture

```mermaid
flowchart TD
    exec["Execs"] -->|"events, prices, lockers"| book
    dev["Webmasters"] -->|"pull request"| repo["GitHub"]
    repo -->|"publishes the site"| plesk["Plesk web server"]
    plesk -->|"ece.skule.ca"| site["The site, in the visitor's browser"]
    site <-->|"what is on, orders, tickets"| script["Order script (Google Apps Script)"]
    script <--> book["Order Sheet (the database)"]
    script <-->|"reads Interac notices, sends emails"| gmail["Club Gmail"]
    gmail -->|"order emails and tickets"| buyer["Buyer"]
    site -->|"visits, with no names"| ga["Google Analytics"]
```

Why it is built this way:

- **A Sheet, not a database,** so that execs can run everything without a webmaster, and fix it by hand if the script stops.
- **Apps Script, not a server,** because it is free, lives in the club's account, and nobody has to keep it running.
- **Plain files on Plesk,** so the pages still open when Google does not answer.

### What a visitor's browser uses

```mermaid
flowchart LR
    plesk["Plesk web server"] -->|"pages, content, pictures"| site
    subgraph browser["Visitor's browser"]
        site["The site"] -->|"JavaScript puzzle code"| worker["Runs in the browser"]
        site <-->|"puzzle progress"| storage["localStorage"]
    end
    site -->|"team list"| sheet["Team Google Sheet"]
    site <-->|"events, RSVPs, orders"| script["Google Apps Script"]
    script <--> book["Order Sheet"]
    script <-->|"Interac notices, emails"| gmail["Club Gmail"]
    site -->|"fonts"| fonts["Google Fonts"]
    site -->|"Python, C++, Java"| explorer["Compiler Explorer"]
    site -.->|"only if that fails"| wandbox["Wandbox"]
```

### The website

`src` is turned into plain HTML, JavaScript and CSS files by `npm run build`. The web server only hands those files out. Every address, such as `/events`, gets the same `index.html`, and [src/Main.js](src/Main.js) picks the page. Words, links and past events are in [src/data/saved.js](src/data/saved.js). Everything that changes often is asked from the order script when a page opens.

If the script does not answer, pages show their saved words, and ask again a minute later. Requests give up after 30 seconds (an order after 2 minutes) and are tried again with the same order number, so a lost reply never makes a second order.

### Orders and payments

```mermaid
sequenceDiagram
    participant B as Buyer's browser
    participant S as Order script
    participant G as Order Sheet
    participant M as Club Gmail
    B->>S: order, with the security check
    S->>S: is it a person, is it open, is there room, what does it cost
    S->>G: adds rows to Lines and Orders (waiting)
    S-->>B: order code and how to pay
    B->>M: e-transfer, with the code in its message
    loop every minute
        S->>M: reads new Interac notices
        S->>G: adds them to Payments and matches them to orders (paid)
        S->>G: cancels orders 2 hours past their deadline
        S->>B: emails what is owed: order, reminder, ticket, receipt
    end
    Note over S,M: 7 am: the club gets the daily email, and the Sheet is copied
```

- **The Sheet is the database.** The script finds everything by tab name and column heading. People and the script both write to it.
- **Prices, limits and discounts are worked out in the script**, never in the browser.
- **One order at a time.** A lock makes sure two people cannot get the last ticket or the same locker.
- **A payment counts only if Google confirms that Interac sent the notice.** The code, name and amount must match. Anything else is marked `flagged` in Payments for a person.
- **Links are the keys.** An order or ticket opens with a long random address. There are no accounts.
- **Nothing is sent twice.** Emails Sent (Orders) and Emailed At (Lines) record each email. Clear the cell to send it again.

### The tabs

| Tab | Who writes it |
|---|---|
| Types, Sales, Items, Discounts | People |
| Lockers | People. Rented By is a formula |
| Orders, Lines, Payments | The script and people. Sale and Status in Lines, and Sale in Payments, are formulas |
| Summary, RSVPs, Door | Formulas. Only the sale in Door's B1 is chosen by a person |

### The script

| Script file | What it does |
|---|---|
| [main.js](orders/main.js) | Answers the website, and runs every minute |
| [engine.js](orders/engine.js) | The rules: prices, room, matching payments, check-in. Uses no Google service, so it can be tested anywhere |
| [lockers.js](orders/lockers.js) | Which lockers are free, and for which semester |
| [inbox.js](orders/inbox.js), [notices.js](orders/notices.js) | Read Interac mail, the daily email, the backup |
| [emails.js](orders/emails.js), [send.js](orders/send.js), [calendar.js](orders/calendar.js) | What each email says, and sending it |
| [stripe.js](orders/stripe.js), [cards.js](orders/cards.js) | Card payments, switched off until there is a key |
| [sheet.js](orders/sheet.js), [setup.js](orders/setup.js) | Read, write and build the tabs |

**What the script answers.** All are POST requests to `ORDERS_URL`.

| Action | Needs | Gives |
|---|---|---|
| `list` | Nothing | Everything on the site except lockers. Kept for 1 minute |
| `sale` | Its Slug | One sale. Kept for 15 seconds |
| `order` | The security check | Places an order or an RSVP |
| `view`, `card` | The order's link | The order, or a card payment page |
| `ticket` | The ticket's link | The ticket |
| `checkin` | The ticket's link and the door code | Lets a person in, once |

**Timers:** `everyMinute` and `daily` (between 7 and 8 am). They are under Triggers in the script editor.

### The door

A phone at `/ticket#door` keeps the door code and sends it with each scan. The script checks the code, marks the ticket used and answers. With no signal, tick Admitted in the Sheet instead.

### Puzzles

The circuit is made from the date. Coding problems come from a list in the code. JavaScript runs inside the visitor's own browser, in a worker that is stopped after 2 seconds. Other languages are sent to Compiler Explorer.

### Publishing

See [How a change goes live](#how-a-change-goes-live). Only the publishing job may write to the repository, and it runs none of the packages' code.

## Where things are in the code

| Place | What is inside |
|---|---|
| [src/pages](src/pages) | One file per page. [src/Main.js](src/Main.js) lists their addresses |
| [src/components](src/components) | Pieces shared between pages |
| [src/data/saved.js](src/data/saved.js) | The site's words, links and past events |
| [orders](orders) | The Apps Script: orders, RSVPs, payments and emails. [Setting it up](docs/orders.md#setting-it-up) |
| [src/data/codingProblems.js](src/data/codingProblems.js) | The coding puzzles |
| [src/config.js](src/config.js) | The team sheet link and photo folder, changed each year |
| [src/hooks](src/hooks), [src/lib](src/lib) | Reading and sorting content, and the puzzles' logic |
| [src/theme.js](src/theme.js) | Colours, fonts and buttons |
| [public](public) | Images, icons, and `sitemap.xml`, the list of pages for search engines |
| [public/.htaccess](public/.htaccess) | Security and caching rules for the web server |
| [.github/workflows](.github/workflows) | The automatic checks and publishing |

Files ending in `.test.js` are tests. [.editorconfig](.editorconfig) and [.gitattributes](.gitattributes) keep spacing and line endings the same on every computer.

## Security and its limits

- This repository is public, and its history keeps everything ever committed. If a key is ever committed, replace the key. Deleting the line is not enough.
- The order Sheet holds names, emails and student numbers. Anyone who can edit it can change any order, so keep that list short.
- Fake orders can hold seats until their deadline. Each needs its own security check, and one email can have 2 unpaid orders. What to do: [Under attack](docs/orders.md#everyday-jobs).
- Google runs at most 30 copies of the script at once. In a rush, people wait or see "We are very busy". The site tries again for them.
- The number left and the capacity of a sale can be read by anyone who looks at the script's answers.

## Run it on your computer

This works the same on Windows, Mac and Linux. Everything the project needs is in this repository.

1. Install [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22, the version in [.nvmrc](.nvmrc). GitHub uses the same one.
2. Open a terminal. On Windows, use Git Bash, which comes with Git.
3. Run:

```
git clone --depth 1 --no-single-branch https://github.com/ECE-Club/website.git
cd website
npm ci
npm start
```

`--depth 1` leaves out the old history, which is over 1 GB. To get it later, run `git fetch --unshallow`.

The site opens at http://localhost:3000 and reloads as you edit. You need no passwords or keys.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact package versions in `package-lock.json`. Run it again when that file changes |
| `npm start` | Runs the site on your computer |
| `npm test` | Runs the tests again each time you save |
| `npm run check` | Runs the same tests and build as GitHub. Do this before you ask for a review |
| `npm run build` | Writes the finished site to `build/`. Git ignores that folder |

## Change the code, the script and the keys

### The website's code

1. `git switch main`, `git pull`, then `git switch -c my-change`.
2. `npm ci`, then `npm start`. Edit, and look at the page at http://localhost:3000.
3. `npm run check`. It must pass.
4. `git add -A`, `git commit -m "What changed"`, `git push -u origin my-change`.
5. Open the pull request that GitHub offers, and follow [Step by step](#step-by-step).

Started on your computer, the site talks to the **live** order script. Do not place test orders from it. To try ordering, put the test script's address in `ORDERS_URL` in [src/config.js](src/config.js), and do not commit that.

### The order script

Merging to `main` updates the script, if `orders` changed: first the **test** script, then the **live** one, then the site. If one stops answering, it is put back and the site is not published. New tabs and columns appear in the Sheet within about 2 minutes. How it signs in: [Publishing](docs/handover.md#how-publishing-is-set-up).

Two things still need a person: a new permission in `appsscript.json` (run `authorize` in the editor and allow it), and trying a real order, because of the security check.

**By hand,** if the Publish run warns or fails. Signed in as the club account, first with the **test** script, then again with the **live** one:

1. On an up-to-date `main`, run `npm run test:orders`.
2. In the `orders` folder, make a file `.clasp.json` with `{"scriptId":"..."}`. The ID is in the script editor under Project Settings. Git ignores this file. **Check that it is the right script: test or live.**
3. In that folder run `npx @google/clasp login`, then `npx @google/clasp push`. The timers use the new code from this moment.
4. At [script.google.com](https://script.google.com) open the script. If [setup.js](orders/setup.js) changed, choose `setup` and press Run. It can be run again safely.
5. Choose **Deploy, Manage deployments**. Press the pencil on the existing deployment, choose **New version**, then Deploy. The website uses the new code now. Do not make a new deployment: its address would be different.
6. Under **Executions**, wait for two `everyMinute` runs marked Completed. Open a sale's page on the site.
7. Run `npx @google/clasp logout`.

Without clasp, you can paste each changed file into the script editor, save, and go on from step 4.

**To undo:** in Manage deployments pick the version before it. The timers use the pushed code, so also `git switch --detach` to the older commit and push that.

To change the look of the emails, edit `orders/email/card.mjml`, run `node orders/email/build.js`, then do the steps above.

### Keys and settings

Script editor, **Project Settings, Script Properties**. Never write these in the code, a document or a chat.

| Property | What it is | Change it |
|---|---|---|
| `SHEET_ID` | The order Sheet, from its address | Only for a new Sheet |
| `DOOR_CODE` | The door phones' code. Use 20 random characters | After every event |
| `CAPTCHA_SECRET` | Turnstile's secret key, from dash.cloudflare.com | If it leaks. Rotate it at Cloudflare and paste the new one here |
| `STRIPE_KEY` | Restricted Stripe key. Without it, cards are off | If it leaks. Roll it at Stripe |
| `EMAILS` | `on` while emails are sent | By running `startEmails` or `stopEmails` |
| `SITE_URL` | The address in emails, if not ece.skule.ca | Only on the test script |
| `READ_UP_TO`, `q:...` | The script's own notes | Never |

`PLESK_WEBHOOK_URL` is a secret of this repository: GitHub, Settings, Secrets and variables, Actions. To change it, copy the Webhook URL from Plesk's Git page again.

### Update the packages

Each month Dependabot opens a pull request with small updates. If its check is green, look at the site on that branch and merge it. By hand:

1. `npm outdated` shows what is old, and `npm audit --omit=dev` shows known problems in what visitors get.
2. `npm update`, or `npm audit fix`. Never add `--force`: it breaks `react-scripts`.
3. `npm run check`, then a pull request with both `package.json` and `package-lock.json`.

A plain `npm audit` lists many problems in `react-scripts`. They are in tools that run only while building, not on the site.

### A new outside service

Browsers block anything that is not on the list in [public/.htaccess](public/.htaccess). Add the service's address to the right part of `Content-Security-Policy`: `script-src`, `connect-src`, `img-src`, `font-src` or `frame-src`. These rules are not used by `npm start`, so check the live page's console (F12) after publishing.

## How a change goes live

```mermaid
flowchart TD
    subgraph github["GitHub"]
        branch["Your branch"] -->|"pull request"| check1["Check: tests and build"]
        check1 -->|"approved and merged when green"| main["main branch"]
        main -->|"starts"| publish["Publish workflow: tests and build"]
        publish -->|"saves the finished site"| deploy["deploy branch"]
    end
    publish -->|"calls the webhook"| plesk["Plesk web server"]
    deploy -->|"Plesk copies the files"| plesk
    plesk -->|"ece.skule.ca"| browser["Visitor's browser"]
```

| Branch | What it is | Who changes it |
|---|---|---|
| your branch | One task, made from `main` | You |
| `main` | Everything here goes live | Pull requests, approved and merged by the ECE-Club account |
| `deploy` | The built site that visitors see | GitHub only. Never edit it by hand |

### Step by step

1. Make a branch from `main`. When it is done, open a pull request into `main` and fill in the [checklist](.github/pull_request_template.md).
2. Wait for the green check.
3. The ECE-Club account approves it and merges it with **Create a merge commit**.
4. Merging starts the **Publish** workflow. It tests and builds again, saves the site to `deploy`, and tells the web server to collect it. If a test fails, nothing is published and the live site stays as it was.

### Did it work?

Allow about 5 to 15 minutes. Then check both:

- In the **Actions** tab, the Publish run is green and its "Tell the web server" step ends with `Live.`
- [version.txt](https://ece.skule.ca/version.txt) shows the newest commit on `main`.

A green run without `Live.` means the repository secret `PLESK_WEBHOOK_URL` is missing. That is the only secret the site needs. The [handover](docs/handover.md#how-publishing-is-set-up) has the server setup and more fixes.

### Undo a bad release

1. On GitHub, open the pull request that went into `main` and press **Revert**.
2. Merge the new pull request with the ECE-Club account. The previous version is live after one Publish run.
3. To bring the work back, revert the revert on a new branch and fix the mistake there.

A change in `orders` is not part of this. It goes live when the script is deployed: see [Setting it up](docs/orders.md#setting-it-up), step 5. To undo one, pick the version before it in the same place.

## Before you ask for a review

- Run `npm run check`.
- Look at your page at phone width (360 px) and laptop width (1280 px).
- This repository is public. Never commit passwords, private links or people's personal details.

## Check that it is healthy

| When | Look at |
|---|---|
| Every morning | The daily email came. It lists payments, emails and backups that need someone. **No email means the script has stopped** |
| At once | An email called "Payments are not being read": open Executions at script.google.com |
| After a release | [version.txt](https://ece.skule.ca/version.txt), and no warning in the Publish run |
| Before a big sale | Status is `open`, Opens is right, Capacity is a number, and the sale's page shows the right price |
| Each month | The Dependabot pull request, and who has access to the Sheet and this repository |

## Google Drive

**What the site needs**

- **The team sheet.** Its website tab is published to the web as CSV, and the link is in `src/config.js`. The site reads these columns: First Name, Last Name, Current Role, Year, UofT Email, LinkedIn, Discord. The headings must match exactly. Everything on that tab is public.
- **Files that the site links to.** The constitution and the locker and merch forms are links in `src/data/saved.js`. They work only while the files stay shared.

**What the site does not need**

- **Page content.** It is in `src/data/saved.js`. The code can also read it from Drive sheets, but that is switched off because `ALL_YEARS_SHEET_ID` is empty.
- **Photos.** The site uses the copies in `public/imgs`. The originals are in the club's shared drive: event photos in `Event Photos`, old team photos in `2T6-2T7/Archived Photos`.

## Packages

| Package | What it is for |
|---|---|
| `react`, `react-dom` | Build the pages |
| `react-router-dom` | Page addresses, such as `/events` |
| `@mui/material`, `@mui/icons-material` | Buttons, cards, layout and icons |
| `@emotion/react`, `@emotion/styled` | Styling. MUI needs both |
| `papaparse` | Reads the team sheet |
| `qrcode.react`, `jsqr` | Draw the ticket's QR code, and scan it at the door |
| `react-scripts` | Create React App: runs, tests and builds the site. Not sent to visitors |
| `@testing-library/*` | Tests |
