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

// A payment that may belong to this order and is still being sorted out.
function concerns(payment, order) {
  if (String(payment['Order Code']) === String(order.Code)) return true;
  const said = `${payment.Message || ''} ${payment.Sender || ''}`.toUpperCase();
  const names = String(order.Name).toUpperCase().split(/\s+/);
  return said.includes(String(order.Code).toUpperCase()) || names.every((name) => said.includes(name));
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
    const held = db.Payments.some((p) => open(p) && now.getTime() - when(p.Received) < HOLDS_MS && concerns(p, order));
    if (held) return;
    changes.push({ tab: 'Orders', where: { Code: order.Code, Status: order.Status }, set: { Status: 'void' } });
    db.Payments.filter((p) => p.Result === 'partial' && String(p['Order Code']) === String(order.Code)).forEach((p) => {
      changes.push({ tab: 'Payments', where: { Reference: p.Reference, Result: 'partial' }, set: { Result: 'flagged: void, refund due' } });
    });
  });
  return changes;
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
  const list = problems.map((p) => `${p.Reference}: ${p.Result}`).join('\n');
  return `${behind}${list || 'Nothing needs you in Payments.'}\n\nSeats held and not paid: ${held}\n`;
}

if (typeof module !== 'undefined') module.exports = { readNotice, isGenuine, noticeRows, toVoid, dailyNote };
