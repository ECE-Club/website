import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box, Container, IconButton } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ExpandMore from '@mui/icons-material/ExpandMore';
import { CYAN, INK, LINE, MUTED, SOFT, TEXT, body, display } from '../theme';

export const HEADER_HEIGHT = 64;

// A group with one link shows as that link; with more, it is a menu
const groups = [
  { label: 'Events', links: [
    { label: 'Events', to: '/events' },
  ] },
  { label: 'Dinner Dance', links: [
    { label: 'Dinner Dance', to: '/dinnerdance' },
  ] },
  { label: 'Iron Ring', links: [
    { label: 'Iron Ring', to: '/ironring' },
  ] },
  { label: 'Puzzles', links: [
    { label: 'Puzzles', to: '/puzzles' },
  ] },
  { label: 'Merch', links: [
    { label: 'Merch', to: '/merch' },
  ] },
  { label: 'Club', links: [
    { label: 'Meet The Team', to: '/meettheteam' },
    { label: 'Resources', to: '/resources' },
    { label: 'Contact Us', to: '/contactus' },
  ] },
];

const isAt = (pathname, to) => pathname === to || pathname.startsWith(to + '/');

const linkSx = (current) => ({
  ...body, color: current ? TEXT : SOFT, fontSize: 16, fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap',
  '&:hover': { color: TEXT },
});
// The line under the current page sits on the header's bottom edge.
const barItem = (current) => ({
  ...linkSx(current), display: 'flex', alignItems: 'center', height: HEADER_HEIGHT, boxSizing: 'border-box', px: 2,
  borderTop: '3px solid transparent', borderBottom: `3px solid ${current ? CYAN : 'transparent'}`,
});
const menuItem = (current) => ({
  ...linkSx(current), display: 'block', px: 2, py: 1.25, borderLeft: `3px solid ${current ? CYAN : 'transparent'}`,
});

function NavLink({ link: { label, to }, sxFor }) {
  const { pathname } = useLocation();
  const current = isAt(pathname, to);
  return <Box component={Link} to={to} aria-current={current ? 'page' : undefined} sx={sxFor(current)}>{label}</Box>;
}

function NavGroup({ group }) {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const wrapper = useRef(null);
  const button = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      button.current.focus();
    };
    const onPointerDown = (event) => {
      if (!wrapper.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <Box ref={wrapper} sx={{ position: 'relative' }}>
      <Box component="button" type="button" ref={button} aria-expanded={open} onClick={() => setOpen(!open)}
        sx={{
          ...barItem(group.links.some(({ to }) => isAt(pathname, to))),
          background: 'none', borderLeft: 0, borderRight: 0, cursor: 'pointer',
        }}>
        {group.label}
        <ExpandMore sx={{ fontSize: 20, ml: 0.25, transform: open ? 'rotate(180deg)' : 'none' }} />
      </Box>
      {open && (
        // The click handler closes the menu when the chosen page is the one already open.
        <Box onClick={() => setOpen(false)}
          sx={{ position: 'absolute', top: '100%', right: 0, minWidth: 180, py: 1, bgcolor: INK, border: `1px solid ${LINE}` }}>
          {group.links.map((link) => <NavLink key={link.to} link={link} sxFor={menuItem} />)}
        </Box>
      )}
    </Box>
  );
}

function PhoneMenu({ onChoose }) {
  return (
    <Box component="nav" aria-label="Mobile" onClick={onChoose}
      sx={{
        display: { md: 'none' }, position: 'absolute', top: '100%', left: 0, right: 0, py: 1,
        maxHeight: `calc(100vh - ${HEADER_HEIGHT}px)`, boxSizing: 'border-box', overflowY: 'auto',
        bgcolor: INK, borderBottom: `1px solid ${LINE}`,
      }}>
      {groups.map(({ label, links }) => (
        <React.Fragment key={label}>
          {links.length > 1 && <Box sx={{ ...body, color: MUTED, fontSize: 14, px: 2, pt: 2, pb: 0.5 }}>{label}</Box>}
          {links.map((link) => <NavLink key={link.to} link={link} sxFor={menuItem} />)}
        </React.Fragment>
      ))}
    </Box>
  );
}

function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => { setOpen(false); }, [pathname]);

  return (
    <Box component="header" sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1100, bgcolor: INK }}>
      <Container maxWidth="lg" sx={{ height: HEADER_HEIGHT, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box component={Link} to="/" sx={{
          ...display, color: TEXT, fontSize: 20, fontWeight: 700, textDecoration: 'none',
          display: 'flex', alignItems: 'center', gap: 1.5,
        }}>
          <img src={`${process.env.PUBLIC_URL}/logo-white.svg`} alt="" height="36" />
          ECE Club
        </Box>

        <Box component="nav" aria-label="Main" sx={{ display: { xs: 'none', md: 'flex' }, mr: -2 }}>
          {groups.map((group) => (group.links.length > 1
            ? <NavGroup key={group.label} group={group} />
            : <NavLink key={group.label} link={group.links[0]} sxFor={barItem} />))}
        </Box>

        <IconButton onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}
          sx={{ display: { md: 'none' }, color: TEXT, mr: -1 }}>
          {open ? <CloseIcon /> : <MenuIcon />}
        </IconButton>
      </Container>
      {open && <PhoneMenu onChoose={() => setOpen(false)} />}
    </Box>
  );
}

export default Navbar;
