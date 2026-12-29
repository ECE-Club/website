import '@testing-library/jest-dom';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import CircuitPuzzle from './CircuitPuzzle';
import { layout } from './CircuitDiagram';
import { SWITCHES, circuitFor, depthsOf } from '../lib/circuit';

const DAY = '2027-01-15';
const YESTERDAY = '2027-01-14';
const { answer } = circuitFor(DAY);
const wrong = Array.from({ length: 32 }, (_, n) => n.toString(2).padStart(5, '0')).filter((setting) => setting !== answer);

const save = (value) => localStorage.setItem('puzzle-circuit', JSON.stringify(value));
const saved = () => JSON.parse(localStorage.getItem('puzzle-circuit'));
const switchFor = (name) => screen.getByRole('switch', { name: `Switch ${name}` });
const button = (name) => screen.getByRole('button', { name });
const tryRows = () => within(screen.getByRole('table')).getAllByRole('row').slice(1);

function set(setting) {
  SWITCHES.forEach((name, i) => {
    if ((switchFor(name).getAttribute('aria-checked') === 'true') !== (setting[i] === '1')) fireEvent.click(switchFor(name));
  });
}

const nextStep = () => act(() => { jest.advanceTimersByTime(700); });
const valuesShown = () => within(screen.getByRole('img')).queryAllByText(/^[01]$/).length;

function run(setting) {
  set(setting);
  jest.useFakeTimers();
  fireEvent.click(button('Run'));
  for (let step = 0; step < 4; step++) nextStep();
  jest.useRealTimers();
}

beforeEach(() => localStorage.clear());
afterEach(() => {
  delete navigator.clipboard;
  jest.useRealTimers();
});

test('the diagram follows the switches, but the gates wait for Run', () => {
  render(<CircuitPuzzle day={DAY} />);
  const lit = () => within(screen.getByRole('img')).queryAllByText('1').length;
  expect(lit()).toBe(0);
  const before = valuesShown();
  fireEvent.click(switchFor('A'));
  expect(lit()).toBeGreaterThan(0);
  expect(valuesShown()).toBe(before);
});

test('Run sends the signal down a row at a time, then gives the result', () => {
  jest.useFakeTimers();
  render(<CircuitPuzzle day={DAY} />);
  set(wrong[3]);
  const rowCount = Math.max(...Object.values(depthsOf(circuitFor(DAY))));
  const counts = [valuesShown()];
  fireEvent.click(button('Run'));
  for (let row = 1; row <= rowCount; row++) {
    nextStep();
    counts.push(valuesShown());
    expect(screen.getByRole('status')).toHaveTextContent('Running...');
  }
  expect(counts).toEqual([...new Set(counts)].sort((a, b) => a - b));

  // Nothing can be changed, or tried twice, while it runs.
  fireEvent.click(switchFor('A'));
  fireEvent.click(button('Run'));
  expect(saved().play).toEqual([wrong[3]]);
  nextStep();
  expect(screen.getByRole('status')).toHaveTextContent(/^Try 1:/);
  expect(valuesShown()).toBe(counts[rowCount]);

  fireEvent.click(switchFor('A'));
  expect(valuesShown()).toBe(counts[0]);
});

test('a win is kept if the page closes while it runs', () => {
  const { unmount } = render(<CircuitPuzzle day={DAY} />);
  set(answer);
  fireEvent.click(button('Run'));
  expect(screen.queryByText(/^Streak/)).not.toBeInTheDocument();
  unmount();
  render(<CircuitPuzzle day={DAY} />);
  expect(screen.getByRole('status')).toHaveTextContent('Solved in 1 of 4 tries.');
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
});

test('says nothing about the lights until Run is pressed', () => {
  render(<CircuitPuzzle day={DAY} />);
  set(answer);
  expect(screen.getByRole('status')).toHaveTextContent('You have 4 tries.');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(localStorage).toHaveLength(0);
});

test('a miss is listed and saved, and comes back after a reload', () => {
  const { unmount } = render(<CircuitPuzzle day={DAY} />);
  run(wrong[3]);
  expect(screen.getByRole('status')).toHaveTextContent(/^Try 1: .*did not match.* 3 tries left\.$/);
  expect(tryRows()).toHaveLength(1);
  expect(tryRows()[0]).toHaveTextContent('✗ miss');
  expect(saved().play).toEqual([wrong[3]]);
  unmount();
  render(<CircuitPuzzle day={DAY} />);
  expect(tryRows()).toHaveLength(1);
});

