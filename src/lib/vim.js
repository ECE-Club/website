// A small vim. `press(state, key)` gives the state after one key, so it needs no browser to test.
// Keys are single characters, or names such as Escape, Enter and ArrowLeft. Ctrl+R is "C-r".
// `:w` and `:q` cannot be done here, so they come back as `effect` for the editor to carry out.

const ALIASES = {
  ArrowLeft: 'h', ArrowRight: 'l', ArrowUp: 'k', ArrowDown: 'j', Home: '0', End: '$', Enter: 'j', Backspace: 'h', Delete: 'x', ' ': 'l',
};
const INSERT_MOVES = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
const VISUAL = ['visual', 'visual line'];

export function openVim(text, message = '') {
  const lines = text.replace(/\n$/, '').split('\n');
  return {
    lines, savedText: toText(lines), row: 0, col: 0, mode: 'normal', pending: '', command: '', message,
    register: { lines: [''], whole: false }, undo: [], redo: [], search: '', anchor: null, typed: [], repeat: [], effect: null,
  };
}

export function toText(lines) {
  return `${lines.join('\n')}\n`;
}

const firstLetter = (line) => Math.max(0, line.search(/\S/));
const isBefore = (a, b) => a.row < b.row || (a.row === b.row && a.col < b.col);

// Keeps the cursor on the text. Only outside normal mode may it stand just after a line's last letter.
function settle(state) {
  const row = Math.min(Math.max(state.row, 0), state.lines.length - 1);
  const last = state.lines[row].length - (state.mode === 'normal' ? 1 : 0);
  return { ...state, row, col: Math.max(0, Math.min(state.col, last)) };
}

const change = (state, next) => ({
  ...state, undo: [...state.undo, { lines: state.lines, row: state.row, col: state.col }], redo: [], ...next,
});

// Undo steps back to the last text that was different. Redo is the same thing the other way.
function travel(state, from, to, nothing) {
  const steps = [...state[from]];
  while (steps.length) {
    const step = steps.pop();
    if (step.lines !== state.lines) {
      return { ...state, ...step, [from]: steps, [to]: [...state[to], { lines: state.lines, row: state.row, col: state.col }] };
    }
  }
  return { ...state, [from]: steps, message: nothing };
}

const wordsOf = (lines) => lines.flatMap((line, row) => (line
  ? [...line.matchAll(/\w+|[^\w\s]+/g)].map(({ 0: word, index }) => ({ row, start: index, end: index + word.length - 1 }))
  : [{ row, start: 0, end: 0 }]));

function findNext(state, forward) {
  const { lines, search, row, col } = state;
  const found = lines.flatMap((line, i) => {
    const places = [];
    for (let at = line.indexOf(search); search && at >= 0; at = line.indexOf(search, at + 1)) places.push({ row: i, col: at });
    return places;
  });
  const after = found.filter((place) => (forward ? isBefore({ row, col }, place) : isBefore(place, { row, col })));
  return forward ? after[0] || found[0] : after[after.length - 1] || found[found.length - 1];
}

// Where one motion leads. `whole` takes full lines, and `through` includes the letter it lands on.
function moveOnce(state, motion) {
  const { lines, row, col } = state;
  const line = lines[row];
  const lastRow = lines.length - 1;
  switch (motion[0]) {
    case 'h': return { row, col: Math.max(0, col - 1) };
    case 'l': return { row, col: Math.min(line.length, col + 1) };
    case 'j': return row < lastRow ? { row: row + 1, col, whole: true } : null;
    case 'k': return row > 0 ? { row: row - 1, col, whole: true } : null;
    case '0': return { row, col: 0 };
    case '^': return { row, col: firstLetter(line) };
    case '$': return { row, col: Math.max(0, line.length - 1), through: true };
    case 'w': {
      const next = wordsOf(lines).find((word) => isBefore({ row, col }, { row: word.row, col: word.start }));
      return next ? { row: next.row, col: next.start } : { row: lastRow, col: lines[lastRow].length };
    }
    case 'b': {
      const word = wordsOf(lines).reverse().find((each) => isBefore({ row: each.row, col: each.start }, { row, col }));
      return word ? { row: word.row, col: word.start } : { row: 0, col: 0 };
    }
    case 'e': {
      const word = wordsOf(lines).find((each) => isBefore({ row, col }, { row: each.row, col: each.end }));
      return word ? { row: word.row, col: word.end, through: true } : null;
    }
    case 'f': case 't': {
      const at = line.indexOf(motion[1], col + 1);
      return at < 0 ? null : { row, col: motion[0] === 'f' ? at : at - 1, through: true };
    }
    case 'n': case 'N': return findNext(state, motion[0] === 'n') || null;
    default: return null;
  }
}

