const test = require('node:test');
const assert = require('node:assert/strict');
const { typeColours } = require('./setup');

test('each type gets its own colour, blanks are skipped and quotes cannot break a formula', () => {
  const colours = typeColours([['Dinner Dance'], [''], ['Merch'], ['The "Big" One']], '$C2');
  assert.deepEqual(colours.map((c) => c.formula), [
    '=AND($C2="Dinner Dance",N("type colour")=0)',
    '=AND($C2="Merch",N("type colour")=0)',
    '=AND($C2="The ""Big"" One",N("type colour")=0)',
  ]);
  assert.equal(new Set(colours.map((c) => c.colour)).size, 3);
});
