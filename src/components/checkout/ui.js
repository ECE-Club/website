import React from 'react';
import { Box } from '@mui/material';
import { Link } from 'react-router-dom';
import usePageInfo from '../../hooks/usePageInfo';
import { PAY_EMAIL } from '../../config';
import logoBlue from './logo-blue.png';

// The checkout is white and blue, apart from the rest of the site.
// Red means stop, yellow means be careful, blue is a tip.
export const INK = '#152a51';
export const BLUE = '#0b4fd6';
export const PALE = '#eaf2ff';
export const LINE = '#c5d3ea';
export const MUTE = '#4a5b7c';
export const RED = '#b42318';
export const WHITE = '#ffffff';
const GOLD = '#c39a35';

export const heading = { fontFamily: "'Space Grotesk', 'Inter', sans-serif", fontWeight: 700, m: 0 };
export const logoWhite = `${process.env.PUBLIC_URL}/logo-white.svg`;

export const H1 = ({ children, sx }) => <Box component="h1" sx={{ ...heading, fontSize: 32, lineHeight: 1.1, ...sx }}>{children}</Box>;
export const H2 = ({ children }) => <Box component="h2" sx={{ ...heading, fontSize: 22, lineHeight: 1.25 }}>{children}</Box>;
export const Text = ({ children, sx }) => <Box component="p" sx={{ m: 0, lineHeight: 1.5, ...sx }}>{children}</Box>;

export const Column = ({ children, sx, ...props }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0, ...sx }} {...props}>{children}</Box>
);

export const Panel = ({ children }) => (
  <Column sx={{ border: `1.5px solid ${LINE}`, borderRadius: '10px', p: 2, gap: '12px' }}>{children}</Column>
);

export const Row = ({ label, value, sx }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, lineHeight: 1.5, ...sx }}>
    <span>{label}</span><Box component="span" sx={{ textAlign: 'right' }}>{value}</Box>
  </Box>
);
export const totalRow = { fontSize: 20, fontWeight: 700 };

const ICONS = {
  warn: <><path d="M12 3 2 21h20L12 3Z" /><path d="M12 10v5M12 18v.5" /></>,
  stop: <><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8Z" /><path d="M12 7v6M12 16.5v.5" /></>,
  info: <><circle cx="12" cy="12" r="10" /><path d="M12 11v6M12 7v.5" /></>,
  ok: <><circle cx="12" cy="12" r="10" /><path d="m7 12.5 3.5 3.5L17 9" /></>,
};

export const Icon = ({ kind, color, size = 26 }) => (
  <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
    strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none' }}>{ICONS[kind]}</svg>
);

const KINDS = { warn: ['#ffe99a', '#8a4b00', '#3d2200'], stop: [RED, WHITE, WHITE], info: [PALE, BLUE, INK], ok: [BLUE, WHITE, WHITE] };

export function Notice({ kind, title, children }) {
  const [background, iconColor, color] = KINDS[kind];
  return (
    <Box role={kind === 'stop' ? 'alert' : undefined}
      sx={{ display: 'flex', gap: '12px', bgcolor: background, color, borderRadius: '8px', p: '14px 16px' }}>
      <Icon kind={kind} color={iconColor} />
      <Box sx={{ minWidth: 0 }}>
        <Text sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.35 }}>{title}</Text>
        {children && <Text sx={{ mt: 0.5, lineHeight: 1.45 }}>{children}</Text>}
      </Box>
    </Box>
  );
}

const button = (ghost) => ({
  display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: 54, boxSizing: 'border-box',
  p: '12px 20px', borderRadius: '8px', font: "600 18px/1.3 Inter, sans-serif", textAlign: 'center', textDecoration: 'none',
  border: `2px solid ${BLUE}`, bgcolor: ghost ? WHITE : BLUE, color: ghost ? BLUE : WHITE, cursor: 'pointer',
  '&:disabled': { opacity: 0.45, cursor: 'default' },
});

export const Button = ({ ghost, children, ...props }) => (
  <Box component="button" type="button" sx={button(ghost)} {...props}>{children}</Box>
);
export const ButtonLink = ({ ghost, to, children }) => <Box component={Link} to={to} sx={button(ghost)}>{children}</Box>;

// With `options` it is a list to choose from
export function Field({ id, label, hint, error, value, onChange, options, ...props }) {
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <Column sx={{ gap: '6px' }}>
      <Box component="label" htmlFor={id} sx={{ fontWeight: 600 }}>{label}</Box>
      {hint && <Box component="span" id={`${id}-hint`} sx={{ fontSize: 15, color: MUTE, lineHeight: 1.4 }}>{hint}</Box>}
      <Box component={options ? 'select' : 'input'} id={id} value={value} onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined} aria-describedby={described} {...props}
        sx={{
          font: '400 17px Inter, sans-serif', color: INK, bgcolor: WHITE, height: 50, width: '100%', boxSizing: 'border-box',
          px: '14px', borderRadius: '8px', border: error ? `3px solid ${RED}` : '1.5px solid #6b7c9e',
        }}>
        {options && ['', ...options].map((option) => <option key={option} value={option}>{option || 'Choose one'}</option>)}
      </Box>
      {error && (
        <Box component="span" id={`${id}-error`} sx={{ display: 'flex', gap: '6px', alignItems: 'center', color: RED, fontWeight: 600 }}>
          <Icon kind="stop" color={RED} size={20} />{error}
        </Box>
      )}
    </Column>
  );
}

