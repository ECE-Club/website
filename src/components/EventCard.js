import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import Card from './Card';
import ExternalLink from './ExternalLink';
import { AMBER, TEXT, MUTED, SOFT, display, body, mono, primaryBtn, ghostBtn } from '../theme';
import { imageUrls, safeLink } from '../lib/drive';
import { calendarLink, formatWhen } from '../lib/events';

function LinkButton({ href, sx, children }) {
  return <Button component={ExternalLink} href={href} sx={sx}>{children}</Button>;
}

function EventCard({ event, upcoming }) {
  const { title, start, location, description, image = '' } = event;
  const picture = image.startsWith('/imgs/') ? image : imageUrls(image)[0];
  const links = event.links ?? [{ link: event.link, label: event.linkLabel }];

  return (
    <Card sx={{ p: 3, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 3, overflowWrap: 'anywhere' }}>
      {picture && (
        <Box component="img" src={picture} alt={`${title} event picture`} loading="lazy"
          sx={{ width: 180, height: 180, objectFit: 'cover', borderRadius: 2, flexShrink: 0, alignSelf: { xs: 'center', sm: 'flex-start' } }} />
      )}
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: 22 }}>{title}</Typography>
        {start && <Typography sx={{ ...mono, color: AMBER, fontSize: 13, mt: 1 }}>{formatWhen(event)}</Typography>}
        {location && <Typography sx={{ ...body, color: MUTED, mt: 0.5 }}>{location}</Typography>}
        {description && <Typography sx={{ ...body, color: SOFT, mt: 1.5, lineHeight: 1.7 }}>{description}</Typography>}
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2 }}>
          {links.filter(({ link }) => safeLink(link)).map(({ link, label }) => (
            <LinkButton key={link} href={safeLink(link)} sx={primaryBtn}>{label || 'More info'}</LinkButton>
          ))}
          {upcoming && <LinkButton href={calendarLink(event)} sx={ghostBtn}>Add to Google Calendar</LinkButton>}
        </Box>
      </Box>
    </Card>
  );
}

export default EventCard;
