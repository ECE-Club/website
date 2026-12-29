import React, { useEffect, useMemo, useState } from 'react';
import { Box, Button, ButtonBase, Typography } from '@mui/material';
import Card from './Card';
import CircuitDiagram from './CircuitDiagram';
import usePuzzleProgress from '../hooks/usePuzzleProgress';
import { SWITCHES, circuitFor, depthsOf, describe, evaluate } from '../lib/circuit';
import { AMBER, CYAN, MUTED, SOFT, TEXT, body, display, mono, primaryBtn } from '../theme';

const MAX_TRIES = 4;
const STEP_TIME = 700;
const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };
const smallHeading = { ...display, color: TEXT, fontWeight: 700, fontSize: 18, mb: 1 };
const cell = { py: 0.75, px: 0.25, borderTop: '1px solid rgba(148,163,184,0.18)', fontWeight: 400 };

const onOff = (value) => (Number(value) ? 'on' : 'off');
const flip = (switches, i) => switches.slice(0, i) + (1 - switches[i]) + switches.slice(i + 1);
const describeSwitches = (switches) => SWITCHES.map((name, i) => `${name} ${onOff(switches[i])}`).join(', ');

// Anything can be in browser storage, so play that could not have happened counts as none.
function readTries(play, answer) {
  const valid = Array.isArray(play) && play.length <= MAX_TRIES && new Set(play).size === play.length
    && play.every((tried, i) => /^[01]{5}$/.test(tried) && (tried !== answer || i === play.length - 1));
  return valid ? play : [];
}

function matches(circuit, switches) {
  const values = evaluate(circuit, switches);
  return circuit.lights.map((name, i) => values[name] === circuit.target[i]);
}

function statusText({ tries, won, lost, running, circuit }) {
  if (running) return 'Running...';
  const answer = describeSwitches(circuit.answer);
  if (won) return `Solved in ${tries.length} of ${MAX_TRIES} tries. The answer is ${answer}.`;
  if (lost) return `Out of tries. The answer is ${answer}.`;
  if (!tries.length) return `You have ${MAX_TRIES} tries.`;
  const lights = matches(circuit, tries[tries.length - 1])
    .map((match, i) => `Light ${i + 1} ${match ? 'matched' : 'did not match'}.`);
  const left = MAX_TRIES - tries.length;
  return `Try ${tries.length}: ${lights.join(' ')} ${left} ${left === 1 ? 'try' : 'tries'} left.`;
}

const shareText = ({ day, tries, won, circuit, streak }) => [
  `ECE Circuit ${day}`,
  `${won ? tries.length : 'X'}/${MAX_TRIES}`,
  ...tries.map((tried) => matches(circuit, tried).map((match) => (match ? '🟩' : '⬛')).join('')),
  ...(streak > 0 ? [`Streak: ${streak}`] : []),
  'https://ece.skule.ca/puzzles',
].join('\n');

function Switch({ name, on, ...props }) {
  return (
    <ButtonBase {...props} role="switch" aria-checked={on} aria-label={`Switch ${name}`}
      sx={{
        ...mono, ...focusRing, flexDirection: 'column', py: 1, borderRadius: 2, fontSize: 18,
        color: on ? CYAN : SOFT, bgcolor: on ? 'rgba(56,189,248,0.16)' : 'transparent',
        border: `1px solid ${on ? CYAN : 'rgba(148,163,184,0.4)'}`,
      }}>
      {name}
      <span style={{ fontSize: 13 }}>{on ? 'On' : 'Off'}</span>
    </ButtonBase>
  );
}

function Tries({ circuit, tries }) {
  return (
    <Box component="table" sx={{ ...body, color: SOFT, fontSize: 13, width: '100%', borderCollapse: 'collapse', textAlign: 'center' }}>
      <caption style={{ ...smallHeading, marginBottom: 8, textAlign: 'left' }}>Your tries</caption>
      <thead>
        <tr>
          {SWITCHES.map((name) => <th key={name} scope="col">{name}</th>)}
          {circuit.lights.map((name, i) => <th key={name} scope="col">Light {i + 1}</th>)}
        </tr>
      </thead>
      <tbody>
        {tries.map((tried) => (
          <tr key={tried}>
            {SWITCHES.map((name, i) => <Box component="td" key={name} sx={cell}>{onOff(tried[i])}</Box>)}
            {matches(circuit, tried).map((match, i) => (
              <Box component="td" key={circuit.lights[i]} sx={{ ...cell, color: match ? CYAN : AMBER }}>
                {match ? '✓ match' : '✗ miss'}
              </Box>
            ))}
          </tr>
        ))}
      </tbody>
    </Box>
  );
}

