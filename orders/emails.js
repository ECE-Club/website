// Which emails are owed, and what they say. No Google calls. The Sheet is the only record of what was sent:
// an order's Emails Sent cell and each line's Emailed At. Clearing one sends that email again.

// Tickets and receipts go first, so a flood of new orders cannot use up the day's quota before them.
if (typeof require !== 'undefined' && typeof LAYOUT === 'undefined') globalThis.LAYOUT = require('./layout.js').LAYOUT;

if (typeof require !== 'undefined' && typeof eventEntry === 'undefined') Object.assign(globalThis, require('./calendar.js'));

if (typeof require !== 'undefined' && typeof repeatedIn === 'undefined') Object.assign(globalThis, require('./notices.js'));

const ORDER_OF = ['ticket', 'paid', 'void', 'refunded', 'reminder', 'balance', 'placed'];

const dollarsOf = (value) => `$${Number(value).toFixed(2)}`;
const timeOf = (value) => (value instanceof Date ? value.getTime() : Date.parse(value));
// As the engine joins Lines to Orders, so rows typed by hand are found.
const sameCode = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

const isRsvpOrder = (order) => String(order.Kind).toLowerCase() === 'rsvp';
const isTicketOrder = (order) => !['merch', 'locker'].includes(String(order.Kind).toLowerCase());

function emailsOwed(db, now) {
  const owed = [];
  // A code or ticket link used twice could send one person's order to another. dailyNote lists them.
  const twice = new Set([...repeatedIn(db.Orders, 'Code'), ...repeatedIn(db.Lines, 'Token')].flat());
  db.Orders.filter((o) => String(o.Code) && String(o.Email) && !twice.has(o)).forEach((order) => {
    const status = String(order.Status).toLowerCase();
    const sent = String(order['Emails Sent'] || '').split(' ');
    const lines = db.Lines.filter((l) => sameCode(l.Order, order.Code));
    const payments = db.Payments.filter((p) => String(p['Order Code']) === String(order.Code));
    const paid = payments.filter((p) => p.Result === 'partial').reduce((sum, p) => sum + Math.round(Number(p.Amount) * 100), 0) / 100;
    const sale = db.Sales.find((s) => String(s.Slug) === String(order.Sale));
    // What was charged, when it was by card.
    const card = payments.find((p) => p.Method === 'card' && p.Result === 'approved');
    const add = (kind, marks, line) => owed.push({ charged: card ? Number(card.Amount) : Number(order.Total), kind, marks, line, order, lines, paid, sale, saleName: String(sale ? sale.Name : order.Sale) });
    const once = (kind) => { if (!sent.includes(kind)) add(kind, [kind]); };
    if (status === 'waiting') {
      once('placed');
      const created = timeOf(order.Created);
      const balance = `balance:${Math.round(paid * 100)}`;
      // The reminder goes halfway to the deadline, and is the only email that states it.
      const due = now.getTime() >= created + (timeOf(order.Deadline) - created) / 2;
      const flagged = payments.some((p) => String(p.Result).startsWith('flagged') && !String(p.Note || '').trim());
      const late = now.getTime() >= timeOf(order.Deadline);
      if (due && !late && !flagged && !sent.includes('reminder') && sent.includes('placed')) add('reminder', paid ? ['reminder', balance] : ['reminder']);
      else if (paid && sent.includes('reminder') && !sent.includes(balance)) add('balance', [balance]);
    }
    if (status === 'paid') {
      if (isTicketOrder(order)) lines.filter((l) => l.Token && !l['Emailed At'] && !twice.has(l)).forEach((l) => add('ticket', [], l));
      // Nothing was paid for an RSVP: the email with its QR code says it all.
      if (!isRsvpOrder(order)) once('paid');
    }
    if (status === 'void') once('void');
    if (status === 'refunded') once('refunded');
  });
  return owed.sort((a, b) => ORDER_OF.indexOf(a.kind) - ORDER_OF.indexOf(b.kind));
}

