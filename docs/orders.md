# Orders and payments: guide for execs

To put an event, product or party on the site, start with [Running the website](operate.md). This guide is about orders, money and the script. The order Sheet is the database and the admin page. The website and a script write to it, and you can change it by hand. Never delete or rename a tab or a column heading. Use a filter view when you sort or filter, so that you do not move rows for everyone else. The Sheet's version history shows who changed what.

## Everyday jobs

- **Summer:** Nothing is sold from April 29 to September 2, and sales start again by themselves on September 3. To sell in summer, give the sale an Opens date inside that break.
- **Lockers:** One sale with the Slug `lockers` and Kind `locker` stays forever. It has three Items with the Options `Fall`, `Winter` and `Both`; the site turns them into the right years. Fall is sold until December 31 and Winter until April 28. Leave Opens and Closes empty. The **Lockers** tab lists every locker number and who has it. To keep one from being rented, put a date in Blocked Until (the last day it is taken), or `yes` until someone clears it. Each order is given a free locker, and the buyer sees its number once it is paid. Put `Student number; UTORid` in Questions; both are checked. To move someone, change the Item of their row in Lines, such as `Locker 16`. To cancel a rental, set the order's Status to `void`.
- **Every morning:** The club gets one email with what needs fixing, such as flagged payments with their sale and buyer, and a locker given out twice. Under it is one line for each open or paused sale: tickets, merch or lockers paid, held, left, still to collect, or free.
- **Summary tab:** One row for each sale of any kind, with what is paid, held, left and still to collect, and the money. It fills itself in, so do not type there.
- **RSVPs:** a sale of Kind `rsvp`, explained in [Running the website](operate.md#events-and-rsvps). Each RSVP is an order of $0 with one line, so cancelling, emails, the Door tab and the Summary tab work as for tickets. In Summary, Paid is the number coming.
- **New sale:** Add one row to Sales and one row to Items for each item. Give the sale a short Slug such as `dinner-dance-2027`; its page is `/buy/<Slug>`. Price is the card price. A Capacity or Limit that is not a number counts as 0, and an item whose Price is not a number is hidden. A date in Opens or Closes without a time means the start of that day; one that cannot be read pauses the sale, and an unreadable Expires on a code counts as expired. An E-transfer Discount that is not a number counts as 0, and it never takes off more than the price. **Questions** are asked once for each ticket, separated by `;`. Put choices after a colon: `School year: 2T7, 2T8, Guest; Age on the day of the event; Dietary restrictions`. A choice called `Guest` means everyone else must give a U of T email. A question that starts with `Age` takes a number, and a ticket with `19+` in its name then needs 19 or over. Set Opens, or the page cannot tell when tickets have been on sale for 3 days. Beside the Buy button the site shows the real number of tickets sold, `Selling out fast` from day 3 once a quarter are taken, the percentage from 60%, and how many are left from 90%. Unpaid orders hold their tickets, so they count as taken but not as sold. Set Status to `announced` to show it on the site, and to `open` to sell. For a new kind of event, first add its name to Types, then run `setup` again from the script editor so its rows get a colour.
- **E-transfer arrived:** The script reads the Interac notice and adds the Payments row itself, usually within 2 minutes. To add one by hand (cash, or a notice it could not read), fill in the reference, amount, sender name and message, then tick Ready.
- **Part payment:** Result says `partial`. The order stays unpaid with the same deadline until the total arrives; the buyer's reminder states the balance. If it is cancelled, the row changes to `flagged: void, refund due`: send the money back by hand.
- **Overpaid:** The order is paid and the row says how much to send back.
- **Refused or unreadable:** `flagged: refused` means Google could not confirm the mail came from Interac. `flagged: unreadable` means it did but the layout was not understood, so enter the payment by hand. In both, the Reference is the Gmail message ID.
- **Overdue orders** are cancelled by the script 2 hours after the deadline, once it has read the inbox past that time. A flagged payment for the order holds it until you write a Note on that payment. Part payments of a cancelled or refunded order are flagged `refund due`, also when you set the status by hand.
- **Flagged, unmatched or duplicate:** Check the notice. To accept the payment, put the order's code in Approved Order, write the reason in Note and clear Result. A duplicate means the money must be sent back; write that in Note when it is done.
- **Order total:** `flagged: order total` means the order's Total is blank or not a number. Fix Total and clear Result, or put the code in Approved Order.
- **Used twice:** Give every order its own Code and every line its own Token. Until then, nothing is emailed for a repeated code and no ticket for a repeated token; the daily email names them.
- **Formula columns:** Sale and Status in Lines, Sale in Payments and Rented By in Lockers are formulas, and so is the whole RSVPs tab. Do not type in them (Sheets warns you).
- **Cash or sponsor:** Place the order on the website, then add a Payments row with a new reference such as `CASH-1` (never reuse a number) and put the order's code in Approved Order. For a free ticket, use a 100% discount code.
- **Discount code:** Add a row to Discounts and give the code out yourself. Sale is required. Leave Item empty to take the amount off the order once, write an item's name to take it off each of that item, or write `all` to take it off every item. Off is a number of dollars or a percentage such as `100%`. Limit is the number of orders that may use it. Make a code that gives a free ticket long and random, such as 12 characters, and always give it a Limit.
- **Wrong name on a ticket:** Change Person in Lines and write the reason in the order's Note.
- **Host missing:** A guest can buy before their host does. Filter the guest orders and look for the host's name or email in Lines.
- **Size exchange:** If the new size is not sold out, change Option in Lines. The old size goes back on sale by itself.
- **More time to pay:** Change Deadline. Overdue orders show in red.
- **Cancel:** Check the bank first, then set Status to `void`.
- **Refund:** Send the money back first, then set Status to `refunded`.
- **Song requests:** The form on the Dinner Dance page adds a row to Songs. Set Playlist to `yes` or `no`, then filter on `yes` for the playlist. Rows can be deleted at any time. Clear the tab, except its headings, before the next Dinner Dance.
- **Under attack:** Set the sale's Status to `paused`, filter the waiting orders and set the fake ones to `void`. If it goes on, sell through a Google Form or Zeffy.

## Working by hand, with the script off

The Sheet alone is enough to sell, confirm and admit people.

- **Order:** Set the sale to `paused`. Type one row in Orders (Code such as `M-001`, never reused, Sale, Name, Email, Total and Status) and one row per person in Lines (Order, which is the code, Item, Price, Person and Email). The script fills in the rest when it is back.
- **Payment:** Find it in Gmail, set the order's Status to `paid` and fill Paid Reference, so the script knows it is the same payment later. Add it to Payments when you have time, so the totals still match the bank.
- **Ticket:** Email the person from the club Gmail to say they are on the list.
- **Door:** Open the event's filter view on Lines, find the name, check their ID and tick Admitted. To undo a tick on purpose, clear both Admitted and Used At. A row with a time but no tick shows in red and is still refused.
- **Merch pickup:** Email the buyer to set a time and write it in the order's Note. When they come, check ID and type the date in Collected At.

The Door tab shows the numbers paid, admitted and still to come for the sale picked in cell B1. Do not tick anything there, because its rows move.

## Emails

The script emails the buyer when an order is placed, halfway to the deadline if it is still unpaid and the deadline has not passed (the only place that states the time limit, and it shows any balance), when it is paid, cancelled or refunded, and emails each ticket to its holder. **Resend:** clear the order's Emails Sent cell, or the line's Emailed At. **Switch off:** run `stopEmails` in the script editor. **Switch on:** run `startEmails`, which first marks everything already due as sent so past buyers are not emailed. Do not switch on the live script until the ordering pages are on ece.skule.ca, because the emails link to them.

The emails show the event date, time and venue from the Sales columns **Event Starts**, **Event Ends** and **Venue**; an empty one, or one that is not a date, is left out. The design is `orders/email/card.mjml` ([MJML](https://mjml.io)); after changing it run `node orders/email/build.js`, then push.

Ticket emails, and the payment email for ticket orders, have an **Add to Google Calendar** link and an `event.ics` file for Apple and Outlook. The entry holds the guest's name, ticket type, order code and ticket link.

## When something goes wrong

Everything is fixed in the Sheet; the script picks it up within a minute or two.

| Case | What to do |
|---|---|
| Email not received | Check the address, then clear the line's **Emailed At** (tickets) or the order's **Emails Sent** (everything else). It is sent again |
| Wrong name or email on a ticket | Edit **Person** or **Email** on the line, then clear **Emailed At** |
| Ticket link shared or posted | Clear the line's **Token** and **Emailed At**. A new ticket is sent and the old link stops working |
| Event time or venue changed | Edit **Event Starts**, **Event Ends** or **Venue**, then clear **Emailed At** on that sale's lines. Opening the new event file updates the calendar entry; a Google link adds a second one, so say which to delete |
| Paid by cash, or the notice was not read | Add a Payments row and tick Ready |
| Paid with the wrong message or amount | Put the order code in the payment's **Approved Order** |
| Let someone in again | Clear both **Admitted** and **Used At** |
| Phone or signal fails at the door | Find the name in the Lines filter view, check ID, tick **Admitted** |
| Script stopped | Sell, confirm and admit from the Sheet; it catches up when it is back |

## Card payments (off until set up)

The button **Pay by card** shows when Script Properties holds `STRIPE_KEY` and the sale's **Card** cell says `yes`. The key is a restricted key that can only use Checkout Sessions; paste it in yourself and nowhere else. There is no webhook: every minute the script asks Stripe about open sessions (Orders **Card Session**, `cs_...`; `done:` once over). A paid one appears in Payments as method `card`. An order is not cancelled while its card session is open. Refund in Stripe's dashboard, then set the order's Status to `refunded`. Write `yes` only once the key is in, because the order email goes by the cell. **Switch off:** clear **Card**, delete `STRIPE_KEY`, and clear any `cs_` cell still waiting.

## Daily check, backups and restoring

Each morning the script emails the club address a list of payments that need someone (duplicates to send back included), and the number of seats held and not paid. If Interac mail has not been read for over 2 hours, its first line says so: open the Executions page. Meanwhile payments typed by hand, card payments and emails carry on, and no order is cancelled. It also says when a backup failed or emails are stuck. If the inbox has not been read for 30 minutes, a separate email called "Payments are not being read" comes at once, and again every 6 hours. **No email means the script has stopped:** open its Executions page at script.google.com, signed in as the club. It also copies the Sheet into a "backups" folder beside it and keeps the newest 14. Other files in that folder are left alone.

To restore: pause the sales, open the copy you want, and paste each tab's rows back into the live Sheet, keeping the same Sheet so its ID does not change. Check Payments against the bank statement for anything after the copy was made.

## Setting it up

Do every step in the club Google account. There are two copies of the script and Sheet, **test** and **live**, and you do these steps once for each. Try every change on test first.

1. **Sheet and script.** Make an empty Google Sheet called "Orders" in the club's shared drive, and a standalone Apps Script project at script.google.com. Do not attach the script to the Sheet, because anyone who can edit the Sheet could then act as the club. Turn on the Apps Script API at script.google.com/home/usersettings. On your computer run `npx @google/clasp login`, put a `.clasp.json` file containing `{"scriptId":"<the script's ID>"}` in the `orders` folder (git ignores it), and run `npx @google/clasp push` from that folder. Run `npx @google/clasp logout` when you are done.
2. **Captcha keys.** At dash.cloudflare.com, signed up with the club address, open Turnstile and add a widget for `ece.skule.ca` in Managed mode. No card is needed and the domain does not move. The site key goes in `src/config.js`. The secret key goes only in Script Properties. The test copy uses Cloudflare's published test keys: https://developers.cloudflare.com/turnstile/troubleshooting/testing/
3. **Script Properties.** In the script's Project Settings add `SHEET_ID` (from the Sheet's address), `DOOR_CODE` (20 random characters, changed for each event) and `CAPTCHA_SECRET`. Never put these in the repository. If the door code or the secret is missing, the script refuses instead of letting people through.
4. **Setup and trigger.** In the editor choose the function `setup` and press Run, then allow the permissions it asks for. It builds the tabs, dropdowns, checkboxes, the Door tab and the every-minute trigger, and it is safe to run again. On an older Sheet it adds missing headings after the last column, except on Lines, where it stops and names the missing one. Check under Triggers that `everyMinute` is listed once.
5. **Deploy.** Choose Deploy, then New deployment, then Web app, run as the club account, access "Anyone". Put the web address in `ORDERS_URL` in `src/config.js`. Later releases are automatic and keep the address: see "The order script" in the [README](../README.md#the-order-script).
6. **Payments reading and daily jobs.** Run `authorize` once and allow every permission, then run `startJobs`. Script Property `READ_UP_TO` then holds how far the inbox has been read.

**Filter views (by hand, once per event).** On the Lines tab choose Data, then Create filter view. Name it after the event, show only that Sale and the Status `paid`, sort by Person, and save it. This is where people tick Admitted.

Also turn on two-step sign-in for the club account, keep the number of people who can use it small, and make sure the club holds the recovery details.

## Scanning at the door

On each door phone open `ece.skule.ca/ticket#door`, enter the door code once, and tap **Scan tickets**. Allow the camera. The first ticket asks whether its event is the one you are checking in; after that the phone stops tickets for any other event. After each person tap **Scan next ticket**. Nothing is installed and no server is involved, but the phone needs signal to check a ticket. If the camera will not start, the phone's own camera app opens the same check-in. With no signal, use the Sheet (Door tab and the Lines filter view).
