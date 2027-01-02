// The rules of the checkout form. The script checks everything again and sets the real price.

export const itemKey = ({ name, option }) => `${name}|${option}`;
export const itemLabel = ({ name, item = name, option }) => (option ? `${item}, ${option}` : item);
export const money = (amount) => `$${amount.toFixed(2)}`;

// The most of this item that fits, given what else is chosen
export function roomFor(sale, counts, item) {
  const others = sale.items.filter((other) => itemKey(other) !== itemKey(item))
    .reduce((sum, other) => sum + (counts[itemKey(other)] || 0), 0);
  return Math.max(0, Math.min(sale.maxPerOrder - others, (sale.left ?? Infinity) - others, item.left ?? Infinity));
}

// One line per ticket or unit chosen. `id` stays the same when other counts change.
export function chosenLines(sale, counts) {
  const taken = {};
  return sale.items.flatMap((item) => {
    const key = itemKey(item);
    const count = Math.min(counts[key] || 0, roomFor(sale, taken, item));
    taken[key] = count;
    return Array.from({ length: count }, (_, n) => ({ id: `${key}#${n}`, item }));
  });
}

const DAY = 24 * 3600 * 1000;
const many = (count) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`;

// True things to say about how a ticket sale is going, from the script's own counts of tickets.
export function demand({ kind, state, opens, capacity, left, sold = 0, soldToday = 0 }, now) {
  if (kind !== 'ticket' || state !== 'open') return [];
  const taken = capacity ? (capacity - left) / capacity : 0;
  const out = opens && now - new Date(opens) >= 3 * DAY;
  let pace = '';
  if (taken >= 0.9) pace = `Only ${many(left)} left`;
  else if (taken >= 0.6) pace = `Over ${Math.floor(taken * 10) * 10}% of tickets are gone`;
  else if (out && taken >= 0.25) pace = 'Selling out fast';
  const count = sold > 0 && `${many(sold)} sold so far${soldToday > 8 ? `, ${soldToday} of them today` : ''}`;
  return [pace, count].filter(Boolean);
}

// Where a sale is advertised, to go back to when the time to order runs out
export const salePage = (sale) => {
  if (sale.type === 'Dinner Dance') return '/dinnerdance';
  if (sale.type === 'Iron Ring') return '/ironring';
  if (sale.kind === 'locker') return '/lockers';
  return sale.kind === 'merch' ? '/merch' : '/events';
};

// Written this way because the build turns /\p{L}/u into 8 KB of letters each time.
const LETTER = new RegExp('\\p{L}', 'u');

// Questions whose answer has a set form: [label, form, what to say when it is wrong, hint]
const FORMS = [
  [/^(first|last) name$/i, LETTER, 'Enter your name', 'As on your TCard.'],
  [/^student number/i, /^\d{8,10}$/, 'Enter the student number on your TCard, digits only', 'The digits on your TCard.'],
  [/^utorid/i, /^[a-z][a-z0-9]{2,9}$/i, 'Enter your UTORid: letters and numbers, with no spaces or @', 'The name you sign in to ACORN and Quercus with. Never give us your password.'],
];
// A question is a label, with its choices after a colon if it has any: School year: 2T7, 2T8, Guest
export function readQuestion(text) {
  const [label, choices = ''] = text.split(':').map((part) => part.trim());
  return { text, label, isAge: /^age\b/i.test(label), form: FORMS.find(([name]) => name.test(label)), choices: choices.split(',').map((choice) => choice.trim()).filter(Boolean) };
}
// A choice called Guest means everyone else is at U of T, and gives that email.
export const asksGuest = ({ choices }) => choices.includes('Guest');
// 'uoft' for a student, 'optional' for a guest, or 'any' when the sale does not ask which they are
export function emailRule(sale, answers) {
  const asked = sale.questions.map(readQuestion).find(asksGuest);
  if (!asked) return 'any';
  return answers[asked.text] === 'Guest' ? 'optional' : 'uoft';
}

// Only merch asks who is buying. Each ticket holder says it for themselves.
export const buyerTypeOf = (sale, form) => (sale.kind === 'merch' ? form.buyerType : '');

export function answerError({ choices, isAge, form }, answer, item) {
  if (form) return form[1].test(answer) ? '' : form[2];
  if (!answer) return choices.length ? 'Choose one' : isAge ? 'Enter an age' : 'Answer this, or write None';
  if (isAge && !/^\d{1,2}$/.test(answer)) return 'Enter the age as a number';
  return isAge && /19\+/.test(item.name) && Number(answer) < 19 ? 'This ticket is for ages 19 and over. Go back to choose another' : '';
}

// What an e-transfer pays, before any discount code
export function totals(sale, lines) {
  const price = lines.reduce((sum, { item }) => sum + item.price, 0);
  const each = sale.discountPer === 'item' ? lines.map(({ item }) => item.price) : [price];
  const discount = each.reduce((sum, amount) => sum + Math.min(amount, sale.etransferDiscount || 0), 0);
  return { price, discount, total: price - discount };
}

// The first ticket takes the buyer's name and email until it is changed. Merch and a locker are the buyer's.
export function filledLines(sale, form) {
  return chosenLines(sale, form.counts).map((line, index) => {
    const typed = form.people[line.id] || {};
    const follows = sale.kind !== 'ticket' || index === 0;
    return {
      ...line,
      person: typed.person ?? (follows ? form.name : ''),
      email: typed.email ?? (follows ? form.email : ''),
      answers: typed.answers || {},
    };
  });
}

// The same shapes the script accepts. Anything else it refuses without saying which box is wrong.
const EMAIL = /^[^\s@<>(),;:"\\]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i;
const PHONE = /^\+?[\d ().-]{7,20}$/;
const UOFT = /[@.]utoronto\.ca$/i;

export function emailError(value, uoft) {
  if (!value.trim()) return 'Enter an email address';
  // "@mail.utoronto" looks like a whole address, but the .ca is missing
  if (!EMAIL.test(value.trim()) || /utoronto$/i.test(value.trim())) {
    return 'This looks incomplete. Check the ending, such as utoronto.ca';
  }
  return uoft && !UOFT.test(value.trim()) ? 'Use your U of T email. It ends in utoronto.ca' : '';
}

// { fieldId: { name, message } } for everything wrong with the details step
export function detailErrors(sale, form) {
  const errors = {};
  const check = (id, name, message) => { if (message) errors[id] = { name, message }; };

  // first and last, with any middle names between; the script checks the same
  const fullName = (id, name, value = '') => check(id, name,
    value.split(/\s+/).filter((word) => LETTER.test(word)).length >= 2 ? '' : 'Enter a first and last name');

  const buyerType = buyerTypeOf(sale, form);
  if (buyerType === 'guest') {
    fullName('hostName', 'host’s name', form.hostName);
    check('hostEmail', 'host’s email', emailError(form.hostEmail, true));
  }
  fullName('name', 'name', form.name);
  check('email', 'email', emailError(form.email, buyerType === 'staff' || sale.kind === 'locker'));
  const digits = form.phone.replace(/\D/g, '').length;
  const phone = form.phone.trim();
  check('phone', 'phone', (digits < 10 || digits > 15 ? 'Enter all 10 digits'
    : !PHONE.test(phone) && 'Use only digits, spaces and ( ) . -, such as 416-555-0142') || '');

  const questions = sale.questions.map(readQuestion);
  filledLines(sale, form).forEach((line) => {
    const answerTo = ({ text }) => (line.answers[text] || '').trim();
    if (sale.kind === 'ticket') {
      fullName(`${line.id}-person`, 'ticket holder’s name', line.person);
      const rule = emailRule(sale, line.answers);
      if (rule !== 'optional' || line.email.trim()) check(`${line.id}-email`, 'ticket holder’s email', emailError(line.email, rule === 'uoft'));
    }
    questions.forEach((question, q) => {
      check(`${line.id}-answer${q}`, question.form ? question.label : question.label.toLowerCase(), answerError(question, answerTo(question), line.item));
    });
  });
  return errors;
}

export function orderRequest(sale, form, captcha) {
  const buyerType = buyerTypeOf(sale, form);
  const guest = buyerType === 'guest';
  return {
    token: form.token,
    slug: sale.slug,
    buyerType,
    name: form.name.trim(),
    email: form.email.trim(),
    phone: form.phone.trim(),
    hostName: guest ? form.hostName.trim() : '',
    hostEmail: guest ? form.hostEmail.trim() : '',
    discountCode: form.discountCode.trim(),
    captcha,
    lines: filledLines(sale, form).map(({ item, person, email, answers }) => ({
      item: item.name,
      option: item.option,
      person: person.trim(),
      email: email.trim(),
      answers: Object.fromEntries(sale.questions.map((question) => [question, (answers[question] || '').trim()])),
    })),
  };
}

// The script refuses anything over 8192 bytes without saying why
export const tooLong = (request) => new Blob([JSON.stringify({ ...request, action: 'order' })]).size > 8000;
