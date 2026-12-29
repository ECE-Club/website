import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import Card from './Card';
import ExternalLink from './ExternalLink';
import { AMBER, TEXT, MUTED, SOFT, display, body, mono, primaryBtn, ghostBtn } from '../theme';
import { pictures, safeLink } from '../lib/drive';
import { calendarLink, formatWhen } from '../lib/events';

function LinkButton({ href, sx, children }) {
  return <Button component={ExternalLink} href={href} sx={sx}>{children}</Button>;
}

function Photos({ title, cell }) {
  const photos = pictures(cell);
  if (photos.length === 0) return null;
  return (
    <Box sx={{ display: 'grid', gap: 1.5, mt: 2, gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))' }}>
      {photos.map((src, i) => (
        <ExternalLink key={src} href={src}>
          <Box component="img" src={src} alt={`${title}, photo ${i + 1}`} loading="lazy"
            sx={{ display: 'block', width: '100%', height: 140, objectFit: 'cover', borderRadius: 2 }} />
        </ExternalLink>
      ))}
    </Box>
  );
}

function EventCard({ event, upcoming }) {
  const { title, start, location, description, image, photos, linkLabel } = event;
  const [picture] = pictures(image);
  const link = safeLink(event.link);

  return (
    <Card sx={{ p: 3, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 3, overflowWrap: 'anywhere' }}>
      {picture && (
        <Box component="img" src={picture} alt={`${title} event picture`} loading="lazy"
          sx={{ width: 180, height: 180, objectFit: 'cover', borderRadius: 2, flexShrink: 0, alignSelf: { xs: 'center', sm: 'flex-start' } }} />
      )}
      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
        <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>{title}</Typography>
        {start && <Typography sx={{ ...mono, color: AMBER, fontSize: 13, mt: 1 }}>{formatWhen(event)}</Typography>}
        {location && <Typography sx={{ ...body, color: MUTED, mt: 0.5 }}>{location}</Typography>}
        {description && <Typography sx={{ ...body, color: SOFT, mt: 1.5, lineHeight: 1.7 }}>{description}</Typography>}
        <Photos title={title} cell={photos} />
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2 }}>
          {link && <LinkButton href={link} sx={primaryBtn}>{linkLabel || 'More info'}</LinkButton>}
          {upcoming && <LinkButton href={calendarLink(event)} sx={ghostBtn}>Add to Google Calendar</LinkButton>}
        </Box>
      </Box>
    </Card>
  );
}

export default EventCard;
