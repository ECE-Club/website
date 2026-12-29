import React, { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import Card from './Card';
import usePuzzleProgress from '../hooks/usePuzzleProgress';
import useLanguage from '../hooks/useLanguage';
import { problemFor } from '../lib/codingProblem';
import { LANGUAGES, stubFor } from '../lib/codePrograms';
import { runCode } from '../lib/codeRunner';
import { CYAN, INK, TEXT, MUTED, SOFT, AMBER, display, body, mono, primaryBtn, ghostBtn } from '../theme';

const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };
const noLift = { '@media (hover: hover)': {} };
const text = { ...body, color: SOFT, lineHeight: 1.6, maxWidth: 780 };
// Without this the font draws => and << as one symbol, which is confusing to copy.
const codeFont = { ...mono, fontVariantLigatures: 'none' };
const code = { ...codeFont, color: SOFT, fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', m: 0 };
const subheading = { ...display, color: TEXT, fontWeight: 600, fontSize: 17, mt: 3, mb: 1 };
// Below 16px, iPhones zoom in when the box is tapped.
const field = {
  fontSize: 16, color: TEXT, bgcolor: INK,
  border: '1px solid rgba(148,163,184,0.4)', borderRadius: 2,
  '&:focus-visible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 },
};
const editor = {
  ...codeFont, ...field, display: 'block', width: '100%', boxSizing: 'border-box', p: 1.5, resize: 'vertical', lineHeight: 1.5,
};

const NOTES = {
  python: 'Import what you need at the top.',
  cpp: 'The usual headers and "using namespace std" are already there.',
  java: 'Write only the method. java.util is already imported.',
  javascript: 'It runs in your browser, even without a connection.',
};
const SERVICES = 'Your code is sent to Compiler Explorer or Wandbox to run, so do not put anything private in it.';

// Starts a new line as far in as the last one. insertText keeps undo working.
function keepIndent(event) {
  const { key, isComposing } = event.nativeEvent;
  if (key !== 'Enter' || isComposing) return;
  const { value, selectionStart } = event.target;
  const line = value.slice(0, selectionStart).split('\n').pop();
  const [indent] = line.match(/^ */);
  if (indent && document.execCommand('insertText', false, `\n${indent}`)) event.preventDefault();
}

const show = ({ name }, args) => `${name}(${args.map((value) => JSON.stringify(value)).join(', ')})`;

function TestResult({ call, expected, result }) {
  return (
    <Box component="li" sx={{ borderTop: '1px solid rgba(148,163,184,0.18)', py: 1.5 }}>
      <Typography sx={{ ...body, color: result.passed ? CYAN : AMBER, fontWeight: 600, fontSize: 15 }}>
        {result.passed ? '✓ Passed' : '✗ Failed'}
      </Typography>
      <Typography sx={code}>{call}</Typography>
      <Typography sx={code}>Expected: {JSON.stringify(expected)}</Typography>
      <Typography sx={code}>{result.error || `You returned: ${result.returned}`}</Typography>
    </Box>
  );
}

function CodingPuzzle({ day }) {
  const problem = problemFor(day);
  const { title, topic, name, tests, hint, solutions } = problem;
  const [language, setLanguage] = useLanguage();
  const { play, solved, streak, setPlay, solve } = usePuzzleProgress('coding', day);
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [{ results, error, details, output }, setOutcome] = useState({});

  // A changed list can put another problem on this day, and then the saved code is of no use.
  const saved = play?.name === name ? play : { name };
  const written = saved.code?.[language];
  const answer = typeof written === 'string' ? written : stubFor(problem, language);
  const setAnswer = (value) => setPlay({ ...saved, code: { ...saved.code, [language]: value } });
  const passed = results?.filter((result) => result.passed).length;

  const run = async () => {
    if (running) return;
    setRunning(true);
    const outcome = await runCode(language, answer, problem);
    setOutcome(outcome);
    setRunning(false);
    if (!outcome.error && outcome.results.every((result) => result.passed) && !saved.gaveUp) solve(saved);
  };

  const changeLanguage = (event) => {
    setLanguage(event.target.value);
    setOutcome({});
  };

  const reset = () => {
    if (window.confirm('Delete your code and start again?')) setAnswer(stubFor(problem, language));
  };

  const toggleSolution = () => {
    if (!solved && !saved.gaveUp) {
      if (!window.confirm('Show the solution? Today will then not count towards your streak.')) return;
      setPlay({ ...saved, gaveUp: true });
    }
    setSolutionOpen(!solutionOpen);
  };

  const status = () => {
    if (running) return 'Running the tests...';
    if (error) return error;
    if (results && passed < results.length) return `${passed} of ${results.length} tests passed.`;
    if (solved) return '✓ Solved for today. A new problem comes at 4 am Toronto time.';
    return results && '✓ All tests passed. You looked at the solution, so today does not count towards your streak.';
  };

  return (
    <Card component="section" aria-labelledby="coding-heading" sx={{ ...noLift, p: { xs: 2, md: 4 } }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 2 }}>
        <Typography id="coding-heading" component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 24, md: 28 } }}>
          Coding
        </Typography>
        {streak > 0 && (
          <Typography sx={{ ...mono, color: AMBER, fontSize: 14 }}>
            Streak: {streak} {streak === 1 ? 'day' : 'days'}
          </Typography>
        )}
      </Box>

      <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 600, fontSize: { xs: 20, md: 22 }, mt: 2.5 }}>
        {title}
      </Typography>
      <Typography sx={{ ...mono, color: CYAN, fontSize: 14, mt: 0.5 }}>{topic}</Typography>
      {/* One paragraph per line, so that rules in a list stay apart */}
      {problem.text.split('\n').map((line) => <Typography key={line} sx={{ ...text, mt: 1.25 }}>{line}</Typography>)}

      <Typography component="h4" sx={subheading}>Examples</Typography>
      {tests.slice(0, 2).map(({ args, result }) => (
        <Typography key={show(problem, args)} sx={{ ...code, mb: 0.5 }}>
          {show(problem, args)} returns {JSON.stringify(result)}
        </Typography>
      ))}

      <Typography component="label" htmlFor="coding-editor" sx={{ ...subheading, display: 'block' }}>Your code</Typography>
      <Typography component="label" htmlFor="coding-language" sx={{ ...text, mr: 1 }}>Language</Typography>
      <Box component="select" id="coding-language" value={language} disabled={running} onChange={changeLanguage}
        sx={{ ...body, ...field, px: 1, py: 0.75 }}>
        {Object.entries(LANGUAGES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </Box>
      <Typography id="coding-note" sx={{ ...text, color: MUTED, fontSize: 15, my: 1.5 }}>
        {NOTES[language]} {language !== 'javascript' && SERVICES}
      </Typography>
      <Box component="textarea" id="coding-editor" aria-describedby="coding-note" rows={12} wrap="off"
        spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off"
        value={answer} readOnly={running} onKeyDown={keepIndent}
        onChange={(event) => setAnswer(event.target.value)} sx={editor} />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2 }}>
        <Button onClick={run} aria-disabled={running} sx={{ ...primaryBtn, ...focusRing }}>Run tests</Button>
        <Button aria-expanded={hintOpen} aria-controls="coding-hint" onClick={() => setHintOpen(!hintOpen)}
          sx={{ ...ghostBtn, ...focusRing }}>
          {hintOpen ? 'Hide hint' : 'Show hint'}
        </Button>
        <Button aria-expanded={solutionOpen} aria-controls="coding-solution" onClick={toggleSolution}
          disabled={running} sx={{ ...ghostBtn, ...focusRing }}>
          {solutionOpen ? 'Hide solution' : 'Show solution'}
        </Button>
        <Button onClick={reset} disabled={running} sx={{ ...ghostBtn, ...focusRing }}>Reset code</Button>
      </Box>

      {/* Always on the page, because screen readers only announce changes inside it. */}
      <Typography role="status" sx={{ ...text, color: TEXT, fontWeight: 600, overflowWrap: 'anywhere', mt: 2 }}>{status()}</Typography>
      {!running && details && <Box component="pre" sx={{ ...code, mt: 1 }}>{details}</Box>}
      <Typography id="coding-hint" hidden={!hintOpen} sx={{ ...text, mt: 2 }}>Hint: {hint}</Typography>
      <Box id="coding-solution" hidden={!solutionOpen}>
        <Typography component="h4" sx={subheading}>One solution in {LANGUAGES[language]}</Typography>
        <Box component="pre" sx={code}>{solutions[language]}</Box>
      </Box>

      {!running && output && (
        <>
          <Typography component="h4" sx={subheading}>What your code printed</Typography>
          <Box component="pre" sx={{ ...code, maxHeight: 240, overflowY: 'auto' }}>{output}</Box>
        </>
      )}
      {!running && results?.length > 0 && (
        <>
          <Typography component="h4" sx={subheading}>Test results</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {results.map((result, index) => (
              <TestResult key={show(problem, tests[index].args)} call={show(problem, tests[index].args)}
                expected={tests[index].result} result={result} />
            ))}
          </Box>
        </>
      )}

      <Typography sx={{ ...body, color: MUTED, fontSize: 13, mt: 3 }}>Problems adapted from Exercism (MIT licence).</Typography>
    </Card>
  );
}

export default CodingPuzzle;
