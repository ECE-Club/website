// Each colour has one job. CYAN: you can click it. AMBER: it is live or next.
// NAVY is the page and INK is the header, the footer and every terminal.
export const NAVY = '#152a51';
export const INK = '#04101f';
export const CYAN = '#38bdf8';
export const AMBER = '#fbbf24';
export const TEXT = '#e6edf7';
export const SOFT = '#cbd5e1';
export const MUTED = '#a3b1c6';
export const LINE = '#3a4f78';

export const display = { fontFamily: "'Space Grotesk', 'Inter', sans-serif" };
export const body = { fontFamily: "'Inter', sans-serif" };
export const mono = { fontFamily: "'JetBrains Mono', 'Courier New', monospace" };

export const pageTitle = {
  ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 36, md: 48 }, lineHeight: 1.1, textWrap: 'balance',
};
export const sectionTitle = { ...display, color: TEXT, fontWeight: 700, fontSize: 28, lineHeight: 1.2 };
export const itemTitle = { ...display, color: TEXT, fontWeight: 700, fontSize: 20, lineHeight: 1.3 };
export const paragraph = { ...body, color: SOFT, fontSize: 16, lineHeight: 1.6, maxWidth: '65ch' };

export const textLink = { ...body, color: CYAN, textUnderlineOffset: '3px', '&:hover': { color: TEXT } };

const button = {
  ...body, fontSize: 16, fontWeight: 600, lineHeight: 1.5, textTransform: 'none', borderRadius: '4px', px: 2.5, py: 1.25,
};
export const primaryBtn = {
  ...button, bgcolor: CYAN, color: INK, border: `1px solid ${CYAN}`,
  '&:hover': { bgcolor: TEXT, borderColor: TEXT },
};
export const ghostBtn = {
  ...button, color: CYAN, border: `1px solid ${CYAN}`,
  '&:hover': { color: TEXT, borderColor: TEXT, bgcolor: 'transparent' },
};