function CircuitPuzzle({ day }) {
  const circuit = useMemo(() => circuitFor(day), [day]);
  const { play, streak: savedStreak, setPlay, solve } = usePuzzleProgress('circuit', day);
  const depths = useMemo(() => depthsOf(circuit), [circuit]);
  const rowCount = Math.max(...Object.values(depths));
  const savedTries = readTries(play, circuit.answer);

  // While a try runs, how many rows of gates the signal has passed. Its result waits until the end.
  const [step, setStep] = useState(null);
  const running = step !== null;
  const tries = running ? savedTries.slice(0, -1) : savedTries;
  const won = tries.includes(circuit.answer);
  const lost = !won && tries.length === MAX_TRIES;
  const finished = won || lost;
  // After a loss the streak is over, though the saved one only runs out tomorrow.
  const streak = lost ? 0 : savedStreak - (running && savedTries.includes(circuit.answer) ? 1 : 0);

  const [chosen, setChosen] = useState(tries[tries.length - 1] || '00000');
  const [repeated, setRepeated] = useState(false);
  const [copy, setCopy] = useState('');
  const switches = finished ? circuit.answer : chosen;
  const values = evaluate(circuit, switches);
  const reached = running ? step : (finished || switches === tries[tries.length - 1] ? rowCount : 0);
  const shownValues = Object.fromEntries(Object.entries(values).filter(([name]) => depths[name] <= reached));
  const summary = shareText({ day, tries, won, circuit, streak });

  useEffect(() => {
    if (step === null) return undefined;
    const timer = setTimeout(() => setStep(step < rowCount ? step + 1 : null), STEP_TIME);
    return () => clearTimeout(timer);
  }, [step, rowCount]);

  const run = () => {
    if (running) return;
    if (tries.includes(chosen)) {
      setRepeated(true);
      return;
    }
    const save = chosen === circuit.answer ? solve : setPlay;
    save([...tries, chosen]);
    setStep(0);
  };

  const flipSwitch = (i) => {
    if (running) return;
    setChosen(flip(chosen, i));
    setRepeated(false);
  };

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopy('copied');
    } catch {
      setCopy('failed');
    }
  };

  return (
    // The empty rule turns off the card's lift on hover, which would move the switches.
    <Card component="section" aria-labelledby="circuit-title"
      sx={{ p: { xs: 2, md: 3 }, '@media (hover: hover)': {} }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 2 }}>
        <Typography id="circuit-title" component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 26 }}>Circuit</Typography>
        {streak > 0 && <Typography sx={{ ...mono, color: AMBER, fontSize: 14 }}>Streak: {streak} {streak === 1 ? 'day' : 'days'}</Typography>}
      </Box>
      <Typography sx={{ ...body, color: MUTED, lineHeight: 1.6, mt: 0.5, mb: 3 }}>
        Set the switches so every light matches its target, then press Run to send the signal through. Only one setting works.
      </Typography>

      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
        <div>
          <CircuitDiagram circuit={circuit} values={shownValues} />
          <Typography sx={{ ...body, color: MUTED, fontSize: 14, mt: 1.5 }}>
            {finished && 'This is the answer. '}Bright wires are on (1), thin ones are off (0). Dashed wires wait for Run.
          </Typography>
          <Box component="details" sx={{ ...body, color: SOFT, fontSize: 14, mt: 2 }}>
            <summary style={{ cursor: 'pointer' }}>Circuit as text</summary>
            <Box component="ul" sx={{ ...mono, listStyle: 'none', p: 0, m: 0, mt: 1, lineHeight: 1.8 }}>
              {describe(circuit, finished ? values : undefined).map((line) => <li key={line}>{line}</li>)}
            </Box>
          </Box>
        </div>

        <Box sx={{ display: 'grid', gap: 3, alignContent: 'start', gridTemplateColumns: 'minmax(0, 1fr)' }}>
          <div>
            <Typography component="h3" sx={smallHeading}>Target</Typography>
            <Box component="ul" sx={{ ...body, color: SOFT, display: 'flex', flexWrap: 'wrap', gap: 2, listStyle: 'none', p: 0, m: 0 }}>
              {circuit.target.map((value, i) => <li key={circuit.lights[i]}>Light {i + 1}: <strong>{onOff(value)}</strong></li>)}
            </Box>
          </div>
          <div>
            <Typography component="h3" sx={smallHeading}>{finished ? 'Answer' : 'Switches'}</Typography>
            <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}>
              {SWITCHES.map((name, i) => (
                <Switch key={name} name={name} on={switches[i] === '1'} disabled={finished} aria-disabled={running || undefined}
                  onClick={() => flipSwitch(i)} />
              ))}
            </Box>
          </div>
          <div>
            {/* One button for both, so keyboard focus is not lost when the puzzle ends. */}
            <Button onClick={finished ? copyResult : run} aria-disabled={running || undefined}
              sx={{ ...primaryBtn, ...focusRing, ...(running && { opacity: 0.6 }) }}>
              {finished ? 'Copy result' : 'Run'}
            </Button>
            <Typography role="status" sx={{ ...body, color: TEXT, lineHeight: 1.6, mt: 1.5 }}>
              {repeated ? 'You already tried that setting. Change a switch first.' : statusText({ tries, won, lost, running, circuit })}
              {copy === 'copied' && ' Result copied.'}
              {copy === 'failed' && ' Could not copy. Copy the text below instead.'}
            </Typography>
            {copy === 'failed' && (
              <Box component="textarea" readOnly aria-label="Result" value={summary} rows={summary.split('\n').length}
                onFocus={(event) => event.target.select()}
                sx={{ ...body, display: 'block', boxSizing: 'border-box', width: '100%', mt: 1, p: 1, fontSize: 16 }} />
            )}
          </div>
          {tries.length > 0 && <Tries circuit={circuit} tries={tries} />}
        </Box>
      </Box>
    </Card>
  );
}

export default CircuitPuzzle;
