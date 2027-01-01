const test = require('node:test');
const assert = require('node:assert/strict');
const { typeColours, setupTab } = require('./setup');

// One tab with the given headings, and no spare columns.
function tab(name, headings) {
  const sheet = {
    bold: [], columns: headings.length,
    getName: () => name, getLastRow: () => 1, getLastColumn: () => headings.length, getMaxColumns: () => sheet.columns,
    insertColumnAfter: () => { sheet.columns++; }, getMaxRows: () => 1000, setFrozenRows: () => {},
    getRange: (row, column) => {
      const range = {
        getValues: () => [headings.slice()],
        setValue: (value) => { assert.ok(column <= sheet.columns); headings[column - 1] = value; return range; },
        setFontWeight: () => { sheet.bold.push(headings[column - 1]); return range; },
        setNumberFormat: () => range,
      };
      return range;
    },
  };
  return { headings, sheet, book: { getSheetByName: () => sheet } };
}

test('setup adds a newer heading after the last column, in bold', () => {
  const old = tab('Discounts', ['Code', 'Sale', 'Item', 'Off', 'Limit']);
  setupTab(old.book, 'Discounts');
  assert.deepEqual(old.headings, ['Code', 'Sale', 'Item', 'Off', 'Limit', 'Expires']);
  assert.deepEqual(old.sheet.bold, ['Expires']);
});

test('setup still stops on a missing Lines heading, whose formula columns must stay last', () => {
  const old = tab('Lines', ['Token', 'Order']);
  assert.throws(() => setupTab(old.book, 'Lines'), /no column Item/);
  assert.deepEqual(old.headings, ['Token', 'Order']);
});

test('each type gets its own colour, blanks are skipped and quotes cannot break a formula', () => {
  const colours = typeColours([['Dinner Dance'], [''], ['Merch'], ['The "Big" One']], '$C2');
  assert.deepEqual(colours.map((c) => c.formula), [
    '=AND($C2="Dinner Dance",N("type colour")=0)',
    '=AND($C2="Merch",N("type colour")=0)',
    '=AND($C2="The ""Big"" One",N("type colour")=0)',
  ]);
  assert.equal(new Set(colours.map((c) => c.colour)).size, 3);
});