function move(state, motion, count) {
  if (motion === 'gg' || motion === 'G') {
    const last = state.lines.length;
    const row = Math.min(count || (motion === 'G' ? last : 1), last) - 1;
    return { row, col: firstLetter(state.lines[row]), whole: true };
  }
  let place = null;
  for (let i = 0; i < (count || 1); i++) {
    const next = moveOnce({ ...state, ...place }, motion);
    if (!next) break;
    place = next;
  }
  return place;
}

// Deletes, changes or copies from `a` up to but not including `b`, or all of their lines.
function operate(state, operator, a, b, whole) {
  const { lines } = state;
  const before = lines.slice(0, a.row);
  const after = lines.slice(b.row + 1);
  const start = whole ? '' : lines[a.row].slice(0, a.col);
  const end = whole ? '' : lines[b.row].slice(b.col);
  const taken = lines.slice(a.row, b.row + 1);
  if (!whole) {
    taken[taken.length - 1] = taken[taken.length - 1].slice(0, b.col);
    taken[0] = taken[0].slice(a.col);
  }
  const base = { ...state, mode: 'normal', anchor: null, register: { lines: taken, whole } };

  if (operator === 'y') return { ...base, row: a.row, col: whole ? state.col : a.col };
  if (operator === 'c') return change(base, { lines: [...before, start + end, ...after], row: a.row, col: start.length, mode: 'insert' });
  if (!whole) return change(base, { lines: [...before, start + end, ...after], row: a.row, col: a.col });
  const rest = [...before, ...after];
  const left = rest.length ? rest : [''];
  const row = Math.min(a.row, left.length - 1);
  return change(base, { lines: left, row, col: firstLetter(left[row]) });
}

function operateOver(state, operator, motion, count) {
  const { lines, row, col } = state;
  if (motion === operator) {
    return operate(state, operator, { row, col: 0 }, { row: Math.min(row + (count || 1), lines.length) - 1, col: 0 }, true);
  }
  if (motion === 'iw' || motion === 'aw') {
    const pieces = [...lines[row].matchAll(/\w+|[^\w\s]+|\s+/g)];
    const piece = pieces.find(({ 0: text, index }) => col < index + text.length);
    if (!piece) return state;
    const spaces = motion === 'aw' ? /^\s*/.exec(lines[row].slice(piece.index + piece[0].length))[0].length : 0;
    return operate(state, operator, { row, col: piece.index }, { row, col: piece.index + piece[0].length + spaces });
  }
  // cw stops at the end of the word, unlike dw.
  const onWord = /\S/.test(lines[row][col] || '');
  if (operator === 'c' && motion === 'w' && onWord) {
    const word = wordsOf(lines).find((each) => each.row === row && each.end >= col);
    if (!count || count === 1) return operate(state, 'c', { row, col }, { row, col: word.end + 1 });
    return operateOver(state, 'c', 'e', count);
  }
  const target = move(state, motion, count);
  if (!target) return state;
  let place = target;
  // dw on a line's last word leaves the next line alone.
  if (motion === 'w' && target.row > row) place = { row, col: lines[row].length };
  const here = { row, col };
  const [a, b] = isBefore(place, here) ? [place, here] : [here, place];
  return operate(state, operator, a, { row: b.row, col: b.col + (target.through ? 1 : 0) }, Boolean(target.whole));
}

function paste(state, after, count) {
  const { lines, row, col, register } = state;
  const copies = Array(count || 1).fill(register.lines);
  if (register.whole) {
    const at = after ? row + 1 : row;
    return change(state, { lines: [...lines.slice(0, at), ...copies.flat(), ...lines.slice(at)], row: at, col: firstLetter(register.lines[0]) });
  }
  const at = after ? Math.min(col + 1, lines[row].length) : col;
  const text = copies.map((copy) => copy.join('\n')).join('');
  const added = (lines[row].slice(0, at) + text + lines[row].slice(at)).split('\n');
  const end = text.includes('\n') ? at : at + text.length - 1;
  return change(state, { lines: [...lines.slice(0, row), ...added, ...lines.slice(row + 1)], col: end });
}

