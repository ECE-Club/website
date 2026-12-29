import React, { lazy, Suspense } from 'react';
import { Typography } from '@mui/material';
import Page from '../components/Page';
import CircuitPuzzle from '../components/CircuitPuzzle';
import usePuzzleDay from '../hooks/usePuzzleDay';
import { TraceItem } from '../components/Trace';
import { AMBER, mono, paragraph } from '../theme';

// Loaded only on this page, because the problems and their solutions are large.
const CodingPuzzle = lazy(() => import('../components/CodingPuzzle').catch(() => ({
  default: () => <Typography sx={paragraph}>The coding puzzle did not load. Refresh the page to try again.</Typography>,
})));

const LOADING = <Typography sx={paragraph}>Loading the coding puzzle...</Typography>;

const formatDay = (day) => new Date(day).toLocaleDateString('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});

// Each puzzle has the day in its key, so a new day starts it fresh.
function Puzzles() {
  const day = usePuzzleDay();
  return (
    <Page
      title="Daily Puzzles"
      intro="Under ten minutes each, new every day at 4 am Toronto time. Your progress and streak stay in this browser."
      description="A circuit puzzle and a coding puzzle from the ECE Club, new every day. Code in Python, C++, Java or JavaScript."
    >
      <TraceItem next>
        <Typography sx={{ ...mono, color: AMBER, fontSize: 16, lineHeight: 1.6 }}>{formatDay(day)}</Typography>
      </TraceItem>
      <TraceItem wide><CircuitPuzzle key={day} day={day} /></TraceItem>
      <TraceItem wide>
        <Suspense fallback={LOADING}><CodingPuzzle key={day} day={day} /></Suspense>
      </TraceItem>
    </Page>
  );
}

export default Puzzles;
