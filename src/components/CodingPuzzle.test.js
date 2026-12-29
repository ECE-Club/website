import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CodingPuzzle from './CodingPuzzle';
import { stubFor } from '../lib/codePrograms';
import { problemFor } from '../lib/codingProblem';
import { runCode } from '../lib/codeRunner';

jest.mock('../lib/codeRunner', () => ({ runCode: jest.fn() }));

const DAY = '2027-01-15';
const NEXT_DAY = '2027-01-16';
const problem = problemFor(DAY);
const stub = stubFor(problem, 'python');
const rightAnswers = ({ tests }) => tests.map(() => ({ passed: true, returned: '1' }));

const button = (name) => screen.getByRole('button', { name });
const editor = () => screen.getByRole('textbox', { name: 'Your code' });
const status = () => screen.getByRole('status');
const choose = (language) => userEvent.selectOptions(screen.getByRole('combobox', { name: 'Language' }), language);
const write = (value) => fireEvent.change(editor(), { target: { value } });
const runTests = async () => {
  userEvent.click(button('Run tests'));
  await screen.findByRole('heading', { name: 'Test results' });
};

beforeEach(() => {
  localStorage.clear();
  runCode.mockClear();
  runCode.mockImplementation(async (language, code, today) => ({ results: rightAnswers(today) }));
  jest.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(() => jest.restoreAllMocks());

test('shows the problem, a start for the code and no links', () => {
  render(<CodingPuzzle day={DAY} />);
  expect(screen.getByRole('heading', { name: problem.title })).toBeInTheDocument();
  expect(editor()).toHaveValue(stub);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

test('keeps the hint hidden until asked for', () => {
  render(<CodingPuzzle day={DAY} />);
  expect(screen.getByText(`Hint: ${problem.hint}`)).not.toBeVisible();
  userEvent.click(button('Show hint'));
  expect(button('Hide hint')).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(`Hint: ${problem.hint}`)).toBeVisible();
});

test('shows what went wrong, as text', async () => {
  runCode.mockImplementation(async () => ({
    output: 'my print',
    results: [{ passed: false, returned: '"<b>no</b>"' }, { passed: false, error: 'TypeError: oops' }, ...rightAnswers(problem).slice(2)],
  }));
  render(<CodingPuzzle day={DAY} />);
  await runTests();
  const count = problem.tests.length;
  expect(status()).toHaveTextContent(`${count - 2} of ${count} tests passed.`);
  expect(screen.getByText('You returned: "<b>no</b>"')).toBeInTheDocument();
  expect(screen.getByText('TypeError: oops')).toBeInTheDocument();
  expect(screen.getByText('my print')).toBeInTheDocument();
  expect(screen.queryByText(/^Streak/)).not.toBeInTheDocument();
});

test('shows why the code could not run', async () => {
  runCode.mockImplementation(async () => ({ results: [{ passed: true, returned: '1' }], error: 'Your code took too long.', details: 'line 3' }));
  render(<CodingPuzzle day={DAY} />);
  userEvent.click(button('Run tests'));
  expect(await screen.findByText('Your code took too long.')).toBe(status());
  expect(screen.getByText('line 3')).toBeInTheDocument();
  expect(screen.queryByText(/^Streak/)).not.toBeInTheDocument();
});

test('runs the code in the box, and a solve is still there after a reload', async () => {
  const { unmount } = render(<CodingPuzzle day={DAY} />);
  write('my code');
  await runTests();
  expect(runCode).toHaveBeenLastCalledWith('python', 'my code', problem);
  expect(status()).toHaveTextContent('Solved for today. A new problem comes at 4 am Toronto time.');

  unmount();
  render(<CodingPuzzle day={DAY} />);
  expect(editor()).toHaveValue('my code');
  expect(status()).toHaveTextContent('Solved for today');
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
});

test('ignores saved code that is unreadable or for another problem', () => {
  [{ name: problem.name, code: { python: 5 } }, { name: problem.name }, { name: 'other', code: { python: 'old' } }, null].forEach((play) => {
    localStorage.setItem('puzzle-coding', JSON.stringify({ day: DAY, play }));
    const { unmount } = render(<CodingPuzzle day={DAY} />);
    expect(editor()).toHaveValue(stub);
    unmount();
  });
});

test('keeps code for each language, and the language itself for the next day', () => {
  const { unmount } = render(<CodingPuzzle day={DAY} />);
  write('my python');
  choose('C++');
  expect(editor()).toHaveValue(stubFor(problem, 'cpp'));
  write('my c++');
  choose('Python');
  expect(editor()).toHaveValue('my python');
  choose('C++');
  expect(editor()).toHaveValue('my c++');
  expect(screen.getByText(/sent to Compiler Explorer or Wandbox/)).toBeInTheDocument();
  expect(runCode).not.toHaveBeenCalled();

  unmount();
  render(<CodingPuzzle day={NEXT_DAY} />);
  expect(editor()).toHaveValue(stubFor(problemFor(NEXT_DAY), 'cpp'));
});

test('starts in Python when the saved language is unknown', () => {
  localStorage.setItem('puzzle-coding-language', 'cobol');
  render(<CodingPuzzle day={DAY} />);
  expect(editor()).toHaveValue(stub);
});

test('reset asks first', () => {
  render(<CodingPuzzle day={DAY} />);
  write('my code');
  window.confirm.mockReturnValueOnce(false);
  userEvent.click(button('Reset code'));
  expect(editor()).toHaveValue('my code');
  userEvent.click(button('Reset code'));
  expect(editor()).toHaveValue(stub);
});

test('looking at the solution first does not count, even after a reload', async () => {
  const { unmount } = render(<CodingPuzzle day={DAY} />);
  window.confirm.mockReturnValueOnce(false);
  userEvent.click(button('Show solution'));
  expect(screen.getByText('One solution in Python')).not.toBeVisible();
  userEvent.click(button('Show solution'));
  expect(screen.getByText('One solution in Python')).toBeVisible();

  unmount();
  render(<CodingPuzzle day={DAY} />);
  await runTests();
  expect(status()).toHaveTextContent('today does not count towards your streak');
  expect(screen.queryByText(/^Streak/)).not.toBeInTheDocument();
});

test('the solution is free after solving', async () => {
  render(<CodingPuzzle day={DAY} />);
  await runTests();
  userEvent.click(button('Show solution'));
  expect(window.confirm).not.toHaveBeenCalled();
  expect(screen.getByText('One solution in Python')).toBeVisible();
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
});

test('the next day starts fresh and the streak carries on', async () => {
  const { rerender } = render(<CodingPuzzle key={DAY} day={DAY} />);
  await runTests();
  rerender(<CodingPuzzle key={NEXT_DAY} day={NEXT_DAY} />);
  expect(status()).toBeEmptyDOMElement();
  expect(editor()).toHaveValue(stubFor(problemFor(NEXT_DAY), 'python'));
  expect(screen.getByText('Streak: 1 day')).toBeInTheDocument();
  await runTests();
  expect(screen.getByText('Streak: 2 days')).toBeInTheDocument();
});
