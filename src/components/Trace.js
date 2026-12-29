import React, { useEffect, useRef } from 'react';
import { Box } from '@mui/material';
import { AMBER, MUTED, NAVY, TEXT } from '../theme';

const TRUNK = 8;
const GROUND = 28;

// Every page is one circuit. Its trace leaves the block at the top, passes each part of the page and ends at ground.
// What you have scrolled past is bright.
function Trace({ children }) {
  const trunk = useRef(null);
  const list = useRef(null);

  useEffect(() => {
    const update = () => {
      const { top, height } = trunk.current.getBoundingClientRect();
      const page = document.documentElement;
      const atEnd = window.scrollY + window.innerHeight >= page.scrollHeight - 2;
      const reading = atEnd ? Infinity : window.innerHeight * 0.6;
      trunk.current.firstChild.style.height = `${Math.max(0, Math.min(height, reading - top))}px`;
      Array.from(list.current.children).forEach((item) => {
        item.dataset.lit = item.getBoundingClientRect().top < reading;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    // Pictures and puzzles change the height after the page has loaded.
    const observer = window.ResizeObserver && new ResizeObserver(update);
    observer?.observe(list.current);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer?.disconnect();
    };
  }, []);

  return (
    <Box sx={{ position: 'relative', pt: { xs: 5, md: 7 }, pb: `${GROUND + 24}px` }}>
      <Box ref={trunk} aria-hidden="true" sx={{ position: 'absolute', left: TRUNK - 1, top: 0, bottom: GROUND, width: '2px', bgcolor: MUTED }}>
        <Box sx={{ bgcolor: TEXT }} />
      </Box>
      <Box component="ul" ref={list} sx={{ position: 'relative', listStyle: 'none', m: 0, p: 0 }}>{children}</Box>
      <svg width="30" height={GROUND} aria-hidden="true" style={{ position: 'absolute', left: TRUNK - 15, bottom: 0, overflow: 'visible' }}>
        <path d="M3 1H27M8 8H22M12 15H18" stroke={MUTED} strokeWidth="2" />
      </svg>
    </Box>
  );
}

// One stop on the trace. `section` has a square pad, for the start of a part of the page; the rest are round.
// `next` fills the pad amber. `wide` uses the full width on phones, and the trace only shows between the boxes.
export function TraceItem({ section, next, wide, children }) {
  const pad = { fill: next ? AMBER : NAVY, stroke: next ? AMBER : 'currentColor', strokeWidth: 2 };
  return (
    <Box component="li" sx={{
      position: 'relative', pl: { xs: wide ? 0 : 6, sm: 8 }, pb: section ? 3 : 5,
      color: MUTED, '&[data-lit=true]': { color: TEXT }, '&:last-child': { pb: 3 },
    }}>
      <Box component="svg" width="42" height="24" aria-hidden="true"
        sx={{ position: 'absolute', left: 0, top: 0, display: { xs: wide ? 'none' : 'block', sm: 'block' } }}>
        <path d={`M${TRUNK} 1L20 13H28`} fill="none" stroke="currentColor" strokeWidth="2" />
        {section ? <rect x="28" y="7" width="12" height="12" {...pad} /> : <circle cx="33" cy="13" r="5" {...pad} />}
      </Box>
      {children}
    </Box>
  );
}

export default Trace;
