import React, { useEffect, useRef, useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Typography } from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import ExternalLink from './ExternalLink';
import { TraceItem } from './Trace';
import { HEADER_HEIGHT } from './Navbar';
import { AMBER, CYAN, INK, MUTED, TEXT, body, ghostBtn, itemTitle, mono, paragraph, primaryBtn, textLink } from '../theme';
import { pictures, safeLink } from '../lib/drive';
import { calendarLink, formatWhen } from '../lib/events';

// `list-style` and the webkit rule remove the browser's own small triangle.
const detailsBtn = {
  ...ghostBtn, display: 'flex', alignItems: 'center', gap: 0.5, width: 'fit-content', whiteSpace: 'nowrap', cursor: 'pointer',
  listStyle: 'none', '&::-webkit-details-marker': { display: 'none' },
};
const pastLink = { ...textLink, fontSize: 16, textTransform: 'none', textDecoration: 'underline', p: 0, '&:hover': { color: TEXT, textDecoration: 'underline' } };

function LinkButton({ href, sx, children }) {
  return <Button component={ExternalLink} href={href} sx={sx}>{children}</Button>;
}

function Photos({ title, cell }) {
  const photos = pictures(cell);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  if (photos.length === 0) return null;

  const alt = (i) => `${title}, photo ${i + 1}`;
  const move = (step) => setIndex((i) => (i + step + photos.length) % photos.length);

  return (
    <>
      <Box sx={{ display: 'grid', gap: 1.5, mt: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
        {photos.map((src, i) => (
          <ButtonBase key={src} onClick={() => { setIndex(i); setOpen(true); }}
            sx={{ borderRadius: '4px' }}>
            <Box component="img" src={src} alt={alt(i)} loading="lazy"
              sx={{ display: 'block', width: '100%', height: 140, objectFit: 'cover', borderRadius: '4px' }} />
          </ButtonBase>
        ))}
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm"
        aria-label={`${title} photos`} PaperProps={{ sx: { bgcolor: INK, color: TEXT, m: 2 } }}>
        <Box component="img" src={photos[index]} alt={alt(index)}
          sx={{ display: 'block', maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
          {photos.length > 1 && (
            <>
              <Button onClick={() => move(-1)} sx={{ color: TEXT }}>Previous</Button>
              <Typography sx={{ ...mono, color: MUTED, fontSize: 13 }}>{index + 1} / {photos.length}</Typography>
              <Button onClick={() => move(1)} sx={{ color: TEXT }}>Next</Button>
            </>
          )}
          <Button onClick={() => setOpen(false)} sx={{ color: CYAN, ml: 'auto' }}>Close</Button>
        </Box>
      </Dialog>
    </>
  );
}

// One event on the trace. `next` marks the one that is coming up first.
// Past events show what, when and where, and open for the rest, so the timeline stays short enough to scan.
function EventCard({ event, upcoming, next }) {
  const { title, start, startDay, location, description, image, photos, linkLabel } = event;
  const [picture] = pictures(image);
  const link = safeLink(event.link);
  const past = Boolean(start) && !upcoming;
  const size = past ? 80 : 160;

  // A link such as /events#2026-02-13 opens that day's event and goes to it.
  const card = useRef(null);
  useEffect(() => {
    if (!startDay || window.location.hash !== `#${startDay}`) return;
    const details = card.current.querySelector('details');
    if (details) details.open = true;
    card.current.scrollIntoView();
  }, [startDay]);

  const more = (
    <>
      {description && <Typography sx={{ ...paragraph, mt: 1 }}>{description}</Typography>}
      <Photos title={title} cell={photos} />
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2, '&:empty': { display: 'none' } }}>
        {link && <LinkButton href={link} sx={past ? pastLink : primaryBtn}>{linkLabel || 'More info'}</LinkButton>}
        {upcoming && <LinkButton href={calendarLink(event)} sx={ghostBtn}>Add to Google Calendar</LinkButton>}
      </Box>
    </>
  );
  const hasMore = Boolean(description || link || pictures(photos).length);

  return (
    <TraceItem next={next}>
      <Box ref={card} sx={{
        scrollMarginTop: `${HEADER_HEIGHT + 24}px`, display: 'grid', columnGap: 4, rowGap: 0.5, overflowWrap: 'anywhere',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: start ? '180px minmax(0, 1fr)' : 'minmax(0, 1fr)' },
      }}>
        {start && <Typography sx={{ ...mono, color: next ? AMBER : MUTED, fontSize: 14, lineHeight: 1.6 }}>{formatWhen(event)}</Typography>}
        <Box sx={{ display: 'flex', flexDirection: { xs: past ? 'row' : 'column', sm: 'row' }, justifyContent: 'space-between', gap: past ? 2 : 3 }}>
          <Box sx={{ minWidth: 0, flexGrow: 1 }}>
            <Typography component="h3" sx={itemTitle}>{title}</Typography>
            {location && <Typography sx={{ ...body, color: MUTED, fontSize: 16, mt: 0.5 }}>{location}</Typography>}
            {!past && more}
            {past && hasMore && (
              <Box component="details" sx={{ mt: 1.5, '&[open] > summary svg': { transform: 'rotate(180deg)' } }}>
                <Box component="summary" aria-label={`Details of ${title}`} sx={detailsBtn}>
                  Details <ExpandMore sx={{ fontSize: 20 }} />
                </Box>
                {more}
              </Box>
            )}
          </Box>
          {picture && (
            <Box component="img" src={picture} alt={`${title} event picture`} loading="lazy"
              sx={{ width: size, height: size, objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }} />
          )}
        </Box>
      </Box>
    </TraceItem>
  );
}

export default EventCard;
