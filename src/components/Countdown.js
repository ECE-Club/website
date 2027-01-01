import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { AMBER, MUTED, mono } from '../theme';
import { timeLeft } from '../lib/dinnerDance';

// Counts down to the start of the day, on a Toronto clock.
export default function Countdown({ date, size = 28 }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const left = timeLeft(date, now);
  if (!left) return <Box component="span" sx={{ ...mono, color: AMBER, fontSize: size }}>Today</Box>;
  return (
    <Box role="timer" sx={{ ...mono, display: 'flex', gap: 2 }}>
      {Object.entries(left).map(([unit, value]) => (
        <Box key={unit} sx={{ textAlign: 'center' }}>
          <Box sx={{ color: AMBER, fontSize: size, lineHeight: 1.2 }}>{String(value).padStart(2, '0')}</Box>
          <Box sx={{ color: MUTED, fontSize: 13 }}>{unit}</Box>
        </Box>
      ))}
    </Box>
  );
}
