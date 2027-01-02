// The ordering rules. Plain rows in, plain changes out. No Google calls.
// `db` is the tabs as arrays of rows keyed by column heading. A change is
// { tab, row } to add a row, or { tab, where, set } to change the first row with the `where` values.

if (typeof require !== 'undefined' && typeof freeLockers === 'undefined') Object.assign(globalThis, require('./lockers.js'));

const MAX_BYTES = 8192;
const MAX_PER_ORDER = 5;
const HOURS_TO_PAY = 48;
const MAX_WAITING = 2;
const STALE_MS = 2 * 60 * 1000;
// Codes never use characters that look alike, such as 0 and O or 2 and Z.
const DIGITS = '23456789';
const LETTERS = 'ACDEFHJKMNPQRTVWXY';

const refuse = (reason, message) => ({ ok: false, reason, message });
const invalid = (message) => refuse('invalid', message);
const notFound = () => refuse('not_found', 'We could not find that.');

const str = (value) => String(value === undefined || value === null ? '' : value).trim();
const low = (value) => str(value).toLowerCase();
const num = (value) => Number(str(value).replace(/[$,\s]/g, ''));
// A typo such as "100 seats" must not mean no limit.
const limit = (value) => (str(value) === '' ? Infinity : num(value) || 0);
const cents = (value) => Math.round(num(value) * 100);
const time = (value) => (value instanceof Date ? value.getTime() : Date.parse(str(value)));
const iso = (value) => (str(value) === '' || isNaN(time(value)) ? '' : new Date(time(value)).toISOString());
const unreadable = (value) => str(value) !== '' && isNaN(time(value));
const ticked = (value) => value === true || low(value) === 'true';
const sum = (values) => values.reduce((a, b) => a + b, 0);

const sameRow = (row, where) => Object.keys(where).every((column) => str(row[column]) === str(where[column]));

function apply(db, changes) {
  changes.forEach((change) => {
    if (change.row) db[change.tab].push(Object.assign({}, change.row));
    else Object.assign(db[change.tab].find((row) => sameRow(row, change.where)) || {}, change.set);
  });
}

// Requests

