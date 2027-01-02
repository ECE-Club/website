// Interac notices, overdue orders and the daily note. No Google calls: plain values in, plain changes out.
// A mail is { id, date, from, subject, text, auth }, where `auth` lists its Authentication-Results headers in order.

if (typeof require !== 'undefined' && typeof freeLockers === 'undefined') Object.assign(globalThis, require('./lockers.js'));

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
  // Google writes one DMARC result. A second one was smuggled in by the sender, inside another field.
  const dmarc = verdict.filter((part) => part.startsWith('dmarc='));
  return verdict[0] === 'mx.google.com' && dmarc.length === 1 && dmarc[0].startsWith('dmarc=pass') && dmarc[0].split(/\s+/).includes(`header.from=${INTERAC}`);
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

const bare = (value) => String(value || '').trim().toLowerCase();
const linesWith = (db, sale, status) => {
  const codes = new Set(db.Orders.filter((o) => bare(o.Sale) === bare(sale.Slug) && status.includes(bare(o.Status))).map((o) => bare(o.Code)));
  return db.Lines.filter((l) => codes.has(bare(l.Order)));
};

// How one sale is going, in the words of its kind.
function saleLine(db, sale, now) {
  const kind = bare(sale.Kind) || 'ticket';
  const paid = db.Orders.filter((o) => bare(o.Sale) === bare(sale.Slug) && bare(o.Status) === 'paid');
  const count = (orders) => orders.reduce((sum, o) => sum + db.Lines.filter((l) => bare(l.Order) === bare(o.Code)).length, 0);
  const [all, held] = [count(paid), linesWith(db, sale, ['waiting']).length];
  const fresh = count(paid.filter((o) => now.getTime() - when(o['Paid At']) < 24 * 3600 * 1000));
  const facts = kind === 'rsvp' ? [`${all} coming (${fresh} in the last day)`] : [`${all} paid (${fresh} in the last day)`, `${held} held and not paid`];
  if (kind === 'merch') facts.push(`${paid.filter((o) => !o['Collected At']).length} to collect`);
  if (kind === 'locker') {
    Object.values(lockerPeriods(now)).filter((option) => !option.includes(' and ')).forEach((semester) => {
      facts.push(`${freeLockers(db.Lockers, linesWith(db, sale, ['waiting', 'paid']), semester).length} free for ${semester}`);
    });
  } else if (String(sale.Capacity || '').trim()) facts.push(`${Math.max(0, (Number(sale.Capacity) || 0) - all - held)} left`);
  return `${sale.Name} (${{ merch: 'merch', locker: 'lockers', rsvp: 'RSVP' }[kind] || 'tickets'}, ${bare(sale.Status)}): ${facts.join(', ')}`;
}

// Pickup is arranged by email, one buyer at a time. A Note on the order, such as the time, says it is arranged.
function pickupsToSet(db) {
  return db.Sales.filter((s) => bare(s.Kind) === 'merch').flatMap((sale) => db.Orders
    .filter((o) => bare(o.Sale) === bare(sale.Slug) && bare(o.Status) === 'paid' && !o['Collected At'] && !String(o.Note || '').trim())
    .map((o) => `Email ${o.Name} (${o.Email}) to set a pickup time for ${sale.Name}, order ${o.Code}. Then write the time in the order's Note`));
}

// What an exec needs to know each morning. Rows with a Note have been dealt with.
// `readTo` is how far the inbox has been read, or 0 before that is switched on.
function dailyNote(db, now, readTo) {
  const toronto = { timeZone: 'America/Toronto', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' };
  const behind = readTo && now.getTime() - readTo > VOID_AFTER_MS
    ? `Interac mail has not been read since ${new Date(readTo).toLocaleString('en-US', toronto)} (Toronto time).\n\n` : '';
  const problems = db.Payments.filter((p) => !String(p.Note || '').trim() && (open(p) || p.Result === 'duplicate, refund due')
    && (p.Result !== 'unmatched' || now.getTime() - when(p.Received) > HOLDS_MS));
  const about = (p) => {
    const order = p['Order Code'] && db.Orders.find((o) => bare(o.Code) === bare(p['Order Code']));
    const sale = order && db.Sales.find((s) => bare(s.Slug) === bare(order.Sale));
    return order ? ` (${sale ? sale.Name : order.Sale}, order ${order.Code}, ${order.Name})` : '';
  };
  const sales = db.Sales.filter((s) => ['open', 'paused'].includes(bare(s.Status)));
  const lockers = db.Sales.filter((s) => bare(s.Kind) === 'locker').flatMap((s) => lockerProblems(db.Lockers, linesWith(db, s, ['waiting', 'paid'])));
  // Never the link itself: anyone holding it can use the ticket.
  const twice = repeatedIn(db.Orders, 'Code').map((orders) => `Code ${orders[0].Code} is used twice in Orders`)
    .concat(repeatedIn(db.Lines, 'Token').map((lines) => `One ticket link is on two lines: ${lines.map((l) => `${l.Order} ${l.Person}`).join(', ')}`));
  const list = problems.map((p) => `${p.Reference}: ${p.Result}${about(p)}`).concat(twice, lockers, pickupsToSet(db)).join('\n');
  return `${behind}${list || 'Nothing needs you today.'}\n\n${sales.map((s) => saleLine(db, s, now)).join('\n') || 'No sales are open.'}\n`;
}

if (typeof module !== 'undefined') module.exports = { readNotice, isGenuine, noticeRows, toVoid, refundsDue, repeatedIn, dailyNote };
