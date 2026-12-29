import { openVim, press, selection, toText } from './vim';

// "<Esc>" and other names in angle brackets are one key; everything else is one key per letter.
const NAMES = { Esc: 'Escape', CR: 'Enter', BS: 'Backspace' };
const type = (text, keys) => Array.from(keys.matchAll(/<([\w-]+)>|([^])/g), ([, name, letter]) => letter ?? (NAMES[name] || name))
  .reduce(press, openVim(text));
const after = (text, keys) => type(text, keys).lines.join('\n');

test.each([
  ['inserting', 'cat', 'iX<Esc>', 'Xcat'],
  ['appending', 'cat', 'AX<CR>Y<Esc>', 'catX\nY'],
  ['opening lines', 'a\nb', 'jOx<Esc>oy<Esc>', 'a\nx\ny\nb'],
  ['backspace joining lines', 'a\nb', 'ji<BS><Esc>', 'ab'],
  ['x with a count', 'abcdef', '3x', 'def'],
  ['dd', 'a\nb\nc', 'jdd', 'a\nc'],
  ['dd on the only line', 'a', 'dd', ''],
  ['2dd', 'a\nb\nc', '2dd', 'c'],
  ['dj', 'a\nb\nc', 'dj', 'c'],
  ['dw', 'one two three', 'wdw', 'one three'],
  ['dw on the last word of a line', 'one two\nthree', 'wdw', 'one \nthree'],
  ['d2w', 'one two three', 'd2w', 'three'],
  ['de', 'one two', 'de', ' two'],
  ['db', 'one two', 'wdb', 'two'],
  ['d$ and D', 'one two\nsix', 'wd$j0D', 'one \n'],
  ['dG', 'a\nb\nc', 'jdG', 'a'],
  ['dgg', 'a\nb\nc', 'jdgg', 'c'],
  ['cw keeps the space', 'one two', 'cwsix<Esc>', 'six two'],
  ['ciw', 'one two', 'lciwsix<Esc>', 'six two'],
  ['cc', 'one\ntwo', 'ccsix<Esc>', 'six\ntwo'],
  ['dt and df', 'a(b)c', 'dt)', ')c'],
  ['r, with a space too', 'cat', 'rbl r ', 'ba '],
  ['~', 'cat', '~~', 'CAt'],
  ['J', 'a\n  b', 'J', 'a b'],
  ['yyp', 'a\nb', 'yyp', 'a\na\nb'],
  ['ywP', 'one two', 'ywP', 'one one two'],
  ['xp swaps letters', 'ab', 'xp', 'ba'],
  ['ddp swaps lines', 'a\nb', 'ddp', 'b\na'],
  ['visual delete', 'abcdef', 'lvld', 'adef'],
  ['visual line delete', 'a\nb\nc', 'Vjd', 'c'],
  ['undo', 'a\nb', 'ddix<Esc>uu', 'a\nb'],
  ['redo', 'a\nb', 'ddu<C-r>', 'b'],
  ['dot after a delete', 'a\nb\nc', 'dd.', 'c'],
  ['dot after an insert', 'a', 'Ax<Esc>..', 'axxx'],
  ['escape drops a half-typed command', 'a\nb', 'd<Esc>d<Esc>x', '\nb'],
  ['arrow keys', 'ab\ncd', '<ArrowDown><ArrowRight>x', 'ab\nc'],
])('%s', (name, text, keys, result) => {
  expect(after(text, keys)).toBe(result);
});

test.each([
  ['w across lines', 'one\ntwo', 'w', [1, 0]],
  ['e', 'one two', 'ee', [0, 6]],
  ['G and gg', 'a\nb\nc', 'Gggj', [1, 0]],
  ['a line number', 'a\nb\nc', ':3<CR>', [2, 0]],
  ['search, then n round to the first', 'x\na cat\ncat', '/cat<CR>nn', [1, 2]],
  ['the cursor stays on the last letter', 'abc', '$l', [0, 2]],
])('moves with %s', (name, text, keys, [row, col]) => {
  expect(type(text, keys)).toMatchObject({ row, col });
});

test('asks for the file to be written or closed', () => {
  expect(type('a', ':w<CR>').effect).toEqual({ write: true, name: undefined });
  expect(type('a', ':w b.txt<CR>').effect).toEqual({ write: true, name: 'b.txt' });
  expect(type('a', 'x:wq<CR>').effect).toMatchObject({ write: true, quit: true });
  expect(type('a', 'ZZ').effect).toMatchObject({ write: true, quit: true });
  expect(type('a', ':q<CR>').effect).toEqual({ quit: true });
});

test(':q refuses to lose changes, and :q! does not', () => {
  expect(type('a', 'x:q<CR>')).toMatchObject({ effect: null, message: expect.stringContaining('E37') });
  expect(type('a', 'x:q!<CR>').effect).toEqual({ quit: true });
});

test('names a command or a search it does not know', () => {
  expect(type('a', ':nope<CR>').message).toBe('E492: Not an editor command: nope');
  expect(type('a', '/zz<CR>').message).toBe('E486: Pattern not found: zz');
});

test('marks the text chosen in visual mode', () => {
  expect(selection(type('abcd', 'lvl'))).toEqual([{ row: 0, col: 1 }, { row: 0, col: 3 }]);
  expect(selection(type('abcd', 'l'))).toBeNull();
});

test('files end with one line break', () => {
  expect(toText(openVim('a\n').lines)).toBe('a\n');
});
