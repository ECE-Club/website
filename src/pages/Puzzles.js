import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import CircuitPuzzle from '../components/CircuitPuzzle';
import usePuzzleDay from '../hooks/usePuzzleDay';
import CodingPuzzle from '../components/CodingPuzzle';
import { AMBER, mono } from '../theme';

const formatDay = (day) => new Date(day).toLocaleDateString('en-US', {
  timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
});

// Each puzzle takes key={day}, so a new day starts it fresh.
function Puzzles() {
  const day = usePuzzleDay();
  return (
    <Page
      kicker="// DAILY PUZZLES"
      title="Daily Puzzles"
      intro="Under ten minutes each, new every day at 4 am Toronto time. Your progress and streak stay in this browser."
    >
      <Typography sx={{ ...mono, color: AMBER, fontSize: 14, mb: 2.5 }}>{formatDay(day)}</Typography>
      <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: 'minmax(0, 1fr)' }}>
        {/* Circuit */}
        <CircuitPuzzle key={day} day={day} />
        {/* Coding */}
        <CodingPuzzle key={day} day={day} />
      </Box>
    </Page>
  );
}

export default Puzzles;
