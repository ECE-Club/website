import React, { lazy, Suspense } from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import CircuitPuzzle from '../components/CircuitPuzzle';
import usePuzzleDay from '../hooks/usePuzzleDay';
import Note from '../components/Note';
import { AMBER, mono } from '../theme';

// Loaded only on this page, because the problems and their solutions are large.
const CodingPuzzle = lazy(() => import('../components/CodingPuzzle').catch(() => ({
  default: () => <Note>The coding puzzle did not load. Refresh the page to try again.</Note>,
})));

const formatDay = (day) => new Date(day).toLocaleDateString('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});

// Each puzzle has the day in its key, so a new day starts it fresh.
function Puzzles() {
  const day = usePuzzleDay();
  return (
    <Page
      kicker="// DAILY PUZZLES"
      title="Daily Puzzles"
      intro="Under ten minutes each, new every day at 4 am Toronto time. Your progress and streak stay in this browser."
      description="A circuit puzzle and a coding puzzle from the ECE Club, new every day. Code in Python, C++, Java or JavaScript."
    >
      <Typography sx={{ ...mono, color: AMBER, fontSize: 14, mb: 2.5 }}>{formatDay(day)}</Typography>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {/* Circuit */}
        <CircuitPuzzle key={day} day={day} />
        {/* Coding */}
        <Suspense fallback={<Note>Loading the coding puzzle...</Note>}>
          <CodingPuzzle key={day} day={day} />
        </Suspense>
      </Box>
    </Page>
  );
}

export default Puzzles;
