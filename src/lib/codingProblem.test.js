import vm from 'vm';
import codingProblems from '../data/codingProblems';
import { workerSource } from './codeRunner';
import { judge, LANGUAGES, programFor, stubFor } from './codePrograms';
import { dayNumber } from './puzzleDay';
import { problemFor } from './codingProblem';

const { length } = codingProblems;
const TYPES = ['int', 'double', 'bool', 'string', 'int[]', 'string[]'];
const dayAfter = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);

function fits(value, type) {
  if (type.endsWith('[]')) return Array.isArray(value) && value.every((item) => fits(item, type.slice(0, -2)));
  if (type === 'int') return Number.isInteger(value) && Math.abs(value) < 2 ** 31;
  return typeof value === { double: 'number', bool: 'boolean', string: 'string' }[type];
}

// The other languages need their compilers, so only JavaScript runs here.
function passedBy(code, problem) {
  const entries = [];
  const postMessage = (message) => message.entry && entries.push(message.entry);
  vm.runInNewContext(workerSource('run', problem, code), { postMessage, console: {} }, { timeout: 1000 });
  return judge(problem, entries).filter(({ passed }) => passed).length;
}

test('has at least 40 problems, none of them twice', () => {
  expect(length).toBeGreaterThanOrEqual(40);
  expect(new Set(codingProblems.map(({ name }) => name)).size).toBe(length);
});

test('neighbours differ in topic, and so do the last and the first', () => {
  const repeats = codingProblems.filter(({ topic }, index) => topic === codingProblems[(index + 1) % length].topic);
  expect(repeats).toEqual([]);
});

describe.each(codingProblems.map((problem) => [problem.title, problem]))('%s', (_, problem) => {
  const { topic, text, hint, params, returns, tests, solutions } = problem;

  test('is filled in, with 4 to 8 tests that fit its types', () => {
    expect([topic, text, hint].every((words) => words?.trim())).toBe(true);
    expect(tests.length).toBeGreaterThanOrEqual(4);
    expect(tests.length).toBeLessThanOrEqual(8);
    expect([...params.map(([, type]) => type), returns].filter((type) => !TYPES.includes(type))).toEqual([]);
    const wrong = tests.filter(({ args, result }) => (
      args.length !== params.length || !fits(result, returns) || !args.every((value, i) => fits(value, params[i][1]))
    ));
    expect(wrong).toEqual([]);
  });

  test('has a solution in every language', () => {
    expect(Object.keys(solutions)).toEqual(Object.keys(LANGUAGES));
    ['python', 'cpp', 'java'].forEach((language) => {
      expect(solutions[language]).toMatch(stubFor(problem, language).split('\n')[0]);
      expect(programFor(problem, language, solutions[language], 'token')).toMatch(solutions[language]);
    });
  });

  test('its JavaScript solution passes every test, and the empty function none', () => {
    expect(passedBy(solutions.javascript, problem)).toBe(tests.length);
    expect(passedBy(stubFor(problem, 'javascript'), problem)).toBe(0);
  });
});

test('steps through the whole list a day at a time, then starts again', () => {
  const start = '2027-01-15';
  const first = codingProblems.indexOf(problemFor(start));
  const picked = Array.from({ length: length + 1 }, (_, count) => problemFor(dayAfter(start, count)));
  expect(picked).toEqual(picked.map((_, count) => codingProblems[(first + count) % length]));
});