// Dates are shown as Toronto time.
const inToronto = (value, options) => new Date(timeOf(value)).toLocaleString('en-US', { timeZone: 'America/Toronto', ...options }).replace(/\u202f/g, ' ');
const deadlineText = (value) => inToronto(value, { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const clock = (value) => inToronto(value, { hour: 'numeric', minute: '2-digit' });

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// Marks the words to show bold and larger. Control characters, so nothing a buyer types can do it.
const key = (value) => `\u0001${value}\u0002`;
const marked = (html) => html.replace(/\u0001/g, '<strong style="font-size:17px">').replace(/\u0002/g, '</strong>');
const unmarked = (text) => text.replace(/[\u0001\u0002]/g, '');
const firstName = (name) => String(name).trim().split(/\s+/)[0];

const kindOfOrder = (order) => String(order.Kind).toLowerCase();
// The words for what was ordered
const thingsOf = (order) => ({ merch: 'items', locker: 'locker' }[kindOfOrder(order)] || 'tickets');

// Subject, headline, words and the one button for each kind.
const WORDS = {
  placed: ({ order, saleName, payTo, site, sale }) => [`Your ${saleName} order ${order.Code}`, `Almost there, ${firstName(order.Name)}!`, [
    `Thank you so much for your order. We are holding your ${thingsOf(order)} for you.`,
    `To confirm it, please send ${key(dollarsOf(order.Total))} by e-transfer to ${key(payTo)}, in one transfer, with this message: ${key(`${order.Code} ${order.Name}`)}`,
    ...(sale && String(sale.Card).toLowerCase() === 'yes' ? [`You can also pay ${dollarsOf(order['Card Total'])} by card on your order page.`] : []),
  ], 'See your order', `${site}/order#${order.Token}`],
  reminder: ({ order, saleName, payTo, site, paid }) => [`A friendly reminder about your ${saleName} order ${order.Code}`, 'A friendly reminder', [
    `Hi ${firstName(order.Name)}, we would hate for you to miss out.`,
    paid ? `We have received ${key(dollarsOf(paid))}, thank you. Please send the remaining ${key(dollarsOf(order.Total - paid))} to ${key(payTo)}.`
      : `Please send ${key(dollarsOf(order.Total))} by e-transfer to ${key(payTo)}.`,
    `Use this message: ${key(`${order.Code} ${order.Name}`)}`,
    ...(kindOfOrder(order) === 'locker' ? ['You get your locker number as soon as your payment arrives.'] : []),
    `Please pay by ${key(`${deadlineText(order.Deadline)} (Toronto time)`)}, or the order is cancelled.`,
    ...(paid ? ['If it is cancelled, email us your order code and we will sort it out together.'] : []),
  ], 'See your order', `${site}/order#${order.Token}`],
  balance: ({ order, saleName, payTo, site, paid }) => [`${saleName} order ${order.Code}: ${dollarsOf(order.Total - paid)} left to pay`, 'Just a little more to go', [
    `Thank you, ${firstName(order.Name)}. We have received ${key(dollarsOf(paid))}.`,
    `Whenever you are ready, please send the remaining ${key(dollarsOf(order.Total - paid))} to ${key(payTo)} with this message: ${key(`${order.Code} ${order.Name}`)}`,
  ], 'See your order', `${site}/order#${order.Token}`],
  ticket: ({ order, line, saleName, site }) => (isRsvpOrder(order) ? [`You are on the list: ${saleName}`, 'You are on the list!', [
    `Hi ${firstName(line.Person)}, thank you for your RSVP. We look forward to seeing you!`,
    'Please have your QR code open when you arrive, and bring your TCard.',
    'If you can no longer come, email us so that someone else can have your place.',
  ], 'Open your QR code', `${site}/ticket#${line.Token}`] : [`Your ticket for ${saleName}`, 'Your ticket is here', [
    `Hi ${firstName(line.Person)}, we are so happy you are coming!`,
    'Please have your QR code open at the door, and bring your TCard or photo ID.',
  ], 'Open your ticket', `${site}/ticket#${line.Token}`]),
  paid: ({ order, lines, saleName, site }) => {
    if (kindOfOrder(order) === 'locker') {
      const [line] = lines;
      return [`Your locker number: ${line.Item}`, `You have ${line.Item}!`, [
        `Hi ${firstName(order.Name)}, we have received your payment. Thank you!`,
        `${key(line.Item)} in the ECE Common Room (BA1120) is yours for ${key(line.Option)}. Please use only this locker.`,
        'Bring your own lock, and keep the combination or key safe: we do not have a copy. Please empty the locker and take your lock off when your rental ends.',
      ], 'See your locker', `${site}/order#${order.Token}`];
    }
    const merch = kindOfOrder(order) === 'merch';
    return [`Paid: ${saleName} order ${order.Code}`, merch ? 'Thank you, it is yours!' : 'You are in!', [
      `Hi ${firstName(order.Name)}, we have received your payment. Thank you!`,
      merch ? `We will email you soon to set a pickup time, in the ${key('ECE Club room or the Common Room (BA1120)')}. When you come, bring your ID and open your pickup code below.` : 'Each ticket is on its way by email to its holder. We cannot wait to see you.',
    ], merch ? 'Open your pickup code' : 'See your order', `${site}/${merch ? 'ticket' : 'order'}#${order.Token}`];
  },
  void: ({ order, saleName, site }) => (isRsvpOrder(order) ? [`Cancelled: your RSVP for ${saleName}`, 'Your RSVP is cancelled', [
    `Hi ${firstName(order.Name)}, your RSVP for ${saleName} was cancelled and your QR code no longer works.`,
    'If this is a surprise, please email us.',
  ], 'See all events', `${site}/events`] : [`Cancelled: ${saleName} order ${order.Code}`, 'We are sorry to miss you', [
    `Hi ${firstName(order.Name)}, we did not receive your payment in time, so the order was cancelled and your ${thingsOf(order)} went back on sale.`,
    'If you did send money, please do not worry: email us your order code and we will sort it out together.',
  ], 'See your order', `${site}/order#${order.Token}`]),
  refunded: ({ order, saleName, site }) => [`Refunded: ${saleName} order ${order.Code}`, 'Your refund', [
    `Hi ${firstName(order.Name)}, this order has been refunded, so your ${thingsOf(order)} ${thingsOf(order) === 'locker' ? 'is no longer yours. Please empty it and take your lock off' : 'are no longer valid'}.`,
    'We hope to see you again soon.',
  ], 'See your order', `${site}/order#${order.Token}`],
};

// What the order holds, such as 2 × Hoodie, M. A locker's number is left out until it is paid for.
function thingRows(order, lines) {
  if (kindOfOrder(order) === 'locker') {
    const paid = String(order.Status).toLowerCase() === 'paid';
    return lines.flatMap((l) => [['Locker', paid ? `${l.Item}, ECE Common Room (BA1120)` : 'You get the number once it is paid'], ['For', l.Option]]);
  }
  const counts = new Map();
  lines.forEach((l) => { const name = l.Option ? `${l.Item}, ${l.Option}` : l.Item; counts.set(name, (counts.get(name) || 0) + 1); });
  return counts.size ? [[kindOfOrder(order) === 'merch' ? 'Items' : 'Tickets', [...counts].map(([name, count]) => `${count} × ${name}`).join('; ')]] : [];
}

// The details table. Event rows appear once the sale has them filled in.
function detailRows({ kind, order, line, lines, sale, saleName, charged }) {
  const rows = [[isTicketOrder(order) ? 'Event' : 'Order', saleName]];
  const starts = sale && dateOf(sale['Event Starts']);
  if (starts) {
    const ends = dateOf(sale['Event Ends']);
    rows.push(['Date', inToronto(starts, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })]);
    rows.push(['Time', ends ? `${clock(starts)} to ${clock(ends)}` : clock(starts)]);
  }
  if (sale && sale.Venue) rows.push(['Venue', sale.Venue]);
  if (isRsvpOrder(order)) rows.push(['Name', order.Name]);
  else if (kind === 'ticket') rows.push(['Guest', line.Person], ['Ticket', line.Option ? `${line.Item}, ${line.Option}` : line.Item]);
  else rows.push(['Name', order.Name], ...thingRows(order, lines), ['Total', dollarsOf(charged === undefined ? order.Total : charged)]);
  return rows;
}

// What to send, set large, on the emails that ask for money.
const payBox = ({ kind, order, paid }, payTo) => (['placed', 'reminder', 'balance'].includes(kind) ? `<div style="background:#eaf2ff;border-left:5px solid #c39a35;border-radius:8px;padding:14px 18px;margin:6px 0;text-align:left">
<div style="font-size:12px;letter-spacing:2px;color:#4a5b7c">AMOUNT TO SEND</div>
<div style="font-size:36px;font-weight:bold;line-height:1.3">${dollarsOf(order.Total - (paid || 0))}</div>
<div style="font-size:15px">To <strong style="font-size:18px">${escapeHtml(payTo)}</strong></div>
<div style="font-size:15px">Message <strong style="font-size:18px">${escapeHtml(`${order.Code} ${order.Name}`)}</strong></div>
<div style="font-size:13px;color:#4a5b7c;margin-top:6px">Please send it in one e-transfer.</div></div>` : '');

const dateTile = (starts) => (dateOf(starts) ? `<div style="display:inline-block;text-align:center;border:1px solid #c5d3ea;border-top:5px solid #c39a35;border-radius:10px;padding:8px 24px;margin:6px 0">
<div style="font-size:42px;font-weight:bold;line-height:1.1">${inToronto(starts, { day: 'numeric' })}</div>
<div style="font-size:13px;font-weight:bold;letter-spacing:3px">${inToronto(starts, { month: 'long' }).toUpperCase()}</div></div>` : '');

// For a ticket, or a paid ticket order: the event, with that person's ticket or order in it.
function calendarFor({ kind, order, line, sale, saleName }, link) {
  const mine = kind === 'ticket';
  if (!mine && !(kind === 'paid' && isTicketOrder(order))) return null;
  return eventEntry({
    sale, saleName, link, uid: mine ? line.Token : order.Token,
    title: isRsvpOrder(order) ? `RSVP of ${order.Name}` : mine ? `Ticket for ${line.Person}: ${line.Item}${line.Option ? `, ${line.Option}` : ''}` : `Order for ${order.Name}`,
    lines: [`Order code ${order.Code}`, 'Bring your TCard or photo ID. Open the link for your QR code:'],
  });
}

// `body` is the plain text, `html` the same words set in the club's card (layout.js).
function emailText(email, site, payTo) {
  const [subject, title, paragraphs, button, link] = WORDS[email.kind](Object.assign({ site, payTo }, email));
  const help = `Need help? Email ${payTo} and include your order code.`;
  const to = String((email.kind === 'ticket' && email.line.Email) || email.order.Email);
  const rows = detailRows(email);
  const values = {
    site: escapeHtml(site), title: escapeHtml(title), link: escapeHtml(link), button, payTo: escapeHtml(payTo), code: escapeHtml(email.order.Code),
    // The box says where to send what, so the sentence with the message is left to the plain text.
    intro: paragraphs.filter((p) => !(payBox(email, payTo) && p.includes(key(`${email.order.Code} ${email.order.Name}`)))).map((p) => `<p style="margin:0 0 10px">${marked(escapeHtml(p))}</p>`).join('') + payBox(email, payTo),
    date: dateTile(email.sale && email.sale['Event Starts']),
    rows: rows.map(([name, value]) => `<tr><td style="color:#4a5b7c;width:30%;border-bottom:1px solid #eaf2ff">${name}</td><td style="border-bottom:1px solid #eaf2ff;font-weight:bold${['Date', 'Time', 'Total'].includes(name) ? ';font-size:16px' : ''}">${escapeHtml(value)}</td></tr>`).join(''),
  };
  const entry = calendarFor(email, link);
  values.calendar = entry ? `<a href="${escapeHtml(googleLink(entry))}" style="color:#0b4fd6;font-weight:bold">Add to Google Calendar</a><br /><span style="font-size:13px;color:#4a5b7c">Apple or Outlook: open the attached event file.</span>` : '';
  const html = LAYOUT.replace(/\{\{(\w+)\}\}/g, (all, key) => values[key]);
  const details = rows.map((row) => row.join(': ')).join('\n');
  const added = entry ? `Add to Google Calendar: ${googleLink(entry)}\n\n` : '';
  return { to, subject, html, ics: entry ? icsFile(entry, new Date()) : '', body: `${title}\n\n${unmarked(paragraphs.join('\n\n'))}\n\n${details}\n\n${button}: ${link}\n\n${added}${help}\n` };
}

if (typeof module !== 'undefined') module.exports = { emailsOwed, emailText };
