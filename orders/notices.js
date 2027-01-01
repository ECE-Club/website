// Interac notices, overdue orders and the daily note. No Google calls: plain values in, plain changes out.
// A mail is { id, date, from, subject, text, auth }, where `auth` lists its Authentication-Results headers in order.

const INTERAC = 'payments.interac.ca';
const VOID_AFTER_MS = 2 * 3600 * 1000;
const HOLDS_MS = 48 * 3600 * 1000;

// Every field from the plain text, or null. Nothing is guessed.
function readNotice(mail) {
  const text = String(mail.text).replace(/\r/g, '');
  // The last line that starts with the label: the buyer's message comes before the bank's own fields.
  const field = (label) => {
    const found = text.match(new RegExp(`^[ \\t]*${label}:[ \\t]*\\S.*$`, 'gm'));
    const line = found ? found.pop() : ':';
    return line.slice(line.indexOf(':') + 1).trim();
  };
  const dollars = (value) => {
    const found = /\$([\d,]+\.\d{2})/.exec(value);
    return found ? Number(found[1].replace(/,/g, '')) : null;
  };
  const reference = field('Reference Number');
  const sender = field('Sent From');
  const amount = dollars(field('Amount'));
  const deposited = /You've received .* deposited/.test(mail.subject);
  if (!deposited || !/^\w+$/.test(reference) || !sender || amount === null || amount !== dollars(mail.subject)) return null;
  const message = /^[ \t]*Message:([\s\S]*?)^[ \t]*Date:/m.exec(text);
  return { reference, sender, amount, message: message ? message[1].trim() : '' };
}

// Google writes its verdict in the first Authentication-Results header. Anything lower could be forged.
function isGenuine(mail) {
  const from = /<([^<>]+)>\s*$/.exec(mail.from) || [null, mail.from];
  if (String(from[1]).trim().toLowerCase().split('@')[1] !== INTERAC) return false;
  const verdict = String(mail.auth[0] || '').toLowerCase().split(';').map((part) => part.trim());
  const dmarc = verdict.find((part) => part.startsWith('dmarc=pass'));
  return verdict[0] === 'mx.google.com' && Boolean(dmarc) && dmarc.split(/\s+/).includes(`header.from=${INTERAC}`);
}

// New Payments rows for these mails. A reference already in the tab, typed or read, is not added again.
function noticeRows(db, mails) {
  const known = new Set(db.Payments.map((p) => String(p.Reference).trim()));
  const rows = [];
  mails.forEach((mail) => {
    const genuine = isGenuine(mail);
    const notice = genuine ? readNotice(mail) : null;
    // A refused or unreadable mail goes in under its Gmail ID, so it can never block a real reference.
    const reference = notice ? notice.reference : mail.id;
    if (known.has(reference)) return;
    known.add(reference);
    const result = notice ? '' : `flagged: ${genuine ? 'unreadable' : 'refused'}`;
    rows.push({
      tab: 'Payments',
      row: {
        Ready: true, Reference: reference, Method: 'e-transfer', Amount: notice ? notice.amount : '',
        Sender: notice ? notice.sender : '', Message: notice ? notice.message : '', Received: new Date(mail.date),
        'Approved Order': '', Result: result, 'Order Code': '', Note: '',
      },
    });
  });
  return rows;
}

const when = (value) => (value instanceof Date ? value.getTime() : Date.parse(value));
const open = (payment) => /^(flagged|unmatched)/.test(String(payment.Result));

// Whether the message or sender points at this order.
function concerns(payment, order) {
  const said = `${payment.Message || ''} ${payment.Sender || ''}`.toUpperCase();
  const names = String(order.Name).toUpperCase().split(/\s+/);
  return said.includes(String(order.Code).toUpperCase()) || names.every((name) => said.includes(name));
}

// A problem flagged on this order holds it until someone writes a Note. A guess by name or message, for 48 hours.
function holdsUp(payment, order, now) {
  if (!open(payment)) return false;
  if (String(payment['Order Code']) === String(order.Code)) return !String(payment.Note || '').trim();
  return now.getTime() - when(payment.Received) < HOLDS_MS && concerns(payment, order);
}

