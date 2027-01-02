import { act, renderHook } from '@testing-library/react';
import usePuzzleProgress from './usePuzzleProgress';
import { track } from '../lib/track';

jest.mock('../lib/track', () => ({ track: jest.fn() }));

const open = (day, name = 'sample') => renderHook(() => usePuzzleProgress(name, day)).result;

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test('keeps the day\'s play after a reload and drops it the next day', () => {
  const first = open('2027-01-15');
  expect(first.current.play).toBeUndefined();
  act(() => first.current.setPlay({ tries: 1 }));
  expect(open('2027-01-15').current.play).toEqual({ tries: 1 });
  expect(open('2027-01-16').current.play).toBeUndefined();
});

test('the streak counts each day once and restarts after a missed day', () => {
  const solve = (day) => {
    const progress = open(day);
    act(() => progress.current.solve());
    return progress.current.streak;
  };
  expect(solve('2027-01-15')).toBe(1);
  expect(solve('2027-01-15')).toBe(1);
  expect(solve('2027-01-16')).toBe(2);
  expect(solve('2027-01-18')).toBe(1);
});

test('puzzles do not share a streak', () => {
  const one = open('2027-01-15', 'one');
  act(() => one.current.solve());
  expect(open('2027-01-15', 'two').current).toMatchObject({ solved: false, streak: 0 });
});

test('a tab left open does not undo a solve from another tab', () => {
  const oldTab = open('2027-01-15');
  const newTab = open('2027-01-15');
  act(() => newTab.current.solve());
  act(() => oldTab.current.setPlay({ tries: 1 }));
  expect(open('2027-01-15').current).toMatchObject({ solved: true, streak: 1 });
});

test('works when storage is blocked or holds something unreadable', () => {
  localStorage.setItem('puzzle-sample', '{oops');
  expect(open('2027-01-15').current.streak).toBe(0);

  const blocked = () => { throw new Error('blocked'); };
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  const progress = open('2027-01-15');
  act(() => progress.current.solve({ tries: 2 }));
  expect(progress.current).toMatchObject({ solved: true, streak: 1, play: { tries: 2 } });
});

test('counts a start and a solve once a day', () => {
  track.mockClear();
  const progress = open('2027-01-15');
  act(() => progress.current.setPlay({ tries: 1 }));
  act(() => progress.current.setPlay({ tries: 2 }));
  act(() => progress.current.solve());
  act(() => progress.current.solve());
  expect(track.mock.calls).toEqual([['sample_puzzle_started'], ['sample_puzzle_solved']]);
});
