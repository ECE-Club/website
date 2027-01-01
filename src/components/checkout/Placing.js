import React, { useEffect, useState } from 'react';
import { Box } from '@mui/material';
import { BLUE, Column, INK, MUTE, Text, WHITE, heading } from './ui';

const SLOW_AFTER = 15000;
const GOLD = '#c39a35';
// Circuit traces, each drawn from a pad in towards the chip
const TRACES = [
  'M10 40H48L70 62H80', 'M10 100H80', 'M10 160H48L70 138H80',
  'M230 40H192L170 62H160', 'M230 100H160', 'M230 160H192L170 138H160',
];
const PINS = [68, 90, 112, 134];

// Covers the page while the order is being saved, so it is clear that something is happening.
function Placing() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Column role="status" sx={{
      position: 'fixed', inset: 0, zIndex: 1300, bgcolor: WHITE, color: INK, alignItems: 'center', justifyContent: 'center',
      textAlign: 'center', p: '24px', gap: '16px',
      '@keyframes signal': { to: { strokeDashoffset: -100 } },
      '@keyframes glow': { '50%': { opacity: 0.35 } },
      '& .signal': { animation: 'signal 1.4s linear infinite' },
      '& .glow': { animation: 'glow 1.4s ease-in-out infinite' },
      '@media (prefers-reduced-motion: reduce)': { '& .signal, & .glow': { animation: 'none' } },
    }}>
      <Box component="svg" aria-hidden="true" viewBox="0 0 240 200" sx={{ width: '100%', maxWidth: 280 }}>
        {TRACES.map((trace) => (
          <g key={trace} fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={trace} stroke="#c5d3ea" strokeWidth="3" />
            <path className="signal" d={trace} pathLength="100" stroke={BLUE} strokeWidth="5" strokeDasharray="18 82" />
          </g>
        ))}
        {[40, 100, 160].map((y) => [10, 230].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill={GOLD} />))}
        {PINS.map((y) => <path key={y} d={`M72 ${y}h96`} stroke={GOLD} strokeWidth="7" />)}
        <rect x="80" y="50" width="80" height="100" rx="10" fill={INK} />
        <circle className="glow" cx="94" cy="64" r="5" fill="#7db0ff" />
        <text x="120" y="109" textAnchor="middle" fill={WHITE} fontSize="26" fontWeight="700" fontFamily="'Space Grotesk', sans-serif">ECE</text>
      </Box>
      <Box component="strong" sx={{ ...heading, fontSize: 24, lineHeight: 1.25 }}>Placing your order, please keep this page open</Box>
      <Text sx={{ color: MUTE }}>
        {slow ? 'Still working. Busy times take longer.' : 'Making your payment code. This usually takes a few seconds.'}
      </Text>
    </Column>
  );
}

export default Placing;
