import { judge, literal, programFor, readableError, readOutput, stubFor } from './codePrograms';

const problem = {
  name: 'pick',
  params: [['words', 'string[]'], ['index', 'int']],
  returns: 'string',
  tests: [{ args: [['a', 'b'], 1], result: 'b' }, { args: [[], -1], result: '' }],
};

test('writes the start of the function in each language', () => {
  expect(stubFor(problem, 'python')).toMatch('def pick(words: list[str], index: int) -> str:');
  expect(stubFor(problem, 'cpp')).toMatch('string pick(vector<string> words, int index) {');
  expect(stubFor(problem, 'java')).toMatch('static String pick(String[] words, int index) {');
  expect(stubFor(problem, 'javascript')).toMatch('function pick(words, index) {');
  expect(stubFor({ ...problem, returns: 'int[]' }, 'java')).toMatch('return new int[0];');
  expect(stubFor({ ...problem, returns: 'string[]' }, 'cpp')).toMatch('return {};');
});

test('escapes text for each language', () => {
  const text = 'a"b\\c$\né😀';
  expect(literal(text, 'string', 'python')).toBe('"a\\U00000022b\\U0000005cc$\\U0000000a\\U000000e9\\U0001f600"');
  expect(literal(text, 'string', 'cpp')).toBe('"a\\042b\\134c$\\012\\303\\251\\360\\237\\230\\200"');
  expect(literal(text, 'string', 'java')).toBe('"a\\042b\\134c$\\012\\u00e9\\ud83d\\ude00"');
});

test('writes numbers, true and false, and lists for each language', () => {
  expect(literal(-9, 'double', 'java')).toBe('-9.0');
  expect(literal(0.8, 'double', 'cpp')).toBe('0.8');
  expect(literal(true, 'bool', 'python')).toBe('True');
  expect(literal(true, 'bool', 'java')).toBe('true');
  expect(literal([], 'int[]', 'python')).toBe('[]');
  expect(literal([], 'string[]', 'java')).toBe('new String[]{}');
  expect(literal([1, -2], 'int[]', 'cpp')).toBe('vector<int>{1, -2}');
});

test('calls the function once for each test', () => {
  expect(programFor(problem, 'python', 'CODE', 'token')).toMatch('_run_token(lambda: pick(["a", "b"], 1))');
  expect(programFor(problem, 'cpp', 'CODE', 'token')).toMatch('string value = pick(vector<string>{}, -1);');
  expect(programFor(problem, 'java', 'CODE', 'token')).toMatch('String value = Solution.pick(new String[]{"a", "b"}, 1);');
});

test('keeps the visitor\'s line numbers, also when Java imports move to the top', () => {
  const lineOf = (language, code, found) => programFor(problem, language, code, 'token').split('\n').indexOf(found) + 1;
  expect(lineOf('python', 'one\ntwo', 'two')).toBe(3);
  expect(lineOf('java', 'import java.math.BigInteger;\ntwo', 'two')).toBe(3);
  expect(programFor(problem, 'java', 'import java.math.BigInteger;\ntwo', 'token')).toMatch(/^import .*BigInteger; class Solution {\n\ntwo\n/);
  expect(programFor(problem, 'cpp', 'one', 'token')).toMatch('#line 1 "your code"\none\n');

  expect(readableError('  File "/app/output.s", line 3\nafter function definition on line 2', 'python')).toBe('line 2\nafter function definition on line 1');
  expect(readableError('<source>:3: error: x\nprog.java:4: error: y', 'java')).toBe('line 2: error: x\nline 3: error: y');
  const colourful = '\u001b[01m\u001b[Kyour code:2:10:\u001b[m\u001b[K \u001b[01;31m\u001b[Kerror: \u001b[m\u001b[Kx';
  expect(readableError(colourful, 'cpp')).toBe('line 2: error: x');
});

test('tells results from the visitor\'s own prints', () => {
  expect(readOutput('hi\nno newline token="b"\ntoken!"Error: oops"\ntoken#\n', 'token')).toEqual({
    entries: [{ value: '"b"' }, { error: 'Error: oops' }], timedOut: true, output: 'hi\nno newline',
  });
});

test('compares whole numbers exactly and decimals with some room', () => {
  const passes = (returns, value, result) => judge({ returns, tests: [{ result }] }, [{ value }])[0].passed;
  expect(passes('double', '0.30000000000000004', 0.3)).toBe(true);
  expect(passes('double', '0.31', 0.3)).toBe(false);
  expect(passes('int', '2.0000000001', 2)).toBe(false);
  expect(passes('int', 'true', 1)).toBe(false);
  expect(passes('int', 'NaN', 0)).toBe(false);
  expect(passes('string', '"4"', '4')).toBe(true);
  expect(passes('string', '4', '4')).toBe(false);
  expect(passes('int[]', '[1, 2]', [1, 2])).toBe(true);
  expect(passes('int[]', '[1,2,3]', [1, 2])).toBe(false);
  expect(passes('int[]', 'null', [])).toBe(false);
  expect(passes('string[]', '{}', [])).toBe(false);
});