export function RadioCard({ name, checked, onChange, title, aside, disabled, children }) {
  return (
    <Box component="label" sx={{
      display: 'flex', gap: '12px', p: 2, borderRadius: '10px', cursor: 'pointer',
      border: checked ? `3px solid ${BLUE}` : `1.5px solid ${LINE}`, bgcolor: checked ? PALE : WHITE,
    }}>
      <Box component="input" type="radio" name={name} checked={checked} disabled={disabled} onChange={onChange}
        sx={{ width: 22, height: 22, m: '2px 0 0', accentColor: BLUE, flex: 'none' }} />
      <Column sx={{ flex: 1, gap: '4px' }}>
        <Row label={title} value={aside} sx={{ fontSize: 18, fontWeight: 700 }} />
        {children && <Box component="span" sx={{ lineHeight: 1.45, color: MUTE }}>{children}</Box>}
      </Column>
    </Box>
  );
}

export function Steps({ current, kind }) {
  const names = ['Choose', 'Details', 'Pay', { merch: 'Pick up', locker: 'Locker' }[kind] || 'Tickets'];
  return (
    <Box component="ol" sx={{ display: 'flex', gap: '6px', m: 0, p: 0, listStyle: 'none' }}>
      {names.map((name, index) => (
        <Box component="li" key={name} aria-current={index === current ? 'step' : undefined} sx={{
          flex: 1, pt: 1, fontSize: 15, borderTop: `6px solid ${index <= current ? BLUE : LINE}`,
          fontWeight: index === current ? 700 : 500, color: index <= current ? INK : MUTE,
        }}>{index + 1}. {name}</Box>
      ))}
    </Box>
  );
}

export const Pins = ({ inset = 14 }) => (
  <Box aria-hidden="true" sx={{
    height: 9, mx: `${inset}px`, borderRadius: '0 0 4px 4px',
    background: `repeating-linear-gradient(90deg, ${GOLD} 0 7px, transparent 7px 26px)`,
  }} />
);

// The whole page around a checkout screen: header, content and help line.
// `title` is for the browser tab, `brand` and `aside` are the words in the header.
export function Screen({ title, brand = 'ECE Club', aside, wide, bare, children }) {
  usePageInfo({ title, hidden: true });
  return (
    <Column sx={{
      minHeight: '100vh', gap: 0, bgcolor: WHITE, color: INK, fontFamily: "'Inter', sans-serif",
      '& button:focus-visible, & a:focus-visible, & input:focus-visible': { outline: '3px solid #7db0ff', outlineOffset: 2 },
    }}>
      <header>
        <Box sx={{ bgcolor: INK, color: WHITE, p: '10px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <Box component="span" sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Box component="img" src={logoWhite} alt="" sx={{ height: 44 }} />
            <Box component="strong" sx={{ ...heading, fontSize: 19 }}>{brand}</Box>
          </Box>
          <Box component="span" sx={{ textAlign: 'right' }}>{aside}</Box>
        </Box>
        {!bare && <Pins />}
      </header>
      {bare ? children : (
        <Column component="main" sx={{
          flex: 1, width: '100%', maxWidth: wide ? { xs: 480, md: 1080 } : 480, mx: 'auto', p: '20px', boxSizing: 'border-box',
        }}>{children}</Column>
      )}
      {!bare && (
        <Box component="footer" sx={{ bgcolor: PALE, p: '18px 20px', display: 'flex', gap: '14px', alignItems: 'center', fontSize: 15, lineHeight: 1.5 }}>
          <Box component="img" src={logoBlue} alt="" sx={{ width: 56 }} />
          <span>
            <strong>ECE Club, University of Toronto</strong><br />
            Need help? Email <Box component="a" href={`mailto:${PAY_EMAIL}`} sx={{ color: INK, fontWeight: 700, textDecoration: 'none' }}>{PAY_EMAIL}</Box> and
            include your order code if you have one.
          </span>
        </Box>
      )}
    </Column>
  );
}

// While an answer is on its way, or when it could not be had
export function Waiting({ title, answer, onRetry }) {
  return (
    <Screen title={title}>
      {!answer && <Text>Loading...</Text>}
      {answer && <Notice kind="stop" title={answer.message || 'Something went wrong.'} />}
      {answer && onRetry && <Button ghost onClick={onRetry}>Try again</Button>}
    </Screen>
  );
}
