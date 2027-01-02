# Visitors

Google Analytics counts who visits the site and what they do. It is free. Numbers are estimates: ad blockers hide some people, and one person on two devices counts as two.

## Set it up, once

No Google Cloud console is needed. Use an account the club will keep.

1. Open [analytics.google.com](https://analytics.google.com) and make an account and a property. Time zone Toronto, currency Canadian dollar.
2. Add a **Web** data stream for `https://ece.skule.ca`.
3. In the stream, open the settings of **Enhanced measurement**. Under Page views, Advanced, turn **off** "Page changes based on browser history events". Turn **off** Form interactions. **Never turn these on:** the first counts pages twice and could send the private codes in order links.
4. Under Admin, Data retention, choose 14 months.
5. Copy the **Measurement ID** (`G-...`) into `GA_ID` in `src/config.js` and publish. It is not a secret.
6. Visit the site and look at Reports, Realtime. Then add a second person under Admin, Access management.

To stop counting, empty `GA_ID` and publish.

## The weekly email

Google Analytics sends it, so there is no code to look after. Only an Administrator can set it up, and everyone who gets it needs access to the property (Admin, Access management, Viewer is enough).

1. Open Reports, then **Pages and screens**. Set the dates to the last 7 days.
2. Choose Share this report, then **Schedule Email**. Name it `Website: pages this week`, send it to the club inbox, every week, active for 12 months.
3. Do the same for **Events**, as `Website: checkout and puzzles this week`, and for **Traffic acquisition**, as `Website: where visitors came from`.

Each schedule stops after 12 months at most, or when the person who made it loses access. Renew them at [handover](handover.md).

## Find an answer

| Question | Where |
|---|---|
| How many people came, in any dates | Reports, with the dates at the top right |
| Which pages, and how long people stay on each | Reports, Pages and screens: Views and Average engagement time. `/puzzles` is the puzzles |
| Where people came from | Reports, Traffic acquisition |
| Which page they go to next | Explore, Path exploration |
| Almost-orders | Explore, Funnel exploration, with the steps below |
| Clicks on Discord, Instagram and other outside links | Reports, Events, `click` |

Time counts only while the page is on screen. Explore starts to fill about a day after setup.

**The checkout funnel:** `checkout_opened`, `checkout_details`, `checkout_payment`, `order_placed`. People who reach `checkout_payment` and not `order_placed` are the almost-orders. Filter by Page path to see one sale, such as `/buy/dinner-dance-2027`. An order placed is not yet paid: the order Sheet has the real numbers.

## What is counted

| Event | When |
|---|---|
| `checkout_opened`, `checkout_details`, `checkout_payment` | Each step of checkout is shown |
| `order_placed`, `order_failed`, `checkout_time_up` | How checkout ended. To see the `reason` of a failure in reports, add it under Admin, Custom definitions |
| `circuit_puzzle_started`, `coding_puzzle_started` | The first answer or typing of the day |
| `circuit_puzzle_solved`, `coding_puzzle_solved`, `coding_puzzle_gave_up` | How the puzzle ended |
| `page_crashed` | A visitor saw "Something went wrong" |

Order and ticket pages are not counted. Never send a name, an email, an order code or anything typed.
