// Reads the tabs into rows and writes changes back. Only this file and setup.js know about Google Sheets.

const TABS = ['Types', 'Sales', 'Items', 'Orders', 'Lines', 'Payments', 'Discounts'];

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

function readAll() {
  const book = openBook();
  return Object.fromEntries(TABS.map((tab) => [tab, toRows(book.getSheetByName(tab).getDataRange().getValues())]));
}

// Adds rows to Orders or Lines.
function append(tab, rows) {
  const sheet = openBook().getSheetByName(tab);
  const formulas = tab === 'Lines' ? ['Sale', 'Status'] : [];
  for (let tries = 0; tries < 3; tries++) {
    const values = sheet.getDataRange().getValues();
    const headings = values[0];
    // The formula columns are last and are never written.
    const width = formulas.length ? headings.indexOf(formulas[0]) : headings.length;
    const start = freeRow(values, tab === 'Lines' ? 'Order' : 'Code', rows.length, formulas) + 1;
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

// Changes the first row that has the `where` values. Rows are never remembered by number.
function update(tab, where, set) {
  const sheet = openBook().getSheetByName(tab);
  for (let tries = 0; tries < 3; tries++) {
    const values = sheet.getDataRange().getValues();
    const headings = values[0];
    const asRow = (cells) => Object.fromEntries(headings.map((heading, i) => [heading, cells[i]]));
    const index = values.findIndex((cells, i) => i > 0 && sameRow(asRow(cells), where));
    if (index < 0) break;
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
function write(changes) {
  ['Lines', 'Orders'].forEach((tab) => {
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