function act(state, key, count) {
  const { lines, row, col } = state;
  const line = lines[row];
  const withLine = (text) => lines.map((each, i) => (i === row ? text : each));
  const insert = (next) => change(state, { mode: 'insert', ...next });
  const times = count || 1;
  switch (key) {
    case 'i': return insert();
    case 'a': return insert({ col: Math.min(col + 1, line.length) });
    case 'I': return insert({ col: firstLetter(line) });
    case 'A': return insert({ col: line.length });
    case 'o': return insert({ lines: [...lines.slice(0, row + 1), '', ...lines.slice(row + 1)], row: row + 1, col: 0 });
    case 'O': return insert({ lines: [...lines.slice(0, row), '', ...lines.slice(row)], col: 0 });
    case 'x': return line ? operate(state, 'd', { row, col }, { row, col: Math.min(line.length, col + times) }) : state;
    case 'X': return col ? operate(state, 'd', { row, col: Math.max(0, col - times) }, { row, col }) : state;
    case 's': return operate(state, 'c', { row, col }, { row, col: Math.min(line.length, col + times) });
    case 'S': return operateOver(state, 'c', 'c', count);
    case 'D': return operate(state, 'd', { row, col }, { row, col: line.length });
    case 'C': return operate(state, 'c', { row, col }, { row, col: line.length });
    case 'Y': return operateOver(state, 'y', 'y', count);
    case 'J': return row === lines.length - 1 ? state : change(state, {
      lines: [...lines.slice(0, row), [line, lines[row + 1].trim()].filter(Boolean).join(' '), ...lines.slice(row + 2)], col: line.length,
    });
    case '~': {
      const letter = line[col] || '';
      const other = letter === letter.toLowerCase() ? letter.toUpperCase() : letter.toLowerCase();
      return change(state, { lines: withLine(line.slice(0, col) + other + line.slice(col + 1)), col: col + 1 });
    }
    case 'p': return paste(state, true, count);
    case 'P': return paste(state, false, count);
    case 'u': return travel(state, 'undo', 'redo', 'Already at oldest change');
    case 'C-r': return travel(state, 'redo', 'undo', 'Already at newest change');
    case 'v': return { ...state, mode: 'visual', anchor: { row, col } };
    case 'V': return { ...state, mode: 'visual line', anchor: { row, col } };
    case ':': case '/': return { ...state, mode: 'command', command: key };
    default:
      if (/^r./.test(key) && line[col] !== undefined) {
        return change(state, { lines: withLine(line.slice(0, col) + key[1] + line.slice(col + 1)) });
      }
      return state;
  }
}

// The marked text in visual mode, as [first, just after last].
export function selection({ mode, anchor, row, col, lines }) {
  if (!VISUAL.includes(mode)) return null;
  const here = { row, col };
  const [a, b] = isBefore(here, anchor) ? [here, anchor] : [anchor, here];
  if (mode === 'visual line') return [{ row: a.row, col: 0 }, { row: b.row, col: lines[b.row].length }];
  return [a, { row: b.row, col: Math.min(b.col + 1, lines[b.row].length) }];
}

const goTo = (state, place) => (place ? { ...state, row: place.row, col: place.col } : state);

function pressVisual(state, count, rest) {
  const operator = { d: 'd', x: 'd', y: 'y', c: 'c', s: 'c' }[rest];
  if (operator) return operate(state, operator, ...selection(state), state.mode === 'visual line');
  if (rest === 'v' || rest === 'V') {
    const mode = rest === 'v' ? 'visual' : 'visual line';
    return mode === state.mode ? { ...state, mode: 'normal', anchor: null } : { ...state, mode };
  }
  if (rest === ':') return state;
  return goTo(state, move(state, rest, count));
}

function pressNormal(state, key) {
  // After r, f or t the key is a letter to use, so a space is a space.
  const literal = /^\d*[dcy]?\d*[rft]$/.test(state.pending);
  if (literal && [...key].length !== 1) return { ...state, pending: '' };
  const keys = state.pending + (literal ? key : ALIASES[key] || key);
  const [, count1, operator, count2, rest] = /^([1-9]\d*)?([dcy])?([1-9]\d*)?(.*)$/.exec(keys);
  const visual = VISUAL.includes(state.mode);
  const count = count1 || count2 ? Number(count1 || 1) * Number(count2 || 1) : 0;
  const ready = { ...state, pending: '' };

  if (visual && operator) return pressVisual(ready, count, operator);
  // These need another key. A name as long as Escape or C-r is never the start of one.
  const waits = rest === '' || ['g', 'f', 't', 'Z'].includes(rest) || (!visual && !operator && rest === 'r')
    || (operator && ['i', 'a'].includes(rest));
  if (waits) return { ...state, pending: keys };
  if (visual) return pressVisual(ready, count, rest);
  if (operator) return operateOver(ready, operator, rest, Math.min(count, 9999));
  if (rest === 'ZZ') return { ...ready, effect: { write: true, quit: true } };
  const place = move(ready, rest, Math.min(count, 9999));
  return place ? goTo(ready, place) : act(ready, rest, Math.min(count, 9999));
}

