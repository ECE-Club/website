const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('./sheet');

test('asText: every string is written as text, so nothing runs as a formula or loses zeros', () => {
  assert.equal(s.asText('=IMPORTXML("x")'), '\'=IMPORTXML("x")');
  assert.equal(s.asText('000123'), "'000123");
  assert.equal(s.asText("'quoted"), "''quoted");
  assert.equal(s.asText(''), '');
  assert.equal(s.asText(5), 5);
  assert.equal(s.asText(false), false);
  const date = new Date();
  assert.equal(s.asText(date), date);
});

test('toRows: rows keyed by heading, blank and unticked rows dropped', () => {
  const values = [['Code', 'Admitted'], ['A', false], ['', false], ['', true]];
  assert.deepEqual(s.toRows(values), [{ Code: 'A', Admitted: false }, { Code: '', Admitted: true }]);
});

test('freeRow: after the last key, past anything typed, ignoring formula columns', () => {
  const values = [['Order', 'Person', 'Admitted', 'Status'], ['A', 'x', false, 'paid'], ['', '', false, ''], ['', '', false, '']];
  assert.equal(s.freeRow(values, 'Order', 2, []), 2);
  assert.equal(s.freeRow(values.slice(0, 1), 'Order', 1, []), 1);
  const typed = [...values, ['', 'half typed', false, '']];
  assert.equal(s.freeRow(typed, 'Order', 2, []), 2);
  assert.equal(s.freeRow(typed, 'Order', 3, []), 5);
  const formula = [values[0], ['', '', false, '#N/A']];
  assert.equal(s.freeRow(formula, 'Order', 1, ['Status']), 1);
});

test('spanOf: one block of cells from the first changed column to the last, as text', () => {
  const headings = ['Code', 'Status', 'Created', 'Paid At', 'Paid Reference', 'Note'];
  const current = ['A', 'waiting', 'then', '', '', 'n'];
  assert.deepEqual(s.spanOf(headings, current, { Status: 'paid', 'Paid Reference': '007' }), {
    column: 2,
    values: ["'paid", "'then", '', "'007"],
  });
  assert.throws(() => s.spanOf(headings, current, { Nope: 1 }), /Nope/);
});
