// Which emails are owed, and what they say. No Google calls. The Sheet is the only record of what was sent:
// an order's Emails Sent cell and each line's Emailed At. Clearing one sends that email again.

// Tickets and receipts go first, so a flood of new orders cannot use up the day's quota before them.
const ORDER_OF = ['ticket', 'paid', 'void', 'refunded', 'reminder', 'balance', 'placed'];

const dollarsOf = (value) => `$${Number(value).toFixed(2)}`;
const timeOf = (value) => (value instanceof Date ? value.getTime() : Date.parse(value));

function emailsOwed(db, now) {
  const owed = [];
  db.Orders.filter((o) => String(o.Code) && String(o.Email)).forEach((order) => {
    const status = String(order.Status).toLowerCase();
    const sent = String(order['Emails Sent'] || '').split(' ');
    const lines = db.Lines.filter((l) => String(l.Order) === String(order.Code));
    const payments = db.Payments.filter((p) => String(p['Order Code']) === String(order.Code));
    const paid = payments.filter((p) => p.Result === 'partial').reduce((sum, p) => sum + Math.round(Number(p.Amount) * 100), 0) / 100;
    const sale = db.Sales.find((s) => String(s.Slug) === String(order.Sale));
    const add = (kind, marks, line) => owed.push({ kind, marks, line, order, lines, paid, saleName: String(sale ? sale.Name : order.Sale) });
    const once = (kind) => { if (!sent.includes(kind)) add(kind, [kind]); };
    if (status === 'waiting') {
      once('placed');
      const created = timeOf(order.Created);
      const balance = `balance:${Math.round(paid * 100)}`;
      // The reminder goes halfway to the deadline, and is the only email that states it.
      const due = now.getTime() >= created + (timeOf(order.Deadline) - created) / 2;
      const flagged = payments.some((p) => String(p.Result).startsWith('flagged'));
      if (due && !flagged && !sent.includes('reminder') && sent.includes('placed')) add('reminder', paid ? ['reminder', balance] : ['reminder']);
      else if (paid && sent.includes('reminder') && !sent.includes(balance)) add('balance', [balance]);
    }
    if (status === 'paid') {
      if (String(order.Kind).toLowerCase() !== 'merch') lines.filter((l) => l.Token && !l['Emailed At']).forEach((l) => add('ticket', [], l));
      once('paid');
    }
    if (status === 'void') once('void');
    if (status === 'refunded') once('refunded');
  });
  return owed.sort((a, b) => ORDER_OF.indexOf(a.kind) - ORDER_OF.indexOf(b.kind));
}

const deadlineText = (value) => new Date(timeOf(value)).toLocaleString('en-US', {
  weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto',
});

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Subject, words and the one link for each kind.
const WORDS = {
  placed: ({ order, saleName, payTo, site }) => [`Your ${saleName} order ${order.Code}`, [
    `We have your order. It is not paid yet.`,
    `Send ${dollarsOf(order.Total)} by e-transfer to ${payTo}, in one transfer, with this message: ${order.Code} ${order.Name}`,
  ], 'See your order', `${site}/order#${order.Token}`],
  reminder: ({ order, saleName, payTo, site, paid }) => [`Reminder: ${saleName} order ${order.Code} is not paid`, [
    paid ? `We have received ${dollarsOf(paid)}. Send the remaining ${dollarsOf(order.Total - paid)} to ${payTo}.`
      : `Send ${dollarsOf(order.Total)} by e-transfer to ${payTo}.`,
    `Use this message: ${order.Code} ${order.Name}`,
    `Pay by ${deadlineText(order.Deadline)} (Toronto time), or the order is cancelled.`,
    ...(paid ? ['If it is cancelled, email us to get back what you sent.'] : []),
  ], 'See your order', `${site}/order#${order.Token}`],
  balance: ({ order, saleName, payTo, site, paid }) => [`${saleName} order ${order.Code}: ${dollarsOf(order.Total - paid)} left to pay`, [
    `We have received ${dollarsOf(paid)}. Send the remaining ${dollarsOf(order.Total - paid)} to ${payTo}.`,
    `Use this message: ${order.Code} ${order.Name}`,
  ], 'See your order', `${site}/order#${order.Token}`],
  ticket: ({ line, saleName, site }) => [`Your ticket for ${saleName}`, [
    `${line.Person}, here is your ticket: ${line.Item}${line.Option ? `, ${line.Option}` : ''}.`,
    'Show its QR code at the door, with your TCard or photo ID.',
  ], 'Open your ticket', `${site}/ticket#${line.Token}`],
  paid: ({ order, saleName, site }) => {
    const merch = String(order.Kind).toLowerCase() === 'merch';
    return [`Paid: ${saleName} order ${order.Code}`, [
      `We have received your payment of ${dollarsOf(order.Total)}.`,
      merch ? 'Show the pickup code below, with your ID, when you collect your order.' : 'Each ticket is emailed to its holder.',
    ], merch ? 'Open your pickup code' : 'See your order', `${site}/${merch ? 'ticket' : 'order'}#${order.Token}`];
  },
  void: ({ order, saleName, site }) => [`Cancelled: ${saleName} order ${order.Code}`, [
    'We did not receive your payment in time, so the order is cancelled.',
    'If you did send money, email us with your order code and we will sort it out.',
  ], 'See your order', `${site}/order#${order.Token}`],
  refunded: ({ order, saleName, site }) => [`Refunded: ${saleName} order ${order.Code}`, [
    'This order has been refunded. Its tickets or items are no longer valid.',
  ], 'See your order', `${site}/order#${order.Token}`],
};

// `body` is the plain text, `html` the same words with one button.
function emailText(email, site, payTo) {
  const [subject, paragraphs, button, link] = WORDS[email.kind](Object.assign({ site, payTo }, email));
  const help = `Need help? Email ${payTo} and include your order code.`;
  const to = String((email.kind === 'ticket' && email.line.Email) || email.order.Email);
  const html = [
    '<div style="font-family:Arial,sans-serif;color:#152a51;line-height:1.5;max-width:480px">',
    ...paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`),
    `<p><a href="${escapeHtml(link)}" style="display:inline-block;background:#0b4fd6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">${button}</a></p>`,
    `<p style="font-size:13px">ECE Club, University of Toronto<br>${escapeHtml(help)}</p></div>`,
  ].join('');
  return { to, subject, html, body: `${paragraphs.join('\n\n')}\n\n${button}: ${link}\n\n${help}\n` };
}

if (typeof module !== 'undefined') module.exports = { emailsOwed, emailText };