function pressInsert(state, key) {
  const { lines, row, col } = state;
  const line = lines[row];
  const replace = (from, to, ...added) => [...lines.slice(0, from), ...added, ...lines.slice(to + 1)];
  if (INSERT_MOVES[key]) return { ...state, row: row + INSERT_MOVES[key][0], col: col + INSERT_MOVES[key][1] };
  if (key === 'Home') return { ...state, col: 0 };
  if (key === 'End') return { ...state, col: line.length };
  if (key === 'Enter') return { ...state, lines: replace(row, row, line.slice(0, col), line.slice(col)), row: row + 1, col: 0 };
  if (key === 'Backspace') {
    if (col > 0) return { ...state, lines: replace(row, row, line.slice(0, col - 1) + line.slice(col)), col: col - 1 };
    if (row === 0) return state;
    return { ...state, lines: replace(row - 1, row, lines[row - 1] + line), row: row - 1, col: lines[row - 1].length };
  }
  if (key === 'Delete') {
    if (col < line.length) return { ...state, lines: replace(row, row, line.slice(0, col) + line.slice(col + 1)) };
    return row < lines.length - 1 ? { ...state, lines: replace(row, row + 1, line + lines[row + 1]) } : state;
  }
  const text = key === 'Tab' ? '  ' : key;
  if (key !== 'Tab' && [...key].length !== 1) return state;
  return { ...state, lines: replace(row, row, line.slice(0, col) + text + line.slice(col)), col: col + text.length };
}

function runCommand(state) {
  const ready = { ...state, mode: 'normal', command: '' };
  if (state.command[0] === '/') {
    const searching = { ...ready, search: state.command.slice(1) || state.search };
    const place = findNext(searching, true);
    return place ? goTo(searching, place) : { ...searching, message: `E486: Pattern not found: ${searching.search}` };
  }
  const command = state.command.slice(1).trim();
  if (!command) return ready;
  if (/^\d+$/.test(command)) return goTo(ready, move(ready, 'G', Number(command)));
  const [, name, name2] = /^(\w+!?)(?:\s+(.*))?$/.exec(command) || [];
  const changed = toText(state.lines) !== state.savedText;
  switch (name) {
    case 'w': case 'w!': case 'write': return { ...ready, effect: { write: true, name: name2 } };
    case 'wq': case 'wq!': return { ...ready, effect: { write: true, quit: true, name: name2 } };
    case 'x': return { ...ready, effect: { write: changed, quit: true } };
    case 'q!': case 'qa!': return { ...ready, effect: { quit: true } };
    case 'q': case 'qa': case 'quit':
      return changed ? { ...ready, message: 'E37: No write since last change (add ! to override)' } : { ...ready, effect: { quit: true } };
    default: return { ...ready, message: `E492: Not an editor command: ${command}` };
  }
}

function pressCommand(state, key) {
  if (key === 'Enter') return runCommand(state);
  if (key === 'Backspace') {
    const command = state.command.slice(0, -1);
    return { ...state, command, mode: command ? 'command' : 'normal' };
  }
  return [...key].length === 1 ? { ...state, command: state.command + key } : state;
}

function pressAny(state, key) {
  if (key === 'Escape') {
    return { ...state, mode: 'normal', pending: '', command: '', anchor: null, col: state.col - (state.mode === 'insert' ? 1 : 0) };
  }
  if (state.mode === 'insert') return pressInsert(state, key);
  if (state.mode === 'command') return pressCommand(state, key);
  return pressNormal(state, key);
}

export function press(state, key) {
  const idle = state.mode === 'normal' && !state.pending;
  const start = { ...state, message: '', effect: null };
  if (idle && key === '.') {
    const again = state.repeat.reduce(press, start);
    return { ...again, repeat: state.repeat };
  }
  const next = settle(pressAny(start, key));
  const typed = [...(idle ? [] : state.typed), key];
  const finished = next.mode === 'normal' && !next.pending;
  // Dot repeats the keys of the last command that changed the text.
  const changedText = finished && next.undo.length > 0 && next.undo !== state.undo;
  const leftInsert = finished && state.mode === 'insert';
  const repeat = (changedText && !['u', 'C-r'].includes(key)) || leftInsert ? typed : state.repeat;
  return { ...next, typed, repeat };
}
