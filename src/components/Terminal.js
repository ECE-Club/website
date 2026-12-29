import React from 'react';
import { Box } from '@mui/material';
import { CYAN, INK, LINE, MUTED, TEXT, mono } from '../theme';

// For information the site looks up: dates, places, prices, status. Sentences belong on the page itself.
// `action` sits at the end of the title bar. Shell.js is the terminal you can type in.
function Terminal({ path = '~', action, sx, children }) {
  return (
    <Box sx={{
      ...mono, bgcolor: INK, color: TEXT, border: `1px solid ${LINE}`, borderRadius: '4px', fontSize: 14, lineHeight: 1.6, colorScheme: 'dark',
      // Shows that typing goes here, since the prompt has no ring of its own.
      '&:has(input:focus, textarea:focus)': { outline: `2px solid ${CYAN}`, outlineOffset: 2 },
      ...sx,
    }}>
      <Box sx={{ color: MUTED, borderBottom: `1px solid ${LINE}`, px: 2, py: 1, display: 'flex', justifyContent: 'space-between', gap: 2 }}>
        <span style={{ overflowWrap: 'anywhere' }}>ece@uoft:{path}</span>
        {action}
      </Box>
      <Box sx={{ p: 2 }}>{children}</Box>
    </Box>
  );
}

// `rows` is a list of [label, value].
export function Facts({ rows }) {
  return (
    <Box component="dl" sx={{ m: 0, display: 'grid', gap: 1.5 }}>
      {rows.map(([label, value]) => (
        <Box key={label} sx={{ display: 'grid', columnGap: 2, gridTemplateColumns: { xs: '1fr', sm: '13ch minmax(0, 1fr)' } }}>
          <Box component="dt" sx={{ color: MUTED }}>{label}</Box>
          <Box component="dd" sx={{ m: 0, overflowWrap: 'anywhere' }}>{value}</Box>
        </Box>
      ))}
    </Box>
  );
}

export default Terminal;