const LINK = /:\/\/|www\.|[\p{L}\d-]\.(com|ca|net|org|io|ly|co|me|gg|xyz|info|ru)(?![\p{L}\d])/iu;
const isText = (max) => (v) => v.length <= max;
const isName = (v) => v.length <= 80 && /\p{L}/u.test(v) && !/\p{Cc}/u.test(v) && !LINK.test(v);
// First and last, with any middle names between.
const isFullName = (v) => isName(v) && v.split(/\s+/).filter((word) => /\p{L}/u.test(word)).length >= 2;
const isEmail = (v) => v.length <= 254 && /^[^\s@<>(),;:"\\]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/.test(v);
const isPhone = (v) => /^\+?[\d ().-]{7,20}$/.test(v) && v.replace(/\D/g, '').length >= 7;
const isUofT = (v) => /[@.](utoronto\.ca|toronto\.edu)$/i.test(v);
const isToken = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
// Not isName: a song can be called 1999.
const isTitle = (v) => v.length <= 100 && !/\p{Cc}/u.test(v) && !LINK.test(v);
const optional = (check) => (v) => v === '' || check(v);
const required = (check) => (v) => v !== '' && check(v);

const ORDER_FIELDS = {
  token: isToken, slug: required(isText(80)), buyerType: optional((v) => ['student', 'staff', 'guest'].includes(v)),
  name: isFullName, email: isEmail, phone: optional(isPhone), hostName: optional(isFullName), hostEmail: optional(isEmail),
  discountCode: isText(40), captcha: isText(4000),
};
const LINE_FIELDS = { item: required(isText(80)), option: isText(80), person: isFullName, email: optional(isEmail) };
const FIELDS = {
  sale: { slug: required(isText(80)) },
  list: {},
  order: ORDER_FIELDS,
  view: { token: isToken },
  card: { token: isToken },
  ticket: { token: isToken },
  song: { token: isToken, song: required(isTitle), artist: required(isTitle), captcha: isText(4000) },
  checkin: { token: isToken, door: isText(100), scan: isToken, sale: isText(80) },
};

// Copies only the expected fields. Returns null if any is wrong.
function pick(source, checks) {
  if (!source || typeof source !== 'object') return null;
  const out = {};
  for (const field of Object.keys(checks)) {
    const value = source[field] === undefined ? '' : source[field];
    if (typeof value !== 'string' || !checks[field](value.trim())) return null;
    out[field] = value.trim();
  }
  return out;
}

function pickLine(source) {
  const line = pick(source, LINE_FIELDS);
  if (!line) return null;
  const answers = Object.entries(source.answers || {});
  if (answers.length > 20 || !answers.every(([, a]) => typeof a === 'string' && a.length <= 300)) return null;
  line.answers = Object.fromEntries(answers);
  return line;
}

function readRequest(text) {
  const bad = invalid('Something in the form is not right. Please check it and try again.');
  // Each %XX is one byte.
  if (typeof text !== 'string' || text.length > MAX_BYTES || encodeURIComponent(text).replace(/%../g, '.').length > MAX_BYTES) return bad;
  let body;
  try {
    body = JSON.parse(text);
  } catch (error) {
    return bad;
  }
  if (!body || !Object.prototype.hasOwnProperty.call(FIELDS, body.action)) return bad;
  const request = pick(body, FIELDS[body.action]);
  if (!request) return bad;
  if (body.action === 'order') {
    const count = Array.isArray(body.lines) ? body.lines.length : 0;
    if (count < 1 || count > MAX_PER_ORDER) return invalid('An order holds 1 to 5 tickets or items.');
    request.lines = body.lines.map(pickLine);
    if (request.lines.includes(null)) return bad;
    if (request.buyerType === 'guest' && !request.hostName) return invalid('Please give the name of your host.');
    if (request.buyerType === 'staff' && !isUofT(request.email)) return invalid('Staff and faculty must use a U of T email.');
  }
  return { ok: true, request: Object.assign({ action: body.action }, request) };
}

// Sales

const findSale = (db, slug) => db.Sales.find((s) => str(s.Slug) !== '' && str(s.Slug) === str(slug));
const findOrder = (db, token) => db.Orders.find((o) => str(o.Token) !== '' && low(o.Token) === low(token));
const findByCode = (db, code) => db.Orders.find((o) => str(o.Code) !== '' && low(o.Code) === low(code));
const linesOf = (db, order) => db.Lines.filter((l) => str(order.Code) !== '' && low(l.Order) === low(order.Code));
const holds = (order) => ['waiting', 'paid'].includes(low(order.Status));
const sameItem = (line, item) => str(line.Item) === str(item.Name) && str(line.Option) === str(item.Option);
const isLocker = (sale) => Boolean(sale) && low(sale.Kind) === 'locker';
const isRsvp = (sale) => Boolean(sale) && low(sale.Kind) === 'rsvp';
// Every RSVP asks these. The sale's own Questions come after them.
const RSVP_ASKS = ['First name', 'Last name', 'UTORid', 'Student number'];
const kindOf = (order, sale) => low(order.Kind || (sale && sale.Kind)) || 'ticket';
// A forgotten price must not give tickets away. A typed 0 is free on purpose.
function itemsOf(db, slug, now) {
  // An RSVP is free and needs no row in Items.
  if (isRsvp(findSale(db, slug))) return [{ Sale: slug, Name: 'RSVP', Option: '', Price: 0 }];
  const items = db.Items.filter((i) => str(i.Sale) === slug && str(i.Price) !== '' && !isNaN(num(i.Price)) && low(i.Show) !== 'no');
  if (!isLocker(findSale(db, slug))) return items;
  // Fall, Winter and Both become this year's semesters, and those that are over are left out.
  const periods = lockerPeriods(now);
  return items.filter((i) => periods[str(i.Option)]).map((i) => ({ ...i, Option: periods[str(i.Option)] }));
}

// The lines that hold a seat: those of waiting and paid orders.
function heldLines(db, slug) {
  const codes = new Set(db.Orders.filter((o) => str(o.Sale) === slug && holds(o)).map((o) => low(o.Code)));
  return db.Lines.filter((l) => codes.has(low(l.Order)));
}

const torontoDate = (value) => new Date(time(value)).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

// A question is a label, with its choices after a colon if it has any: School year: 2T7, 2T8, Guest
function readQuestion(text) {
  const [label, choices = ''] = text.split(':');
  return { label: str(label), choices: choices.split(',').map(str).filter(Boolean) };
}

// What is wrong with one person's answers, or ''. The site checks the same and says it beside the box.
function answerProblem(asked, person) {
  // A guest may leave it out. Their ticket is then emailed to the buyer.
  if (!person.email && !asked.some(({ choices, answer }) => choices.includes('Guest') && answer === 'Guest')) return 'Please give an email address for every ticket.';
  for (const { label, choices, answer } of asked) {
    if (!answer) return 'Please answer every question.';
    if (choices.length && !choices.includes(answer)) return `Please choose an answer for ${label}.`;
    if (choices.includes('Guest') && answer !== 'Guest' && !isUofT(person.email)) return 'Everyone at U of T must use their U of T email.';
    if (/^student number/i.test(label) && !/^\d{8,10}$/.test(answer)) return 'Please give the student number in digits only.';
    if (/^utorid/i.test(label) && !/^[a-z][a-z0-9]{2,9}$/i.test(answer)) return 'That does not look like a UTORid. It is letters and numbers, with no spaces or @.';
    if (/^(first|last) name$/i.test(label) && !isName(answer)) return 'Please give your first and last name.';
    if (/^age\b/i.test(label)) {
      if (!/^\d{1,2}$/.test(answer)) return 'Please give each age as a number.';
      if (/19\+/.test(person.item) && Number(answer) < 19) return 'That ticket is for ages 19 and over.';
    }
  }
  return '';
}

// How many tickets or items are paid for, in all and today. An order of four counts as four.
function soldCounts(db, slug, now) {
  const paid = db.Orders.filter((o) => str(o.Sale) === slug && low(o.Status) === 'paid');
  const count = (orders) => sum(orders.map((o) => linesOf(db, o).length));
  const today = paid.filter((o) => iso(o['Paid At']) && torontoDate(o['Paid At']) === torontoDate(now));
  return { sold: count(paid), soldToday: count(today) };
}

// Whether these lines still fit inside the sale capacity and each item limit.
function hasRoom(db, sale, lines) {
  const held = heldLines(db, str(sale.Slug));
  if (isLocker(sale)) return lines.every((l) => freeLockers(db.Lockers, held, l.Option).includes(str(l.Item)));
  if (held.length + lines.length > limit(sale.Capacity)) return false;
  return db.Items.filter((i) => str(i.Sale) === str(sale.Slug)).every((item) => {
    const wanted = lines.filter((l) => sameItem(l, item)).length;
    return !wanted || held.filter((l) => sameItem(l, item)).length + wanted <= limit(item.Limit);
  });
}

const etransferOff = (sale) => num(sale['E-transfer Discount']) || 0;
const perOrder = (sale) => low(sale['Discount Per']) === 'order' || (str(sale['Discount Per']) === '' && low(sale.Kind) === 'merch');

// The two semesters run from September 3 to April 28. Nothing is sold between them, unless the sale's own Opens is inside that break.
// Returns when sales start again, or null outside the break.
function summerBreak(sale, now) {
  const today = torontoDate(now);
  const year = today.slice(0, 4);
  const inside = (day) => day >= `${year}-04-29` && day <= `${year}-09-02`;
  if (!inside(today) || (iso(sale.Opens) && inside(torontoDate(sale.Opens)))) return null;
  return new Date(`${year}-09-03T04:00:00Z`);
}

// What one person is asked, without asking anything twice
function questionsOf(sale) {
  const own = str(sale.Questions).split(';').map(str).filter(Boolean);
  if (!isRsvp(sale)) return own;
  return RSVP_ASKS.concat(own.filter((q) => !RSVP_ASKS.some((asked) => low(asked) === low(readQuestion(q).label))));
}

// What was answered to one question, from the Answers cell
const answerTo = (line, label) => low(str(line.Answers).split('; ').find((a) => a.startsWith(`${label}: `))).slice(label.length + 2);

function describeSale(db, sale, now) {
  const slug = str(sale.Slug);
  const held = heldLines(db, slug);
  const left = (cap, used) => (cap === Infinity ? null : Math.max(0, cap - used));
  const saleLeft = left(limit(sale.Capacity), held.length);
  const locker = isLocker(sale);
  const items = itemsOf(db, slug, now).map((item) => ({
    name: str(item.Name), option: str(item.Option), price: num(item.Price),
    details: str(item.Details),
    left: locker ? freeLockers(db.Lockers, held, item.Option).length : left(limit(item.Limit), held.filter((l) => sameItem(l, item)).length),
  }));
  const back = summerBreak(sale, now);
  let state = 'open';
  // A typo in a date must not open or keep open a sale.
  if (low(sale.Status) === 'paused' || unreadable(sale.Opens) || unreadable(sale.Closes)) state = 'paused';
  // Shown on the site, until someone sets it to open.
  else if (low(sale.Status) === 'announced' || now.getTime() < time(sale.Opens)) state = 'early';
  // Nobody can say they are coming to something that is over.
  else if (isRsvp(sale) && expired(sale['Event Ends'] || sale['Event Starts'], now)) state = 'closed';
  else if (now.getTime() > time(sale.Closes) || (back && back.getTime() > time(sale.Closes))) state = 'closed';
  else if (back) state = 'early';
  else if (saleLeft === 0 || items.every((item) => item.left === 0)) state = 'sold_out';
  return {
    slug, name: str(sale.Name), type: str(sale.Type), kind: low(sale.Kind) || 'ticket', state,
    opens: iso(state === 'early' && back ? back : sale.Opens), closes: iso(sale.Closes), details: str(sale.Details),
    etransferDiscount: etransferOff(sale), discountPer: perOrder(sale) ? 'order' : 'item',
    card: low(sale.Card) === 'yes', guests: low(sale.Guests) === 'yes',
    starts: iso(sale['Event Starts']), ends: iso(sale['Event Ends']), venue: str(sale.Venue), image: str(sale.Image),
    questions: questionsOf(sale),
    maxPerOrder: locker || isRsvp(sale) ? 1 : Math.min(MAX_PER_ORDER, num(sale['Max Per Order']) || MAX_PER_ORDER),
    left: saleLeft, items,
    capacity: limit(sale.Capacity) === Infinity ? null : limit(sale.Capacity), ...soldCounts(db, slug, now),
  };
}

const isVisible = (sale) => ['announced', 'open', 'paused'].includes(low(sale.Status));

// Draft and unknown sales look the same.
function saleView(db, slug, now) {
  const sale = findSale(db, slug);
  if (!sale || !isVisible(sale)) return notFound();
  return { ok: true, sale: describeSale(db, sale, now) };
}

// Every event, party and item the site shows. Lockers have their own page.
function listView(db, now) {
  return { ok: true, sales: db.Sales.filter((s) => str(s.Slug) && isVisible(s) && !isLocker(s)).map((s) => describeSale(db, s, now)) };
}

// Money

// A date typed without a time lasts to the end of that day.
function expired(value, now) {
  if (str(value) === '') return false;
  if (unreadable(value)) return true;
  const at = new Date(time(value));
  const dayOnly = at.getHours() === 0 && at.getMinutes() === 0;
  return now.getTime() > at.getTime() + (dayOnly ? 24 * 3600 * 1000 : 0);
}

// What a code takes off one price: a number of dollars, or text like 100%.
const off = (discount, price) =>
  Math.min(price, str(discount.Off).endsWith('%') ? (price * (num(str(discount.Off).slice(0, -1)) || 0)) / 100 : num(discount.Off) || 0);

// `used` is how many orders already use the discount. Items.Price is the card price.
function totals(sale, lines, discount, now, used) {
  const no = refuse('discount', 'That discount code cannot be used on this order.');
  let card = sum(lines.map((l) => num(l.Price)));
  if (discount) {
    if (str(discount.Sale) !== str(sale.Slug) || expired(discount.Expires, now) || used >= limit(discount.Limit)) return no;
    if (str(discount.Item) === '') card -= off(discount, card);
    else {
      const matching = low(discount.Item) === 'all' ? lines : lines.filter((l) => str(l.Item) === str(discount.Item));
      if (!matching.length) return no;
      card -= sum(matching.map((l) => off(discount, num(l.Price))));
    }
  }
  // Never more than the price it comes off, as the order page shows it.
  const most = etransferOff(sale);
  const saving = perOrder(sale) ? Math.min(most, card) : sum(lines.map((l) => Math.min(most, num(l.Price))));
  const round = (value) => Math.max(0, Math.round(value * 100) / 100);
  return { ok: true, total: round(card - saving), cardTotal: round(card) };
}

// Random values

function uuid(random) {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const digit = Math.floor(random() * 16);
    return (c === 'x' ? digit : (digit % 4) + 8).toString(16);
  });
}

