import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { INK, LINE, MUTED, TEXT, mono } from '../theme';
import { openVim, press, selection, toText } from '../lib/vim';

const NAMED = ['Escape', 'Enter', 'Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
const CTRL = { '[': 'Escape', c: 'Escape', r: 'C-r' };

const cursorStyle = (mode) => (mode === 'insert'
  ? { boxShadow: `-2px 0 0 ${TEXT}` }
  : { background: TEXT, color: INK });

// One line, cut where the marked text and the cursor begin and end. A line with no letters still needs a cursor.
function Line({ text, row, state, marked, cursorRef }) {
  const isHere = state.row === row && state.mode !== 'command';
  const [from, to] = marked && row >= marked[0].row && row <= marked[1].row
    ? [row === marked[0].row ? marked[0].col : 0, row === marked[1].row ? marked[1].col : text.length]
    : [0, 0];
  const shown = `${text} `;
  const cuts = [...new Set([0, from, to, ...(isHere ? [state.col, state.col + 1] : []), shown.length])].sort((a, b) => a - b);
  return (
    <div>
      {cuts.slice(0, -1).map((start, i) => {
        const atCursor = isHere && start === state.col;
        const style = atCursor ? cursorStyle(state.mode) : (start >= from && start < to && { background: LINE }) || undefined;
        return <span key={start} ref={atCursor ? cursorRef : undefined} style={style}>{shown.slice(start, cuts[i + 1])}</span>;
      })}
    </div>
  );
}

// `onWrite(name, text)` saves the file, under another name if one is given, and returns what went wrong, if anything.
function Vim({ name, text, isNew, readOnly, height, onWrite, onQuit }) {
  const [state, setState] = useState(() => openVim(
    text, `"${name}" ${isNew ? '[New]' : `${readOnly ? '[readonly] ' : ''}${text.trimEnd().split('\n').length}L`}`,
  ));
  const latest = useRef(state);
  const input = useRef(null);
  const screen = useRef(null);
  const cursor = useRef(null);

  useEffect(() => { input.current.focus({ preventScroll: true }); }, []);

  // Scrolls the text inside the terminal, never the page.
  useLayoutEffect(() => {
    if (!cursor.current) return;
    const box = screen.current.getBoundingClientRect();
    const at = cursor.current.getBoundingClientRect();
    if (at.top < box.top) screen.current.scrollTop -= box.top - at.top;
    if (at.bottom > box.bottom) screen.current.scrollTop += at.bottom - box.bottom;
  }, [state]);

  const feed = (keys) => {
    let next = latest.current;
    for (const key of keys) {
      next = press(next, key);
      const { write, quit, name: otherName } = next.effect || {};
      const written = toText(next.lines);
      const problem = write ? onWrite(otherName, written) : '';
      if (problem) next = { ...next, message: problem };
      else if (write) next = { ...next, savedText: written, message: `"${otherName || name}" ${next.lines.length}L written` };
      if (quit && !problem) {
        onQuit();
        return;
      }
    }
    latest.current = next;
    setState(next);
  };

  const onKeyDown = (event) => {
    const { key, ctrlKey, altKey, metaKey } = event;
    if (metaKey) return;
    let pressed = NAMED.includes(key) ? key : null;
    // Outside insert mode Tab leaves the editor, so keyboard users are never stuck in it.
    if (key === 'Tab' && !event.shiftKey && state.mode === 'insert') pressed = key;
    // Ctrl with Alt is how some keyboards type [ and other letters.
    if (ctrlKey && !altKey) pressed = CTRL[key.toLowerCase()];
    if (!pressed) return;
    event.preventDefault();
    feed([pressed]);
  };

  // Letters come from here and not from key presses, which phone keyboards do not report.
  const onInput = (event) => {
    const letters = Array.from(event.target.value, (letter) => (letter === '\n' ? 'Enter' : letter));
    event.target.value = '';
    feed(letters);
  };

  const marked = selection(state);
  const status = {
    insert: '-- INSERT --', visual: '-- VISUAL --', 'visual line': '-- VISUAL LINE --',
  }[state.mode] || state.message;

  return (
    <Box onClick={() => input.current.focus({ preventScroll: true })}
      sx={{ position: 'relative', display: 'flex', flexDirection: 'column', height, cursor: 'text' }}>
      <Box component="textarea" ref={input} aria-label={`vim, editing ${name}. Press Escape, then type :q and Enter to leave.`}
        onKeyDown={onKeyDown} onInput={onInput} rows={1}
        spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off"
        sx={{ position: 'absolute', bottom: 0, left: 0, width: '1px', height: '1px', p: 0, border: 0, opacity: 0, resize: 'none', fontSize: 16 }} />
      <Box ref={screen} data-testid="vim-screen" sx={{ flexGrow: 1, overflowY: 'auto', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {state.lines.map((line, row) => (
          // eslint-disable-next-line react/no-array-index-key
          <Line key={row} text={line} row={row} state={state} marked={marked} cursorRef={cursor} />
        ))}
        <Box aria-hidden="true" sx={{ color: MUTED }}>~</Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, pt: 1, minHeight: 24 }}>
        <Box role="status" sx={{ overflowWrap: 'anywhere' }}>
          {state.mode === 'command' ? <>{state.command}<span style={cursorStyle('command')}> </span></> : status}
        </Box>
        <Box sx={{ color: MUTED, whiteSpace: 'nowrap' }}>
          {state.row + 1},{state.col + 1}{' '}
          {/* Phone keyboards have no Escape key */}
          <Box component="button" type="button" onClick={() => feed(['Escape'])}
            sx={{ ...mono, fontSize: 14, color: TEXT, bgcolor: 'transparent', border: `1px solid ${MUTED}`, borderRadius: '4px', ml: 1, px: 1, cursor: 'pointer' }}>
            Esc
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default Vim;
