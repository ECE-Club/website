import codingProblems from '../data/codingProblems';
import { dayNumber } from './puzzleDay';
import { problemFor } from './codingProblem';

const { length } = codingProblems;
const dayAfter = (day, count) => new Date((dayNumber(day) + count) * 86400000).toISOString().slice(0, 10);

test('has at least 60 problems, none of them twice', () => {
  expect(length).toBeGreaterThanOrEqual(60);
  expect(new Set(codingProblems.map(({ slug }) => slug)).size).toBe(length);
});

test('every problem is filled in and its slug fits a LeetCode address', () => {
  const broken = codingProblems.filter(({ title, slug, topic, hint }) => (
    ![title, topic, hint].every((text) => text?.trim()) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)
  ));
  expect(broken).toEqual([]);
});

test('neighbours differ in topic, and so do the last and the first', () => {
  const repeats = codingProblems.filter(({ topic }, index) => topic === codingProblems[(index + 1) % length].topic);
  expect(repeats).toEqual([]);
});

test('steps through the whole list a day at a time, then starts again', () => {
  const start = '2027-01-15';
  const first = codingProblems.indexOf(problemFor(start));
  const picked = Array.from({ length: length + 1 }, (_, count) => problemFor(dayAfter(start, count)));
  expect(picked).toEqual(picked.map((_, count) => codingProblems[(first + count) % length]));
});

test('gives the same problem all day', () => {
  expect(problemFor('2027-01-15')).toBe(problemFor('2027-01-15'));
});