// 3 digits and 3 letters in any order, never 1 character away from an existing code.
function newCode(existing, random) {
  const from = (chars) => chars[Math.floor(random() * chars.length)];
  const close = (a, b) => a.length === b.length && [...a].filter((c, i) => c !== b[i]).length <= 1;
  let code;
  do {
    const left = [DIGITS, DIGITS, DIGITS, LETTERS, LETTERS, LETTERS];
    code = '';
    while (left.length) code += from(left.splice(Math.floor(random() * left.length), 1)[0]);
  } while (existing.some((other) => close(code, str(other).toUpperCase())));
  return code;
}

// Orders

// What has arrived towards an order that is not yet fully paid.
const partPaid = (db, order) => sum((db.Payments || [])
  .filter((p) => str(p.Result) === 'partial' && low(p['Order Code']) === low(order.Code)).map((p) => cents(p.Amount))) / 100;

// A payment for this order that a person has to look at. One with a Note has been dealt with.
const beingChecked = (db, order) => {
  const bare = (code) => low(code).replace(/\s/g, '');
  return (db.Payments || []).some((p) => low(p.Result).startsWith('flagged') && !str(p.Note) && bare(p['Order Code']) === bare(order.Code));
};

function orderView(db, token) {
  const order = findOrder(db, token);
  if (!order) return notFound();
  const sale = findSale(db, order.Sale);
  const paid = low(order.Status) === 'paid';
  return {
    ok: true,
    order: {
      token: str(order.Token), code: str(order.Code), saleSlug: str(order.Sale),
      saleName: str(sale ? sale.Name : order.Sale), kind: kindOf(order, sale), status: low(order.Status) || 'waiting',
      name: str(order.Name), email: str(order.Email),
      // a card payment charged the card price
      total: num(str(order['Paid Reference']).startsWith('pi_') ? order['Card Total'] : order.Total), cardTotal: num(order['Card Total']), paid: partPaid(db, order),
      // only that there is one: nothing about the payment itself leaves the Sheet
      checking: (low(order.Status) || 'waiting') === 'waiting' && beingChecked(db, order),
      collectedAt: iso(order['Collected At']),
      lines: linesOf(db, order).map((l) => ({
        // The locker number is given once it is paid for.
        token: paid ? str(l.Token) : '', item: kindOf(order, sale) === 'locker' && !paid ? 'Locker' : str(l.Item), option: str(l.Option), price: num(l.Price), person: str(l.Person),
      })),
    },
  };
}

