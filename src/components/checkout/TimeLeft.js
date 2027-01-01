import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { BLUE, INK, PALE, RED, WHITE } from './ui';

// The time left to place the order. `until` is a moment, so a sleeping tab cannot stretch it.
export default function TimeLeft({ until, onEnd }) {
  const secondsLeft = () => Math.max(0, Math.ceil((until - Date.now()) / 1000));
  const [left, setLeft] = useState(secondsLeft);
  const end = useRef(onEnd);
  end.current = onEnd;

  useEffect(() => {
    const timer = setInterval(() => setLeft(secondsLeft()), 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  useEffect(() => { if (left === 0) end.current(); }, [left]);

  const last = left <= 60;
  return (
    <Box sx={{
      position: 'sticky', top: 8, zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2,
      bgcolor: last ? RED : PALE, color: last ? WHITE : INK, borderRadius: '8px', p: '10px 16px', fontWeight: 600,
    }}>
      <span role={last ? 'alert' : undefined}>{last ? 'Less than a minute to place your order' : 'Time left to place your order'}</span>
      <Box component="span" role="timer" sx={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: last ? WHITE : BLUE }}>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
      </Box>
    </Box>
  );
}
