// Locker rentals: what can be rented today, and which lockers are free. No Google calls.
// A rented locker is a line with the Item "Locker 16" and an Option such as "Fall 2027 and Winter 2028".

const torontoDay = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'America/Toronto' });

// What each Option of the Items tab means today. Fall is sold until December 31. The engine stops all sales in summer;
// a sale opened by hand from May 1 is for the next school year.
function lockerPeriods(now) {
  const [year, month] = torontoDay(now).split('-').map(Number);
  if (month <= 4) return { Winter: `Winter ${year}` };
  return { Fall: `Fall ${year}`, Winter: `Winter ${year + 1}`, Both: `Fall ${year} and Winter ${year + 1}` };
}

const semestersOf = (option) => String(option).split(' and ');
const firstDay = (semester) => `${semester.slice(-4)}-${semester.startsWith('Fall') ? '09-03' : '01-01'}`;
// The other semester of the same school year
const otherSemester = (semester) => (semester.startsWith('Fall') ? `Winter ${Number(semester.slice(-4)) + 1}` : `Fall ${Number(semester.slice(-4)) - 1}`);

// Blocked Until is a date, or a word such as "yes" for a locker that stays blocked until someone clears the cell.
function isBlocked(until, semester) {
  if (until === undefined || until === null || String(until).trim() === '') return false;
  if (until instanceof Date) return torontoDay(until) >= firstDay(semester);
  const day = /^\d{4}-\d{2}-\d{2}/.exec(String(until).trim());
  return !day || day[0] >= firstDay(semester);
}

// The names of the lockers free for all of `option`, best first. `held` is the lines of waiting and paid orders.
// One semester takes a locker that is already rented for the other one, to keep whole years free.
function freeLockers(lockers, held, option) {
  const wanted = semestersOf(option);
  const rented = (name, semester) => held.some((l) => String(l.Item) === name && semestersOf(l.Option).includes(semester));
  const free = lockers.filter((l) => String(l.Number).trim() !== '' && !wanted.some((semester) => isBlocked(l['Blocked Until'], semester)))
    .map((l) => `Locker ${String(l.Number).trim()}`)
    .filter((name) => !wanted.some((semester) => rented(name, semester)));
  if (wanted.length > 1) return free;
  const half = (name) => rented(name, otherSemester(wanted[0]));
  return [...free.filter(half), ...free.filter((name) => !half(name))];
}

// Mistakes made by hand in the Sheet. `held` is the lines of waiting and paid locker orders.
function lockerProblems(lockers, held) {
  const known = lockers.map((l) => `Locker ${String(l.Number).trim()}`);
  const unknown = held.filter((l) => !known.includes(String(l.Item))).map((l) => `Order ${l.Order} has "${l.Item}", which is not in the Lockers tab`);
  const given = new Map();
  held.forEach((l) => semestersOf(l.Option).forEach((semester) => {
    const place = `${l.Item} for ${semester}`;
    given.set(place, (given.get(place) || []).concat(l.Order));
  }));
  return unknown.concat([...given].filter(([, orders]) => orders.length > 1).map(([place, orders]) => `${place} is given out twice: orders ${orders.join(', ')}`));
}

if (typeof module !== 'undefined') module.exports = { lockerPeriods, freeLockers, lockerProblems };