// The same token always gives the same order, so a retry is safe.
function placeOrder(db, request, now, random) {
  if (findOrder(db, request.token)) return Object.assign(orderView(db, request.token), { changes: [] });
  const view = saleView(db, request.slug, now);
  if (!view.ok) return view;
  const sale = findSale(db, request.slug);
  const info = view.sale;
  if (info.state === 'sold_out') return refuse('sold_out', 'Sorry, this is sold out.');
  if (info.state !== 'open') return refuse('not_open', isRsvp(sale) ? 'RSVPs for this event are not open.' : 'This sale is not open.');
  if (request.buyerType === 'guest' && !info.guests) return invalid('This sale is not open to guests.');
  if (info.kind === 'locker' && !isUofT(request.email)) return invalid('Lockers are for people at U of T. Please use your U of T email.');
  if (isRsvp(sale) && ![request.email, request.lines[0].email].every(isUofT)) return invalid('Please use your U of T email.');
  if (request.lines.length > info.maxPerOrder) return refuse('limit', `One order can hold at most ${info.maxPerOrder}.`);
  const waiting = db.Orders.filter((o) => low(o.Status) === 'waiting' && low(o.Email) === low(request.email));
  if (waiting.length >= MAX_WAITING) return refuse('too_many', 'You already have unpaid orders. Please pay for them first.');

  const lines = [];
  for (const wanted of request.lines) {
    const item = itemsOf(db, info.slug, now).find((i) => str(i.Name) === wanted.item && str(i.Option) === wanted.option);
    if (!item) return invalid('One of the items is no longer for sale. Please reload the page.');
    const answers = info.questions.map((q) => ({ ...readQuestion(q), answer: str(wanted.answers[q]) }));
    const problem = answerProblem(answers, wanted);
    if (problem) return invalid(problem);
    lines.push({
      // A locker order is given its locker here. With none left, hasRoom below refuses it.
      Item: info.kind === 'locker' ? str(freeLockers(db.Lockers, heldLines(db, info.slug), item.Option)[0]) : str(item.Name),
      Option: str(item.Option), Price: num(item.Price), Person: wanted.person,
      Email: wanted.email,
      // The RSVPs tab finds each answer by the ; between them
      Answers: answers.map(({ label, answer }) => `${label}: ${answer.replace(/;/g, ',')}`).join('; '),
    });
  }
  if (isRsvp(sale)) {
    const [me] = lines;
    const same = (other) => low(other.Email) === low(me.Email) || ['UTORid', 'Student number'].some((label) => answerTo(other, label) === answerTo(me, label));
    if (heldLines(db, info.slug).some(same)) return refuse('already', 'You are already on the list for this event. Look for our email, or write to us to change it.');
  }
  if (!hasRoom(db, sale, lines)) return refuse('sold_out', 'Sorry, there are not enough left.');

  const wantedCode = low(request.discountCode);
  const discount = wantedCode ? db.Discounts.find((d) => low(d.Code) === wantedCode) : null;
  if (wantedCode && !discount) return refuse('discount', 'That discount code is not known.');
  const used = db.Orders.filter((o) => low(o['Discount Code']) === wantedCode && !['void', 'refunded'].includes(low(o.Status))).length;
  const money = totals(sale, lines, discount, now, used);
  if (!money.ok) return money;

  // Codes left on Lines by a crashed write are taken too.
  const code = newCode(db.Orders.map((o) => o.Code).concat(db.Lines.map((l) => l.Order)), random);
  const free = money.total === 0;
  const deadline = now.getTime() + (num(sale['Hours To Pay']) || HOURS_TO_PAY) * 3600 * 1000;
  const changes = lines.map((line) => ({
    tab: 'Lines',
    row: Object.assign({ Token: uuid(random), Order: code }, line, { Admitted: false, 'Used At': '', 'Emailed At': '' }),
  }));
  changes.push({
    tab: 'Orders',
    row: {
      Token: request.token, Code: code, Type: str(sale.Type), Sale: info.slug, Kind: info.kind,
      'Buyer Type': request.buyerType, Name: request.name, Email: request.email, Phone: request.phone,
      'Host Name': request.hostName, 'Host Email': request.hostEmail,
      'Discount Code': discount ? str(discount.Code) : '', Total: money.total, 'Card Total': money.cardTotal,
      Status: free ? 'paid' : 'waiting', Created: now,
      Deadline: new Date(Math.min(deadline, time(sale.Closes) || Infinity)),
      'Paid At': free ? now : '', 'Paid Reference': free ? 'FREE' : '', 'Collected At': '',
      'Card Session': '', 'Emails Sent': '', Note: '',
    },
  });
  const after = Object.assign({}, db, { Orders: db.Orders.slice(), Lines: db.Lines.slice() });
  apply(after, changes);
  return Object.assign(orderView(after, request.token), { changes });
}

