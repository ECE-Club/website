export const CYAN = '#38bdf8';
export const INDIGO = '#6366f1';
export const AMBER = '#fbbf24';
export const INK = '#04101f';
export const TEXT = '#e6edf7';
export const MUTED = '#94a3b8';
export const SOFT = '#cbd5e1';

export const display = { fontFamily: "'Space Grotesk', 'Inter', sans-serif" };
export const body = { fontFamily: "'Inter', sans-serif" };
export const mono = { fontFamily: "'JetBrains Mono', 'Courier New', monospace" };

export const glass = {
  bgcolor: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(148,163,184,0.18)',
  backdropFilter: 'blur(8px)',
  borderRadius: 3,
  transition: 'transform .25s ease, border-color .25s ease, box-shadow .25s ease',
  '@media (hover: hover)': {
  '&:hover': {
    transform: 'translateY(-4px)',
    borderColor: 'rgba(56,189,248,0.6)',
    boxShadow: '0 12px 40px -12px rgba(56,189,248,0.35)',
  },
},
};

export const primaryBtn = {
  ...body, background: `linear-gradient(135deg, ${CYAN}, ${INDIGO})`, color: INK,
  fontWeight: 600, textTransform: 'none', borderRadius: 2, px: 3, py: 1.3,
  boxShadow: '0 8px 30px -8px rgba(56,189,248,0.6)',
  '&:hover': { filter: 'brightness(1.1)', boxShadow: '0 10px 36px -8px rgba(56,189,248,0.8)' },
};

export const ghostBtn = {
  ...body, color: TEXT, fontWeight: 600, textTransform: 'none', borderRadius: 2, px: 3, py: 1.3,
  border: '1px solid rgba(148,163,184,0.4)',
  '&:hover': { borderColor: CYAN, color: CYAN, bgcolor: 'rgba(56,189,248,0.08)' },
};

export const reduceMotion = { '@media (prefers-reduced-motion: reduce)': { animation: 'none !important' } };
