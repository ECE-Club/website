import React from 'react';
import { Box } from '@mui/material';
import { AMBER, INK, LINE, NAVY } from '../theme';

const LIGHT = '#93a9cf';
const MID = '#5f78a6';
const still = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };
const art = { display: 'block', width: '100%', height: 'auto' };
const windows = (height) => ({
  height, background: `repeating-linear-gradient(90deg, ${AMBER}80 0 16px, ${INK} 16px 19px)`,
});

// The CN Tower, with its children inside the main pod, where the observation level is.
export default function CnTower({ children }) {
  return (
    <Box sx={{ maxWidth: 400, mx: 'auto' }}>
      <Box component="svg" viewBox="0 0 320 170" aria-hidden="true" sx={art}>
        <Box component="circle" cx="160" cy="8" r="9" fill={`${AMBER}55`} sx={{
          '@keyframes beacon': { '0%, 60%, 100%': { opacity: 0.2 }, '80%': { opacity: 1 } }, animation: 'beacon 2.4s infinite', ...still,
        }} />
        <circle cx="160" cy="8" r="3" fill={AMBER} />
        <path d="M159 10h2l1.5 34h-5z" fill={LIGHT} />
        <path d="M156 44h8l1.5 28h-11z" fill={MID} />
        <path d="M146 78q14-9 28 0l4 7q-18 9-36 0z" fill={LIGHT} />
        <path d="M145 82.500h30" stroke={AMBER} strokeWidth="2" strokeDasharray="3 2" />
        <path d="M153 88h14l4 54h-22z" fill={MID} />
        <path d="M158.500 88h3l1.500 54h-6z" fill={LIGHT} />
        <path d="M112 142h96l10 12h-116z" fill={MID} />
        <path d="M108 148.500h104" stroke={AMBER} strokeWidth="3" strokeDasharray="6 4" />
        <path d="M0 170q6-16 40-16h240q34 0 40 16z" fill={LIGHT} />
      </Box>
      <Box sx={{ bgcolor: INK, border: `1px solid ${LINE}`, borderTop: 0, boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)' }}>
        <Box aria-hidden="true" sx={windows(12)} />
        <Box sx={{ p: { xs: 2.5, md: 3 } }}>{children}</Box>
        <Box aria-hidden="true" sx={windows(8)} />
      </Box>
      <Box component="svg" viewBox="0 0 320 230" aria-hidden="true" sx={art}>
        <path d="M0 0h320q0 26-34 26h-252q-34 0-34-26z" fill={LIGHT} />
        <path d="M48 26h224q-22 20-80 24h-64q-58-4-80-24z" fill={MID} />
        <path d="M143 50h34q3 110 51 174h-136q48-64 51-174z" fill={MID} />
        <path d="M153 50h14q1 110 13 174h-40q12-64 13-174z" fill={LIGHT} />
        <path d="M160 52v170" stroke={NAVY} strokeWidth="4" />
        <Box component="rect" x="158" y="54" width="4" height="10" rx="1" fill={AMBER} sx={{
          '@keyframes lift': { from: { transform: 'translateY(155px)' }, to: { transform: 'translateY(0)' } },
          animation: 'lift 6s ease-in-out infinite alternate', ...still,
        }} />
        <rect x="76" y="222" width="168" height="8" rx="3" fill={LIGHT} />
      </Box>
    </Box>
  );
}
