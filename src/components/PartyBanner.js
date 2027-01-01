import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import Countdown from './Countdown';
import useParty from '../hooks/useParty';
import { DANCE, IRON_RING } from '../lib/parties';
import { className, formatDate, timeLeft } from '../lib/party';
import { AMBER, INK, itemTitle, paragraph, primaryBtn } from '../theme';

const TICKETS = {
  tba: 'on sale soon.',
  announced: 'on sale soon.',
  'on-sale': 'on sale now.',
  'sold-out': 'Tickets are sold out.',
  closed: 'Ticket sales are closed.',
};

const usable = ({ status, settings }) => formatDate(settings.date) && TICKETS[status];

// The next party that has a date: the Dinner Dance, then the Iron Ring. Each goes away by itself afterwards.
export default function PartyBanner() {
  const now = new Date();
  const dance = useParty(DANCE, now);
  const ring = useParty(IRON_RING, now);
  const [party, { status, settings, year }] = usable(dance) ? [DANCE, dance] : [IRON_RING, ring];
  if (!usable({ status, settings })) return null;
  const words = TICKETS[status].startsWith('on sale') ? `${party.tickets}, ${TICKETS[status]}` : TICKETS[status];
  return (
    <Box component="section" aria-label={party.short} sx={{ bgcolor: INK, borderBottom: `2px solid ${AMBER}` }}>
      <Container maxWidth="lg" sx={{
        py: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 4, rowGap: 2,
      }}>
        <Countdown date={settings.date} />
        <Box sx={{ flex: '1 1 300px' }}>
          <Typography component="h2" sx={itemTitle}>{timeLeft(settings.date, now) && 'until '}{party.name} {className(year)}</Typography>
          <Typography sx={paragraph}>{formatDate(settings.date)}. {words}</Typography>
        </Box>
        <Button component={Link} to={party.path} sx={primaryBtn}>{status === 'on-sale' ? 'Buy tickets' : 'See tickets'}</Button>
      </Container>
    </Box>
  );
}
