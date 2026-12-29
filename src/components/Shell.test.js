import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Shell from './Shell';

jest.mock('../data/saved', () => {
  const { default: sample } = jest.requireActual('../data/__mocks__/saved');
  return { __esModule: true, default: { ...sample, Resources: [], Merch: [], Articles: [] } };
});

const start = () => render(
  <MemoryRouter>
    <Routes>
      <Route path="/" element={<Shell height={300}>Before you type</Shell>} />
      <Route path="/events" element="The events page" />
    </Routes>
  </MemoryRouter>
);
const input = () => screen.getByLabelText('Terminal command');
const enter = (line) => {
  fireEvent.change(input(), { target: { value: line } });
  fireEvent.submit(input());
};
const editor = () => screen.getByLabelText(/^vim, editing/);
const typeInVim = (letters) => fireEvent.input(editor(), { target: { value: letters } });
const pressInVim = (name) => fireEvent.keyDown(editor(), { key: name });

beforeEach(() => localStorage.clear());

test('runs commands without taking focus first', () => {
  start();
  expect(input()).not.toHaveFocus();
  expect(screen.getByText('Before you type')).toBeInTheDocument();
  enter('cat contact.txt');
  expect(screen.getByRole('link', { name: 'club@example.com' })).toHaveAttribute('href', 'mailto:club@example.com');
  expect(screen.getByRole('link', { name: 'https://example.com/discord' })).toHaveAttribute('target', '_blank');
  enter('clear');
  expect(screen.queryByText('Before you type')).not.toBeInTheDocument();
  expect(screen.getByRole('log')).toBeEmptyDOMElement();
});

test('prints typed HTML as plain text', () => {
  start();
  enter('echo <img src=x>');
  expect(screen.getByRole('log')).toHaveTextContent('<img src=x>');
  expect(screen.queryByRole('img')).not.toBeInTheDocument();
});

test('the up arrow brings back earlier lines, and Tab fills in names', () => {
  start();
  enter('pwd');
  fireEvent.keyDown(input(), { key: 'ArrowUp' });
  expect(input()).toHaveValue('pwd');
  fireEvent.change(input(), { target: { value: 'cat con' } });
  fireEvent.keyDown(input(), { key: 'Tab' });
  expect(input()).toHaveValue('cat contact.txt ');
});

test('open goes to a page', () => {
  start();
  enter('open events');
  expect(screen.getByText('The events page')).toBeInTheDocument();
});

test('vim writes a file that is still there next time', () => {
  const { unmount } = start();
  enter('vim notes.txt');
  expect(editor()).toHaveFocus();
  typeInVim('ihello');
  pressInVim('Enter');
  typeInVim('world');
  expect(screen.getByRole('status')).toHaveTextContent('-- INSERT --');
  pressInVim('Escape');
  typeInVim(':wq');
  pressInVim('Enter');
  expect(input()).toHaveFocus();
  unmount();

  start();
  enter('cat notes.txt');
  expect(screen.getByRole('log')).toHaveTextContent('hello world');
});

test('vim opens the site\'s files but does not save over them', () => {
  start();
  enter('vim contact.txt');
  expect(screen.getByRole('status')).toHaveTextContent('[readonly]');
  typeInVim('dd:w');
  pressInVim('Enter');
  expect(screen.getByRole('status')).toHaveTextContent('E45');
  typeInVim(':q');
  pressInVim('Enter');
  expect(screen.getByRole('status')).toHaveTextContent('E37');
  typeInVim(':q!');
  pressInVim('Enter');
  enter('cat contact.txt');
  expect(screen.getByRole('log')).toHaveTextContent('Email: club@example.com');
});

test('Tab leaves vim, except while inserting', () => {
  start();
  enter('vim notes.txt');
  expect(pressInVim('Tab')).toBe(true);
  typeInVim('i');
  expect(pressInVim('Tab')).toBe(false);
});
