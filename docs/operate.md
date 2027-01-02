# Running the website

Everything a club member does to run the site, with no code. If a job is not here, the [guide index](#where-everything-else-is) at the end says where it is.

Nearly all of it is done in one Google Sheet, **ECE Club Website**, in the club's shared drive. The website reads it, so a change shows on [ece.skule.ca](https://ece.skule.ca) within about 2 minutes. There is nothing to publish.

## Three rules

1. **Never rename or delete a tab or a column heading.** The site finds everything by its heading.
2. **Do not type in the tabs that fill themselves:** RSVPs, Summary and Door.
3. **Nothing goes public until you set its Status.** Prepare a row for as long as you like as `draft`.

| Status | What visitors see |
|---|---|
| `draft` | Nothing |
| `announced` | The event, party or product is on the site. Nobody can RSVP or buy yet |
| `open` | The RSVP, Buy or Checkout button works |
| `paused` | Still on the site, but the button is off. Use it to stop in a hurry |

## The jobs

| I want to | Go to |
|---|---|
| Put an event on the site, and take RSVPs | [Events and RSVPs](#events-and-rsvps) |
| See who is coming, or check people in | [On the day](#on-the-day) |
| Sell merch | [Merch](#merch) |
| Open the Dinner Dance or Iron Ring | [Dinner Dance and Iron Ring](#dinner-dance-and-iron-ring) |
| Rent out lockers | [Lockers](#lockers) |
| Deal with a payment, refund or wrong name | [Orders guide](orders.md#everyday-jobs) |
| Change the team page, links or past events | [Changing content](content.md) |
| See how many people visit, and what they do | [Visitors](visitors.md) |
| Hand over to next year's team | [Yearly handover](handover.md) |

## Events and RSVPs

Add **one row to the Sales tab** for each event. It puts the event on the homepage and the Events page, and in the list of the [RSVP form](https://ece.skule.ca/rsvp).

| Column | What to write | Example |
|---|---|---|
| Slug | A short name for the address: small letters, numbers and dashes. Never used before, and never changed after | `pey-talk-jan-2027` |
| Name | The event's name | PEY Talk |
| Type | Choose one. Add a new one in the Types tab first | Event |
| Kind | `rsvp` | rsvp |
| Status | `announced` to show the event, `open` to take RSVPs | announced |
| Event Starts, Event Ends | Date and time, 24-hour clock | 2027-01-20 18:00 |
| Venue | The place | BA1120 |
| Details | What it is, in one or two sentences | Pizza is provided. |
| Capacity | The most people. Empty means no limit | 40 |
| Questions | Anything more to ask, with `;` between. Usually empty | Dietary restrictions |
| Image | A picture. See [Pictures](#pictures) | |

Leave the other columns empty. An RSVP needs no row in Items.

**RSVPs start only when you choose `open`.** Set it back to `announced` to stop them. They also stop when the event is full or over.

**The form asks everyone** for their first name, last name, UTORid, U of T email and student number. You do not need to add these. To offer choices for a question of your own, put them after a colon: `T-shirt size: S, M, L`.

**Two events at the same time:** open both. The form has a list, and each person chooses the event they are coming to. To send people straight to one, share `ece.skule.ca/rsvp/` followed by its Slug.

**To change an event,** edit its row. People who already have their email are not told, so write to them (their emails are in the RSVPs tab).

**After the event,** leave the row. The event moves to Past by itself. Add photos after the first picture in Image, with commas between.

**Keep the Events page right.** Once a week, check that every coming event has a row, and that cancelled ones are set to `draft`.

### Who is coming

The **RSVPs** tab has one line for each person: event, names, UTORid, email, student number and other answers. To see one event, choose **Data, Create filter view**, and filter the Event column. Use a filter view, not a normal filter, which changes what everyone sees.

These are personal details. Do not share the Sheet outside the club, and do not post the list.

- **Someone cancels:** find their Order code in the RSVPs tab, then find that code in Orders and set Status to `void`. Their place opens again and they get an email.
- **Wrong email:** correct Email in both Orders and Lines, then clear Emailed At in Lines. The QR code is sent again.

### On the day

Everyone gets a QR code by email. On each phone at the door, open `ece.skule.ca/ticket#door`, type the door code, and scan. Or find the name in the Lines tab and tick Admitted. The Door tab counts who has arrived.

Afterwards, press **Stop door check-in on this phone** on each phone, and change `DOOR_CODE` in the script's properties.

## Merch

1. **Sales:** add one row. Slug such as `hoodie-2027`, the product's Name, Type `Merch`, Kind `merch`, Status `draft`.
2. **Items:** add one row for each size. Sale is the Slug, Name is the product, Option is the size, then Price. Limit is how many you have of that size.
3. **Picture:** put it in Image. Several pictures get arrows. If the name is exactly the same as a product already on the Merch page, its pictures are kept and you can leave Image empty.
4. Set Status to `open`. The **Checkout** button on the [Merch page](https://ece.skule.ca/merch) turns on.

Until then the button is grey. A size that runs out shows as sold out by itself.

**Pickup is arranged by hand.** Buyers are told that the club will email them to set a time, in the ECE Club room or the Common Room (BA1120).

1. The daily email lists each paid order that still needs a pickup time, with the buyer's name and email.
2. Email the buyer from the club account and agree on a time and room.
3. Write it in the order's **Note** in Orders, such as `Tuesday 3 PM, Common Room`. The order then leaves the daily list.
4. When they come, check their ID and scan their QR code, or write the date in Collected At in Orders.

## Dinner Dance and Iron Ring

Each page follows one row in Sales, found by its Slug: `dinner-dance-2027` or `iron-ring-2027`, with the year of the party. Once the row is `announced`, the date, time, place and prices on the page come from it.

1. **Sales:** fill in Event Starts, Event Ends, Venue and Capacity. Put anything else people should know in Details, such as `Doors at 7:45 PM.`
2. **Items:** one row for each kind of ticket, with its Price. What it includes goes in Details. A ticket with `19+` in its name can only be bought by people aged 19 or over, **but only if Questions in the Sales row has one that starts with `Age`**, such as `Age on the day of the event`. Without it, nobody's age is checked.
3. Set Status to `announced` to show it all with a grey button.
4. Put the day sales start in Opens, then set Status to `open`. The countdowns on the homepage and the party's page count to that day, then to the party, and the Buy button turns on by itself.

Discount and class rep codes are in the Discounts tab: see the [orders guide](orders.md#everyday-jobs).

**Every year:** make a new row with the new year in its Slug. On May 1 the pages move on to next year by themselves and say "to be announced" until that row exists.

## Lockers

The sale `lockers` stays forever, and the years change by themselves. Each paid order is given a free locker and its number is emailed.

- **See who has a locker:** the Lockers tab.
- **Keep one from being rented:** put a date in Blocked Until, or `yes` for as long as it says so.
- **Before September:** cut the locks that are left. A locker with an old date in Blocked Until is rented out again.

## Pictures

Put the picture in the club's shared drive. Open **Share**, set General access to **Anyone with the link**, and copy the link into Image. For several, put a comma between the links. Only post photos of people who agreed to it.

## Nothing is sold in summer

From April 29 to September 2 every sale and RSVP is off, and they come back by themselves on September 3. For one in that time, give its row an Opens date inside the break.

## Each morning

The script emails the club what needs a person, then one line for each open event and sale. **No email means the script has stopped:** see [When something goes wrong](orders.md#when-something-goes-wrong).

## When it does not show on the site

| What you see | Look at |
|---|---|
| The event is not on the site | Status is `draft`, or Event Starts is empty or not a date |
| The event is there with no RSVP button | Status is not `open`, Opens is in the future, or it is summer |
| "Sales are paused" | A date in Opens or Closes cannot be read. Write it as `2027-01-20 18:00` |
| "Full" too early | Capacity must be only a number: `40`, not `40 people` |
| A size or ticket is missing | Its Price is empty or not a number, or Sale is not exactly the Slug |
| The party page does not change | The Slug must be exactly `dinner-dance-` or `iron-ring-` and the year |
| The picture does not show | Its link is not shared with anyone who has it |
| Nothing changes at all | Wait 2 minutes, then reload |

## Where everything else is

- [orders.md](orders.md): payments, refunds, emails, backups, the door, and setting up the script
- [content.md](content.md): the team page, links, past events and puzzles
- [handover.md](handover.md): what to do each May, and how publishing works
- [README](../README.md): for people who change the code