// Payments

const FOLD = { Ł: 'L', Ø: 'O', Đ: 'D', Æ: 'AE', Œ: 'OE', ß: 'SS' };
const plain = (text) =>
  str(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[ŁØĐÆŒß]/g, (c) => FOLD[c]);
const words = (text) => plain(text).replace(/['’.]/g, '').split(/[^\p{L}]+/u).filter(Boolean);

// Looks for one exact code in a message. Only capitals, spaces and symbols are ignored.
// Returns the code, or null for none or two, and the rest of the message as a name.
function readMessage(message, codes) {
  const text = plain(message);
  const kept = [...text].map((letter, at) => ({ letter, at })).filter(({ letter }) => /[A-Z0-9]/.test(letter));
  const typed = kept.map(({ letter }) => letter).join('');
  const bare = (code) => plain(code).replace(/[^A-Z0-9]/g, '');
  const found = codes.filter((code) => bare(code) && typed.includes(bare(code)));
  if (found.length !== 1) return { code: null, name: words(text).join(' ') };

  const start = typed.indexOf(bare(found[0]));
  const rest = text.slice(0, kept[start].at) + ' ' + text.slice(kept[start + bare(found[0]).length - 1].at + 1);
  return { code: found[0], name: words(rest).join(' ') };
}

// The first and last name on the order must both be in `given`. JEAN LUC and JEANLUC are the same.
function nameMatches(orderName, given) {
  const wanted = str(orderName).split(/\s+/).map((part) => words(part).join(''))
    .filter((part) => part && !['JR', 'SR', 'II', 'III', 'IV'].includes(part));
  const parts = words(given);
  const has = (name) => parts.some((_, i) => parts.some((__, j) => j >= i && parts.slice(i, j + 1).join('') === name));
  return wanted.length > 0 && has(wanted[0]) && has(wanted[wanted.length - 1]);
}

// Decides one Payments row. The order is changed first, then the row gets its result.
function matchPayment(db, payment, now) {
  const reference = str(payment.Reference);
  const done = (result, order, pay) => {
    const changes = [];
    if (pay) {
      const set = { Status: 'paid', 'Paid At': now, 'Paid Reference': reference };
      changes.push({ tab: 'Orders', where: { Code: order.Code }, set });
    }
    changes.push({
      tab: 'Payments',
      where: { Reference: payment.Reference, Ready: payment.Ready, Result: '' },
      set: { Result: result, 'Order Code': order ? str(order.Code) : '', Received: payment.Received || now },
    });
    return { result, changes };
  };
  if (!reference) return done('flagged: no reference');
  if (db.Payments.some((p) => p !== payment && str(p.Reference) === reference && !['', 'repeated'].includes(str(p.Result)))) return done('repeated');
  const settled = db.Orders.find((o) => str(o['Paid Reference']) === reference);
  if (settled) return done('matched', settled);

  const approved = str(payment['Approved Order']);
  const read = readMessage(payment.Message, db.Orders.map((o) => str(o.Code)));
  const order = findByCode(db, approved || read.code);
  if (!order) return done(approved ? 'flagged: no order' : 'unmatched');
  const status = low(order.Status);
  if (status === 'paid') return done('duplicate, refund due', order);
  const closed = status === 'void' || status === 'refunded';
  if (approved) {
    const sale = findSale(db, order.Sale);
    if (closed && !(sale && hasRoom(db, sale, linesOf(db, order)))) return done('flagged: no room', order);
    return done('approved', order, true);
  }
  if (closed) return done(`flagged: ${status}`, order);
  if (!nameMatches(order.Name, read.name) && !nameMatches(order.Name, payment.Sender)) return done('flagged: name', order);
  if (!(cents(payment.Amount) > 0)) return done('flagged: amount', order);
  // A blank or mistyped Total would otherwise count as nothing owed.
  if (str(order.Total) === '' || !Number.isFinite(num(order.Total))) return done('flagged: order total', order);
  // Part payments add up. The order keeps its deadline, and what is over goes back by hand.
  const over = cents(payment.Amount) + cents(partPaid(db, order)) - cents(order.Total);
  if (over < 0) return done('partial', order);
  return done(over ? `flagged: overpaid $${(over / 100).toFixed(2)}, refund due` : 'matched', order, true);
}

// Rows typed by hand

// Fills only blank cells, and only on rows that are finished.
function fillBlanks(db, now, random) {
  const changes = [];
  const fill = (tab, row, columns, values) => {
    const set = {};
    Object.keys(values).forEach((column) => {
      if (str(row[column]) === '' && str(values[column]) !== '') set[column] = values[column];
    });
    if (!Object.keys(set).length) return;
    const where = {};
    columns.concat('Token').forEach((column) => (where[column] = row[column]));
    changes.push({ tab, where, set });
  };
  db.Orders.filter((o) => str(o.Code) && str(o.Name) && str(o.Sale)).forEach((order) => {
    const sale = findSale(db, order.Sale);
    fill('Orders', order, ['Code'], {
      Token: str(order.Token) || uuid(random), Type: sale ? str(sale.Type) : '', Kind: sale ? low(sale.Kind) : '', Created: now,
    });
  });
  db.Lines.filter((l) => str(l.Order) && str(l.Person)).forEach((line) => {
    fill('Lines', line, ['Order', 'Item', 'Option', 'Person', 'Email'], {
      Token: str(line.Token) || uuid(random), 'Used At': ticked(line.Admitted) ? now : '',
    });
  });
  return changes;
}

// Tickets and the door

// A ticket's token is a line's. Merch is picked up with the order's token. A locker has a number and no QR code.
function findTicket(db, token) {
  const line = db.Lines.find((l) => str(l.Token) !== '' && low(l.Token) === low(token));
  const order = line ? findByCode(db, line.Order) : findOrder(db, token);
  if (!order) return null;
  const sale = findSale(db, order.Sale);
  const kind = kindOf(order, sale);
  if (kind === 'locker' || (kind === 'merch') === Boolean(line)) return null;
  const items = (line ? [line] : linesOf(db, order)).map((l) => ({ item: str(l.Item), option: str(l.Option) }));
  return {
    order, line,
    ticket: {
      token: str(line ? line.Token : order.Token), kind, saleSlug: str(order.Sale), saleName: str(sale ? sale.Name : order.Sale),
      status: low(order.Status) || 'waiting', person: str(line ? line.Person : order.Name),
      item: line ? items[0].item : '', option: line ? items[0].option : '',
      usedAt: iso(line ? line['Used At'] : order['Collected At']), items,
    },
  };
}

function ticketView(db, token) {
  const found = findTicket(db, token);
  return found ? { ok: true, ticket: found.ticket } : notFound();
}

// `sale` is the event this door is for, or empty from a phone that has not chosen one.
function checkIn(db, token, now, sale) {
  const found = findTicket(db, token);
  if (!found) return notFound();
  const { order, line, ticket } = found;
  if (sale && sale !== ticket.saleSlug) return refuse('other_sale', `This ticket is for ${ticket.saleName}.`);
  if (ticket.status === 'void') return refuse('void', 'This order was cancelled.');
  if (ticket.status === 'refunded') return refuse('refunded', 'This order was refunded.');
  if (ticket.status !== 'paid') return refuse('unpaid', 'This order is not paid.');
  if (line ? ticked(line.Admitted) || str(line['Used At']) : str(order['Collected At'])) {
    const used = refuse('used', line ? 'This ticket was already used.' : 'This order was already collected.');
    return Object.assign(used, { usedAt: ticket.usedAt });
  }
  const change = line
    ? { tab: 'Lines', where: { Token: line.Token }, set: { Admitted: true, 'Used At': now } }
    : { tab: 'Orders', where: { Token: order.Token }, set: { 'Collected At': now } };
  return { ok: true, ticket: Object.assign({}, ticket, { usedAt: now.toISOString() }), changes: [change] };
}

// A missing door code refuses everyone.
const doorRefusal = (given, expected) => (expected && given === expected ? null : refuse('door', 'That door code is not right.'));

// The waiting list and the every-minute run

// An entry this old belongs to a buyer who has gone or is retrying.
const isStale = (at, now) => now.getTime() - at > STALE_MS;

// Runs waiting requests in the order they came, applying each to `db` before the next.
// Returns the answer for each id and every change to write.
function runBatch(db, entries, answered, now, random) {
  const answers = {};
  const changes = [];
  entries
    .filter((entry) => !answered.includes(entry.id) && !isStale(entry.at, now))
    .sort((a, b) => a.at - b.at)
    .forEach(({ id, request }) => {
      try {
        const out = request.action === 'order' ? placeOrder(db, request, now, random) : checkIn(db, request.token, now, request.sale);
        apply(db, out.changes || []);
        changes.push(...(out.changes || []));
        answers[id] = Object.assign({}, out);
        delete answers[id].changes;
      } catch (error) {
        console.error(error);
        answers[id] = refuse('error', 'Something went wrong. Please try again.');
      }
    });
  return { answers, changes };
}

const pendingPayments = (db) => db.Payments.filter((p) => ticked(p.Ready) && !str(p.Result));

if (typeof module !== 'undefined') {
  module.exports = {
    readRequest, saleView, listView, placeOrder, totals, newCode, readMessage, nameMatches, matchPayment, fillBlanks,
    apply, sameRow, orderView, ticketView, checkIn, doorRefusal, isStale, runBatch, pendingPayments,
  };
}
