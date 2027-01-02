# ECE Club website

The site at [ece.skule.ca](https://ece.skule.ca). It is a React app that is built into plain files. Events, RSVPs, tickets, merch and lockers run from a Google Sheet, through a Google Apps Script in the club's account ([orders](orders)). There is no server, database or login of our own.

- **Running the site?** Start with [Running the website](docs/operate.md): events, RSVPs, merch, parties and lockers, all from the Sheet, with no code.
- **Payments, refunds and the door?** See the [orders guide](docs/orders.md).
- **Changing the team, articles, links or other words?** See [Changing content](docs/content.md). You can do it on GitHub, without installing anything.
- **New team taking over?** Start with the [yearly handover](docs/handover.md).
- **Want to know how it all works, or to change any part by hand?** Read [How each system works](#how-each-system-works) and [Change each part by hand](#change-each-part-by-hand) below. Every step uses only a browser, or a terminal and a text editor. No AI tool is needed.

## Run it on your computer

This works the same on Windows, Mac and Linux. Everything the project needs is in this repository.

1. Install [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22, the version in [.nvmrc](.nvmrc). GitHub uses the same one.
2. Open a terminal. On Windows, use Git Bash, which comes with Git.
3. Run:

```
git clone https://github.com/ECE-Club/website.git
cd website
npm ci
npm start
```

The site opens at http://localhost:3000 and reloads as you edit. You need no passwords or keys.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact package versions in `package-lock.json`. Run it again when that file changes |
| `npm start` | Runs the site on your computer |
| `npm test` | Runs the tests again each time you save |
| `npm run check` | Runs the same tests and build as GitHub. Do this before you ask for a review |
| `npm run build` | Writes the finished site to `build/`. Git ignores that folder |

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

## What a visitor's browser uses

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

## How each system works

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

| Script file | What it does |
|---|---|
| [main.js](orders/main.js) | Answers the website, and runs every minute |
| [engine.js](orders/engine.js) | The rules: prices, room, matching payments, check-in. Uses no Google service, so it can be tested anywhere |
| [lockers.js](orders/lockers.js) | Which lockers are free, and for which semester |
| [inbox.js](orders/inbox.js), [notices.js](orders/notices.js) | Read Interac mail, the daily email, the backup |
| [emails.js](orders/emails.js), [send.js](orders/send.js), [calendar.js](orders/calendar.js) | What each email says, and sending it |
| [stripe.js](orders/stripe.js), [cards.js](orders/cards.js) | Card payments, switched off until there is a key |
| [sheet.js](orders/sheet.js), [setup.js](orders/setup.js) | Read, write and build the tabs |

**Tabs**

| Tab | Who writes it |
|---|---|
| Types, Sales, Items, Discounts | People |
| Lockers | People. Rented By is a formula |
| Orders, Lines, Payments | The script and people. Sale and Status in Lines, and Sale in Payments, are formulas |
| Summary, RSVPs, Door | Formulas. Only the sale in Door's B1 is chosen by a person |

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

## Change each part by hand

| I want to change | Where | Goes live |
|---|---|---|
| Events, RSVPs, merch, parties, lockers, prices, discount codes | The order Sheet: [Running the website](docs/operate.md) | In about 2 minutes |
| Team names and roles | The team Sheet: [Changing content](docs/content.md#change-the-team-page) | In a few minutes |
| Words, links, photos, puzzles | [src/data](src/data) and [public/imgs](public/imgs): [Changing content](docs/content.md) | After a merge |
| A page's look or behaviour | [src/pages](src/pages), [src/components](src/components) | After a merge |
| Order rules, emails, timers | [orders](orders) | After the script is deployed, see below |
| Security and caching rules | [public/.htaccess](public/.htaccess) | After a merge |
| Keys and the door code | Script Properties, see below | At once |

### The website's code

1. `git switch main`, `git pull`, then `git switch -c my-change`.
2. `npm ci`, then `npm start`. Edit, and look at the page at http://localhost:3000.
3. `npm run check`. It must pass.
4. `git add -A`, `git commit -m "What changed"`, `git push -u origin my-change`.
5. Open the pull request that GitHub offers, and follow [Step by step](#step-by-step).

Started on your computer, the site talks to the **live** order script. Do not place test orders from it. To try ordering, put the test script's address in `ORDERS_URL` in [src/config.js](src/config.js), and do not commit that.

### The order script

Merging does **not** update the script. Do this after the merge, signed in as the club account. First with the **test** script, then again with the **live** one.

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

### Packages

Each month Dependabot opens a pull request with small updates. If its check is green, look at the site on that branch and merge it. By hand:

1. `npm outdated` shows what is old, and `npm audit --omit=dev` shows known problems in what visitors get.
2. `npm update`, or `npm audit fix`. Never add `--force`: it breaks `react-scripts`.
3. `npm run check`, then a pull request with both `package.json` and `package-lock.json`.

A plain `npm audit` lists many problems in `react-scripts`. They are in tools that run only while building, not on the site.

### A new outside service

Browsers block anything that is not on the list in [public/.htaccess](public/.htaccess). Add the service's address to the right part of `Content-Security-Policy`: `script-src`, `connect-src`, `img-src`, `font-src` or `frame-src`. These rules are not used by `npm start`, so check the live page's console (F12) after publishing.

## Check that it is healthy

| When | Look at |
|---|---|
| Every morning | The daily email came. It lists payments, emails and backups that need someone. **No email means the script has stopped** |
| At once | An email called "Payments are not being read": open Executions at script.google.com |
| After a release | [version.txt](https://ece.skule.ca/version.txt), and no warning in the Publish run |
| Before a big sale | Status is `open`, Opens is right, Capacity is a number, and the sale's page shows the right price |
| Each month | The Dependabot pull request, and who has access to the Sheet and this repository |

## Security and its limits

- This repository is public, and its history keeps everything ever committed. If a key is ever committed, replace the key. Deleting the line is not enough.
- The order Sheet holds names, emails and student numbers. Anyone who can edit it can change any order, so keep that list short.
- Fake orders can hold seats until their deadline. Each needs its own security check, and one email can have 2 unpaid orders. What to do: [Under attack](docs/orders.md#everyday-jobs).
- Google runs at most 30 copies of the script at once. In a rush, people wait or see "We are very busy". The site tries again for them.
- The number left and the capacity of a sale can be read by anyone who looks at the script's answers.

## Outside services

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

## Google Drive

**What the site needs**

- **The team sheet.** Its website tab is published to the web as CSV, and the link is in `src/config.js`. The site reads these columns: First Name, Last Name, Current Role, Year, UofT Email, LinkedIn, Discord. The headings must match exactly. Everything on that tab is public.
- **Files that the site links to.** The constitution, an article and the locker and merch forms are links in `src/data/saved.js`. They work only while the files stay shared.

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

## What changes by itself

- **Puzzles:** new ones appear at 4 am Toronto time. The circuit is made from the date. The coding problem is the next one in `src/data/codingProblems.js`.
- **The order Sheet:** a change to an event, RSVP, party, product or locker appears within about 2 minutes.
- **Events:** they move from upcoming to past when they end, or after their last day if they have no end time.
- **Dinner Dance and Iron Ring:** after the date, the page thanks people for coming. On May 1 it moves on to next year.
- **Summer:** sales and RSVPs stop on April 29 and come back on September 3.
- **Team page:** edits to the published sheet appear without a release. Google can take a few minutes.

Everything else needs a pull request.

## Where things are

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

## Before you ask for a review

- Run `npm run check`.
- Look at your page at phone width (360 px) and laptop width (1280 px).
- This repository is public. Never commit passwords, private links or people's personal details.
