import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import ExternalLink from './ExternalLink';
import Terminal from './Terminal';
import Vim from './Vim';
import useMyFiles from '../hooks/useMyFiles';
import { useClubContent, useLinks, useYearContent } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';
import { complete, resolve, run, save } from '../lib/shell';
import { siteFiles } from '../lib/siteFiles';
import { CYAN, MUTED, TEXT, mono } from '../theme';

const PAGES = {
  home: '/', events: '/events', dinnerdance: '/dinnerdance', ironring: '/ironring', puzzles: '/puzzles', resources: '/resources',
  team: '/meettheteam', articles: '/articles', merch: '/merch', lockers: '/lockers', contact: '/contactus', terminal: '/terminal',
};

function useSite() {
  const links = useLinks();
  const events = useYearContent('Events').rows;
  const dance = useYearContent('Dinner Dance').rows;
  const merch = useYearContent('Merch').rows;
  const articles = useYearContent('Articles').rows;
  const resources = useClubContent('Resources').rows;
  const outside = ['discord', 'instagram', 'linktree'].map((name) => [name, safeLink(links[name])]).filter(([, link]) => link);
  return {
    site: siteFiles({ links, events, dance, merch, articles, resources }, new Date()),
    places: { ...PAGES, ...Object.fromEntries(outside) },
  };
}

// Printed text, with its web and email addresses as links.
function Output({ text }) {
  return text.split(/(https:\/\/[^\s]+[^\s.,)]|[\w.+-]+@[\w-]+\.[\w.-]*\w)/).map((part, i) => {
    const link = i % 2 ? safeLink(part.startsWith('https:') ? part : `mailto:${part}`) : '';
    // eslint-disable-next-line react/no-array-index-key
    return link ? <ExternalLink key={i} href={link} style={{ color: CYAN }}>{part}</ExternalLink> : part;
  });
}

const promptText = (cwd) => `${cwd ? `~/${cwd}` : '~'}$`;

// The working terminal. `children` is what it shows before anyone types.
function Shell({ height, action, autoFocus, children }) {
  const navigate = useNavigate();
  const { site, places } = useSite();
  const [mine, setMine] = useMyFiles();
  const [cwd, setCwd] = useState('');
  const [log, setLog] = useState([]);
  const [cleared, setCleared] = useState(false);
  const [line, setLine] = useState('');
  const [history, setHistory] = useState([]);
  // How many lines back the up arrow has gone
  const [back, setBack] = useState(0);
  const [editing, setEditing] = useState(null);
  const input = useRef(null);
  const screen = useRef(null);
  const used = useRef(false);

  const shell = { cwd, site, mine, places, history };

  // The page never takes focus by itself, unless it is the terminal's own page. Leaving vim gives it back.
  useEffect(() => {
    if (!editing && (autoFocus || used.current)) input.current.focus({ preventScroll: true });
  }, [editing, autoFocus]);

  useLayoutEffect(() => {
    if (used.current && screen.current) screen.current.scrollTop = screen.current.scrollHeight;
  }, [log, editing]);

  const enter = (event) => {
    event.preventDefault();
    used.current = true;
    const typed = line.trim();
    const lines = typed ? [...history, typed] : history;
    const result = run(line, { ...shell, history: lines });
    setHistory(lines);
    setBack(0);
    setLine('');
    if (result.clear) {
      setLog([]);
      setCleared(true);
      return;
    }
    setLog([...log, { prompt: promptText(cwd), line, output: result.open ? `Opening ${typed.split(/\s+/)[1]}...` : result.output }]);
    if (result.cwd !== undefined) setCwd(result.cwd);
    if (result.mine) setMine(result.mine);
    if (result.edit) setEditing(result.edit);
    if (result.open?.startsWith('/')) navigate(result.open);
    else if (result.open) window.open(result.open, '_blank', 'noopener,noreferrer');
  };

  const recall = (steps) => {
    const next = Math.max(0, Math.min(history.length, back + steps));
    setBack(next);
    setLine(next ? history[history.length - next] : '');
  };

  const onKeyDown = (event) => {
    const { key, ctrlKey } = event;
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      recall(key === 'ArrowUp' ? 1 : -1);
    }
    // Tab moves on as usual when there is nothing to fill in, so keyboard users are never stuck here.
    if (key === 'Tab' && !event.shiftKey) {
      const full = complete(line, shell);
      if (full === line) return;
      event.preventDefault();
      setLine(full);
    }
    const nothingChosen = event.target.selectionStart === event.target.selectionEnd;
    if (ctrlKey && key.toLowerCase() === 'c' && nothingChosen && line) {
      event.preventDefault();
      setLog([...log, { prompt: promptText(cwd), line: `${line}^C` }]);
      setLine('');
    }
  };

  const write = (name, text) => {
    const { error, mine: next } = save(shell, name ? resolve(cwd, name) : editing, text);
    if (next) setMine(next);
    return error || '';
  };

  if (editing) {
    const files = { ...site, ...mine };
    return (
      <Terminal path={`~/${editing}`} action={action}>
        <Vim name={editing} text={files[editing] ?? ''} isNew={!(editing in files)} readOnly={editing in site} height={height}
          onWrite={write} onQuit={() => setEditing(null)} />
      </Terminal>
    );
  }

  const focusInput = () => {
    // A click that ends a text selection, for copying, is left alone.
    if (window.getSelection().isCollapsed) input.current.focus({ preventScroll: true });
  };

  return (
    <Terminal path={promptText(cwd).slice(0, -1)} action={action}>
      <Box ref={screen} onClick={focusInput} sx={{ height, overflowY: 'auto', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap', cursor: 'text' }}>
        {!cleared && children && <Box sx={{ whiteSpace: 'normal', mb: 2 }}>{children}</Box>}
        <div role="log">
          {log.map((entry, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i}>
              <div><span style={{ color: MUTED }}>{entry.prompt}</span> {entry.line}</div>
              {entry.output && <div><Output text={entry.output} /></div>}
            </div>
          ))}
        </div>
        <Box component="form" onSubmit={enter} sx={{ display: 'flex', alignItems: 'baseline', gap: '1ch' }}>
          <span style={{ color: MUTED, overflowWrap: 'normal', whiteSpace: 'nowrap' }}>{promptText(cwd)}</span>
          {/* Below 16px, iPhones zoom in when the box is tapped. */}
          <Box component="input" ref={input} aria-label="Terminal command" placeholder={history.length || cleared ? undefined : 'type help'}
            value={line} onChange={(event) => setLine(event.target.value)} onKeyDown={onKeyDown}
            spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" enterKeyHint="go"
            sx={{
              ...mono, flexGrow: 1, minWidth: 0, p: 0, border: 0, bgcolor: 'transparent', color: TEXT, caretColor: TEXT,
              fontSize: { xs: 16, md: 14 }, '&::placeholder': { color: MUTED, opacity: 1 },
              // The caret shows where you are, and the ring would cut through the text.
              '&:focus-visible': { outline: 'none' },
            }} />
        </Box>
      </Box>
    </Terminal>
  );
}

export default Shell;
