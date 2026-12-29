import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box, IconButton } from '@mui/material';
import { Menu as MenuIcon, Close as CloseIcon, ExpandMore } from '@mui/icons-material';
import { keyframes } from '@emotion/react';
import { CYAN, INDIGO, TEXT, SOFT, body } from '../theme';

// A group with one link shows as that link; with more, it is a menu
const groups = [
  { label: 'Events', links: [
    { label: 'Events', to: '/events' },
  ] },
  { label: 'Dinner Dance', links: [
    { label: 'Dinner Dance', to: '/dinnerdance' },
  ] },
  { label: 'Puzzles', links: [
    { label: 'Puzzles', to: '/puzzles' },
  ] },
  { label: 'Resources', links: [
    { label: 'Resources', to: '/resources' },
  ] },
  { label: 'Club', links: [
    { label: 'Meet The Team', to: '/meettheteam' },
    { label: 'Articles', to: '/articles' },
    { label: 'Merch', to: '/merch' },
    { label: 'Contact Us', to: '/contactus' },
  ] },
];

const isAt = (pathname, to) => pathname === to || pathname.startsWith(to + '/');

const itemSx = (lit) => ({
  ...body, position: 'relative', zIndex: 1, display: 'block', px: 2, py: 1,
  fontSize: 15, fontWeight: 500, textDecoration: 'none', whiteSpace: 'nowrap',
  color: lit ? '#fff' : SOFT, transition: 'color .2s ease',
});

const dropIn = keyframes`from { transform: translateY(-100%); } to { transform: none; }`;