// Voids orders 2 hours past their deadline, if the inbox has been read past that time.
function toVoid(db, now, readUpTo) {
  const changes = [];
  db.Orders.filter((o) => String(o.Status).toLowerCase() === 'waiting' && String(o.Code) !== '').forEach((order) => {
    const end = when(order.Deadline) + VOID_AFTER_MS;
    // A blank deadline compares false, so such an order is never voided.
    if (!(now.getTime() > end && readUpTo > end)) return;
    // Stripe may still take the money: wait until it says the session is over.
    if (String(order['Card Session']).startsWith('cs_')) return;
    if (db.Payments.some((p) => holdsUp(p, order, now))) return;
    changes.push({ tab: 'Orders', where: { Code: order.Code, Status: order.Status }, set: { Status: 'void' } });
    db.Payments.filter((p) => p.Result === 'partial' && String(p['Order Code']) === String(order.Code)).forEach((p) => {
      changes.push({ tab: 'Payments', where: { Reference: p.Reference, Result: 'partial' }, set: { Result: 'flagged: void, refund due' } });
    });
  });
  return changes;
}

// Part payments of an order that will not go ahead, whether the script or a person ended it.
function refundsDue(db) {
  const key = (code) => String(code).trim().toLowerCase();
  return db.Payments.filter((p) => p.Result === 'partial').flatMap((p) => {
    const order = db.Orders.find((o) => key(o.Code) === key(p['Order Code']));
    const status = order ? String(order.Status).toLowerCase() : '';
    if (status !== 'void' && status !== 'refunded') return [];
    return [{ tab: 'Payments', where: { Reference: p.Reference, Result: 'partial' }, set: { Result: `flagged: ${status}, refund due` } }];
  });
}

// Rows that share a value which should belong to one, such as a code. Blanks do not count.
function repeatedIn(rows, column) {
  const groups = new Map();
  rows.forEach((row) => {
    const value = String(row[column] || '').trim().toLowerCase();
    if (value) groups.set(value, (groups.get(value) || []).concat(row));
  });
  return [...groups.values()].filter((group) => group.length > 1);
}

// What an exec needs to know each morning. Rows with a Note have been dealt with.
// `readTo` is how far the inbox has been read, or 0 before that is switched on.
function dailyNote(db, now, readTo) {
  const toronto = { timeZone: 'America/Toronto', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' };
  const behind = readTo && now.getTime() - readTo > VOID_AFTER_MS
    ? `Interac mail has not been read since ${new Date(readTo).toLocaleString('en-US', toronto)} (Toronto time).\n\n` : '';
  const problems = db.Payments.filter((p) => !String(p.Note || '').trim() && (open(p) || p.Result === 'duplicate, refund due')
    && (p.Result !== 'unmatched' || now.getTime() - when(p.Received) > HOLDS_MS));
  const waiting = new Set(db.Orders.filter((o) => String(o.Status).toLowerCase() === 'waiting').map((o) => String(o.Code).trim().toLowerCase()));
  const held = db.Lines.filter((l) => waiting.has(String(l.Order).trim().toLowerCase())).length;
  // Never the link itself: anyone holding it can use the ticket.
  const twice = repeatedIn(db.Orders, 'Code').map((orders) => `Code ${orders[0].Code} is used twice in Orders`)
    .concat(repeatedIn(db.Lines, 'Token').map((lines) => `One ticket link is on two lines: ${lines.map((l) => `${l.Order} ${l.Person}`).join(', ')}`));
  const list = problems.map((p) => `${p.Reference}: ${p.Result}`).concat(twice).join('\n');
  return `${behind}${list || 'Nothing needs you in Payments.'}\n\nSeats held and not paid: ${held}\n`;
}

if (typeof module !== 'undefined') module.exports = { readNotice, isGenuine, noticeRows, toVoid, refundsDue, repeatedIn, dailyNote };