test('running a setting again does not use a try', () => {
  render(<CircuitPuzzle day={DAY} />);
  run(wrong[0]);
  fireEvent.click(button('Run'));
  expect(screen.getByRole('status')).toHaveTextContent('already tried');
  expect(tryRows()).toHaveLength(1);
});

test('a win shows the answer with its values, locks the switches and adds to the streak', () => {
  save({ day: YESTERDAY, play: ['00000'], solvedOn: YESTERDAY, streak: 2 });
  render(<CircuitPuzzle day={DAY} />);
  run(wrong[1]);
  run(answer);
  expect(screen.getByRole('status')).toHaveTextContent('Solved in 2 of 4 tries.');
  expect(screen.getByText('Streak: 3 days')).toBeInTheDocument();
  SWITCHES.forEach((name, i) => {
    expect(switchFor(name)).toBeDisabled();
    expect(switchFor(name)).toHaveAttribute('aria-checked', String(answer[i] === '1'));
  });
  expect(screen.getByText(/^G1 = .* \((on|off)\)$/)).toBeInTheDocument();
  expect(screen.queryByText('Run')).not.toBeInTheDocument();
});

test('the fourth miss ends the puzzle and shows the answer', () => {
  save({ day: YESTERDAY, solvedOn: YESTERDAY, streak: 2 });
  render(<CircuitPuzzle day={DAY} />);
  wrong.slice(0, 4).forEach(run);
  expect(screen.getByRole('status')).toHaveTextContent('Out of tries. The answer is A');
  expect(screen.queryByText(/^Streak/)).not.toBeInTheDocument();
  expect(switchFor('A')).toBeDisabled();
  expect(saved().solvedOn).toBe(YESTERDAY);
});

test.each([
  ['not a list', 'abc'], ['a wrong setting', ['2']], ['not text', [null, {}]], ['a repeat', ['00000', '00000']],
  ['too many tries', wrong.slice(0, 5)], ['a try after the answer', [answer, wrong[0]]],
])('ignores saved play that is %s', (_, play) => {
  save({ day: DAY, play });
  render(<CircuitPuzzle day={DAY} />);
  expect(screen.getByRole('status')).toHaveTextContent('You have 4 tries.');
});

test('copies a result that does not give the answer away', async () => {
  const writeText = jest.fn().mockResolvedValue();
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  render(<CircuitPuzzle day={DAY} />);
  run(wrong[0]);
  run(answer);
  fireEvent.click(button('Copy result'));
  expect(await screen.findByText(/Result copied/)).toBeInTheDocument();
  expect(writeText.mock.calls[0][0]).toMatch(
    /^ECE Circuit 2027-01-15\n2\/4\n[🟩⬛]{2,3}\n🟩{2,3}\nStreak: 1\nhttps:\/\/ece\.skule\.ca\/puzzles$/u
  );
});

test('shows the result to copy by hand when the clipboard is missing', async () => {
  save({ day: DAY, play: wrong.slice(0, 4) });
  render(<CircuitPuzzle day={DAY} />);
  fireEvent.click(button('Copy result'));
  expect((await screen.findByRole('textbox', { name: 'Result' })).value).toMatch(/^ECE Circuit 2027-01-15\nX\/4\n/);
});

test('no wire goes through a gate or shares a line with another wire', () => {
  const between = (number, a, b) => number > Math.min(a, b) && number < Math.max(a, b);
  const overlap = (a1, a2, b1, b2) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) >= Math.max(Math.min(a1, a2), Math.min(b1, b2));
  for (let i = 0; i < 100; i++) {
    const { gates, wires } = layout(circuitFor(new Date(Date.parse(DAY) + i * 86400000).toISOString().slice(0, 10)));
    const lines = Object.keys(wires).flatMap((name) => wires[name].map((line) => ({ name, ...line })));
    const problems = lines.filter((a) => (
      gates.some(({ x, y }) => (a.x1 === a.x2
        ? between(a.x1, x - 20, x + 20) && a.y1 !== a.y2 && Math.min(a.y1, a.y2) < y + 44 && Math.max(a.y1, a.y2) > y
        : between(a.y1, y, y + 44) && overlap(a.x1, a.x2, x - 20, x + 20)))
      || lines.some((b) => a.name !== b.name && (
        (a.x1 === a.x2 && b.x1 === b.x2 && Math.abs(a.x1 - b.x1) < 7 && overlap(a.y1, a.y2, b.y1, b.y2))
        || (a.y1 === a.y2 && b.y1 === b.y2 && Math.abs(a.y1 - b.y1) < 7 && overlap(a.x1, a.x2, b.x1, b.x2))
      ))
    ));
    expect(problems).toEqual([]);
  }
});