function NavGroup({ group, pathname, lit, itemRef, onMouseEnter }) {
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
    <Box
      ref={(el) => { wrapper.current = el; itemRef(el); }}
      onMouseEnter={onMouseEnter}
      sx={{ position: 'relative', zIndex: 1 }}
    >
      <Box
        component="button"
        type="button"
        ref={button}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        sx={{
          ...itemSx(lit || open), display: 'flex', alignItems: 'center',
          background: 'none', border: 0, cursor: 'pointer',
        }}
      >
        {group.label}
        <ExpandMore sx={{ fontSize: 18, ml: 0.25, transform: open ? 'rotate(180deg)' : 'none' }} />
      </Box>
      {open && (
        <Box sx={{
          position: 'absolute', top: 'calc(100% + 8px)', right: 0, minWidth: 180, p: 1,
          borderRadius: 2, bgcolor: 'rgba(4,16,31,0.96)', border: '1px solid rgba(148,163,184,0.22)',
        }}>
          {group.links.map(({ label, to }) => (
            <Box
              key={to}
              component={Link}
              to={to}
              onClick={() => setOpen(false)}
              aria-current={isAt(pathname, to) ? 'page' : undefined}
              sx={{
                ...itemSx(isAt(pathname, to)), borderRadius: 1.5,
                '&:hover': { bgcolor: 'rgba(56,189,248,0.1)', color: '#fff' },
              }}
            >
              {label}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

function Navbar() {
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [progress, setProgress] = useState(0);
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [pill, setPill] = useState({ left: 0, width: 0, visible: false, animate: false });
  const itemRefs = useRef([]);
  const placed = useRef(false);

  const activeIndex = groups.findIndex(({ links }) => links.some(({ to }) => isAt(pathname, to)));
  const target = hovered !== null ? hovered : activeIndex;

  // Scroll state + progress line
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setScrolled(y > 12);
      setProgress(max > 0 ? Math.min(100, (y / max) * 100) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  // Close the mobile menu when the page changes
  useEffect(() => { setOpen(false); }, [pathname]);

  // Position the sliding highlight
  const measure = useCallback(() => {
    const el = itemRefs.current[target];
    if (!el) {
      setPill((p) => ({ ...p, visible: false }));
      return;
    }
    setPill({ left: el.offsetLeft, width: el.offsetWidth, visible: true, animate: placed.current });
    placed.current = true;
  }, [target]);

  useLayoutEffect(() => { measure(); }, [measure, scrolled, pathname]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  // Position of each link in the phone menu, for the staggered slide-in
  let row = 0;

  return (
    <Box
      component="header"
      sx={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 1100,
        height: scrolled ? 60 : 76,
        display: 'flex', alignItems: 'center',
        bgcolor: scrolled ? 'rgba(4,16,31,0.82)' : 'rgba(4,16,31,0.4)',
        backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
        borderBottom: `1px solid rgba(148,163,184,${scrolled ? 0.22 : 0.08})`,
        transition: 'height .3s ease, background-color .3s ease, border-color .3s ease',
        animation: `${dropIn} .6s ease both`,
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none',
          '&, & *': { transition: 'none !important' },
        },
      }}
    >
      <Box sx={{
        width: '100%', maxWidth: 1200, mx: 'auto', px: { xs: 2, md: 3 },
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        {/* Logo + wordmark */}
        <Box
          component={Link}
          to="/"
          sx={{
            display: 'flex', alignItems: 'center', gap: 1.5, textDecoration: 'none',
            '&:hover img': { transform: 'rotate(-8deg) scale(1.08)' },
          }}
        >
          <Box
            component="img"
            src={`${process.env.PUBLIC_URL}/logo-white.svg`}
            alt="ECE Club logo"
            sx={{ height: scrolled ? 32 : 38, transition: 'height .3s ease, transform .3s ease' }}
          />
          <Box sx={{
            fontFamily: "'Space Grotesk', 'Inter', sans-serif", fontWeight: 700,
            fontSize: 20, color: TEXT, letterSpacing: 0.3,
          }}>
            ECE Club
          </Box>
        </Box>

        {/* Desktop links */}
        <Box
          component="nav"
          aria-label="Main"
          onMouseLeave={() => setHovered(null)}
          sx={{ display: { xs: 'none', md: 'flex' }, position: 'relative', gap: 0.5 }}
        >
          <Box sx={{
            position: 'absolute', top: '50%', height: 38, transform: 'translateY(-50%)',
            left: pill.left, width: pill.width, opacity: pill.visible ? 1 : 0,
            borderRadius: 999, pointerEvents: 'none',
            bgcolor: 'rgba(56,189,248,0.12)', border: '1px solid rgba(56,189,248,0.35)',
            boxShadow: '0 0 24px -6px rgba(56,189,248,0.55)',
            transition: pill.animate
              ? 'left .35s cubic-bezier(.4,0,.2,1), width .35s cubic-bezier(.4,0,.2,1), opacity .2s ease'
              : 'opacity .2s ease',
          }} />
          {groups.map((group, i) => {
            const isActive = i === activeIndex;
            const lit = isActive || hovered === i;
            const itemRef = (el) => { itemRefs.current[i] = el; };
            if (group.links.length > 1) {
              return (
                <NavGroup
                  key={group.label}
                  group={group}
                  pathname={pathname}
                  lit={lit}
                  itemRef={itemRef}
                  onMouseEnter={() => setHovered(i)}
                />
              );
            }
            const [{ label, to }] = group.links;
            return (
              <Box
                key={to}
                component={Link}
                to={to}
                ref={itemRef}
                onMouseEnter={() => setHovered(i)}
                aria-current={isActive ? 'page' : undefined}
                sx={itemSx(lit)}
              >
                {label}
              </Box>
            );
          })}
        </Box>

        {/* Mobile menu button */}
        <IconButton
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          sx={{ display: { xs: 'inline-flex', md: 'none' }, color: TEXT }}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </IconButton>
      </Box>

      {/* Mobile dropdown */}
      <Box sx={{
        display: { xs: 'block', md: 'none' },
        position: 'absolute', top: '100%', left: 0, right: 0, overflow: 'hidden',
        maxHeight: open ? 'calc(100vh - 76px)' : 0, overflowY: 'auto',
        bgcolor: 'rgba(4,16,31,0.96)', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)',
        borderBottom: open ? '1px solid rgba(148,163,184,0.22)' : '1px solid transparent',
        transition: 'max-height .4s ease, border-color .3s ease',
      }}>
        <Box component="nav" aria-label="Mobile" sx={{ display: 'flex', flexDirection: 'column', p: 2, gap: 0.5 }}>
          {groups.map((group) => (
            <React.Fragment key={group.label}>
              {group.links.length > 1 && (
                <Box sx={{
                  ...body, px: 2, pt: 1.5, fontSize: 12, fontWeight: 600, letterSpacing: 1.5,
                  textTransform: 'uppercase', color: CYAN, opacity: open ? 1 : 0,
                }}>
                  {group.label}
                </Box>
              )}
              {group.links.map(({ label, to }) => {
                const isActive = isAt(pathname, to);
                return (
                  <Box
                    key={to}
                    component={Link}
                    to={to}
                    tabIndex={open ? 0 : -1}
                    aria-current={isActive ? 'page' : undefined}
                    sx={{
                      px: 2, py: 1.4, borderRadius: 2, textDecoration: 'none',
                      fontFamily: "'Inter', sans-serif", fontSize: 17, fontWeight: 500,
                      color: isActive ? '#fff' : SOFT,
                      bgcolor: isActive ? 'rgba(56,189,248,0.14)' : 'transparent',
                      borderLeft: `3px solid ${isActive ? CYAN : 'transparent'}`,
                      opacity: open ? 1 : 0,
                      transform: open ? 'none' : 'translateX(-12px)',
                      transition: 'opacity .3s ease, transform .3s ease, background-color .2s ease',
                      transitionDelay: open ? `${80 + row++ * 50}ms` : '0ms',
                      '&:hover': { bgcolor: 'rgba(56,189,248,0.1)', color: '#fff' },
                    }}
                  >
                    {label}
                  </Box>
                );
              })}
            </React.Fragment>
          ))}
        </Box>
      </Box>

      {/* Scroll progress line */}
      <Box sx={{
        position: 'absolute', left: 0, bottom: -1, height: 2, width: `${progress}%`,
        background: `linear-gradient(90deg, ${CYAN}, ${INDIGO})`,
        transition: 'width .1s linear', pointerEvents: 'none',
      }} />
    </Box>
  );
}

export default Navbar;
