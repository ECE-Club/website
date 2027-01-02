// Reads the tabs into rows and writes changes back. Only this file and setup.js know about Google Sheets.

// Every tab read makes a buyer wait, so each job reads only what it uses. Orders come before Lines, because
// they are written after them: an order that is seen always has its lines.
const PAGE_TABS = ['Sales', 'Orders', 'Lines'];
const SALE_TABS = [...PAGE_TABS, 'Items'];
const CHANGE_TABS = [...SALE_TABS, 'Discounts'];
const MINUTE_TABS = [...SALE_TABS, 'Payments'];
// The order page also shows what has been paid so far.
const VIEW_TABS = [...PAGE_TABS, 'Payments'];
// The last column we write. The formula columns after it are never written.
const LAST = { Lines: 'Emailed At', Payments: 'Note' };
// The column a row is only real once it has.
const KEYS = { Lines: 'Order', Orders: 'Code', Payments: 'Reference' };

// A leading apostrophe stores a string as text: a name like =IMPORTXML() cannot run.
const asText = (value) => (typeof value === 'string' && value !== '' ? `'${value}` : value);

// An unticked checkbox reads as false.
const isBlank = (value) => value === '' || value === false;

function toRows(values) {
  const [headings, ...rows] = values;
  return rows
    .filter((row) => !row.every(isBlank))
    .map((row) => Object.fromEntries(headings.map((heading, i) => [heading, row[i]])));
}

// Where `count` new rows go, as an index into `values`: after the last row with a key, and only on empty
// rows. getLastRow() cannot be used, because formula and checkbox columns make blank rows look used.
function freeRow(values, keyColumn, count, formulas) {
  const [headings] = values;
  const key = headings.indexOf(keyColumn);
  const used = (row) => (row || []).some((value, i) => !formulas.includes(headings[i]) && !isBlank(value));
  let start = values.length;
  while (start > 1 && isBlank(values[start - 1][key])) start--;
  for (let i = start; i < start + count; i++) {
    if (used(values[i])) start = i + 1;
  }
  return start;
}

// The cells from the first changed column to the last, so one write makes the whole change.
function spanOf(headings, current, set) {
  const next = current.slice();
  const columns = Object.keys(set).map((heading) => {
    const i = headings.indexOf(heading);
    if (i < 0) throw new Error(`No column ${heading}`);
    next[i] = set[heading];
    return i;
  });
  const first = Math.min(...columns);
  return { column: first + 1, values: next.slice(first, Math.max(...columns) + 1).map(asText) };
}

const openBook = () => SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));

// The book, and the cells of each tab as last read. Every run of the script starts with these empty.
let book = null;
const seen = {};

function sheetOf(tab) {
  book = book || openBook();
  return book.getSheetByName(tab);
}

function readTab(tab) {
  seen[tab] = sheetOf(tab).getDataRange().getValues();
  return seen[tab];
}

function readTabs(tabs) {
  // Drops what Google remembers from an earlier read in this run.
  SpreadsheetApp.flush();
  const db = Object.fromEntries(tabs.map((tab) => [tab, toRows(readTab(tab))]));
  // Read only when a locker sale asks for it, so nobody else waits for it.
  let lockers;
  return Object.defineProperty(db, 'Lockers', { get: () => (lockers = lockers || toRows(readTab('Lockers'))) });
}

// Adds rows to Orders, Lines or Payments. The first try uses the cells already read. The rows are checked just before
// writing, and if they are not empty the tab is read again.
function append(tab, rows) {
  const sheet = sheetOf(tab);
  for (let tries = 0; tries < 3; tries++) {
    const values = tries ? readTab(tab) : seen[tab];
    const headings = values[0];
    // The headings of the formula columns can break, so stop at our own last one.
    const width = LAST[tab] ? headings.indexOf(LAST[tab]) + 1 : headings.length;
    const formulas = headings.slice(width);
    const start = freeRow(values, KEYS[tab], rows.length, formulas) + 1;
    const spare = start + rows.length - 1 - sheet.getMaxRows();
    if (spare > 0) sheet.insertRowsAfter(sheet.getMaxRows(), spare + 100);
    const range = sheet.getRange(start, 1, rows.length, width);
    if (range.getValues().every((row) => row.every(isBlank))) {
      range.setValues(rows.map((row) => headings.slice(0, width).map((h) => asText(h in row ? row[h] : ''))));
      return;
    }
  }
  throw new Error(`${tab} kept changing`);
}

// Google adds each row whole, so two people at once need no lock. Songs has no formula or checkbox columns to get in the way.
function addSong(row) {
  const sheet = sheetOf('Songs');
  const [headings] = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues();
  sheet.appendRow(headings.map((heading) => asText(heading in row ? row[heading] : '')));
}

// Changes the first row that has the `where` values. Rows are never remembered by number.
function update(tab, where, set) {
  const sheet = sheetOf(tab);
  for (let tries = 0; tries < 3; tries++) {
    const values = tries ? readTab(tab) : seen[tab];
    const headings = values[0];
    const asRow = (cells) => Object.fromEntries(headings.map((heading, i) => [heading, cells[i]]));
    const index = values.findIndex((cells, i) => i > 0 && sameRow(asRow(cells), where));
    if (index < 0) continue;
    // A person may have sorted the tab since it was read.
    const current = sheet.getRange(index + 1, 1, 1, headings.length).getValues()[0];
    if (!sameRow(asRow(current), where)) continue;
    const span = spanOf(headings, current, set);
    sheet.getRange(index + 1, span.column, 1, span.values.length).setValues([span.values]);
    return;
  }
  throw new Error(`Row not found in ${tab}`);
}

// Lines go in before their orders, so a crash leaves no order without its lines.
// Call after readTabs, in the same run.
function write(changes) {
  // So the checks before writing see the Sheet as it is now, not as it was read.
  if (changes.length) SpreadsheetApp.flush();
  ['Lines', 'Orders', 'Payments'].forEach((tab) => {
    const rows = changes.filter((c) => c.row && c.tab === tab).map((c) => c.row);
    if (!rows.length) return;
    append(tab, rows);
    SpreadsheetApp.flush();
  });
  changes.filter((c) => c.where).forEach((c) => {
    update(c.tab, c.where, c.set);
    SpreadsheetApp.flush();
  });
}

if (typeof module !== 'undefined') module.exports = { asText, toRows, freeRow, spanOf };
