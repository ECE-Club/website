import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import Countdown from './Countdown';
import useDinnerDance from '../hooks/useDinnerDance';
import { className, formatDate, limitText, timeLeft } from '../lib/dinnerDance';
import { AMBER, INK, itemTitle, paragraph, primaryBtn } from '../theme';

const TICKETS = {
  tba: (limit) => `${limit}, on sale soon.`,
  announced: (limit) => `${limit}, on sale soon.`,
  'on-sale': (limit) => `${limit}, on sale now.`,
  'sold-out': () => 'Tickets are sold out.',
  closed: () => 'Ticket sales are closed.',
};

// Goes away by itself after the dance, and while there is no date.
export default function DinnerDanceBanner() {
  const now = new Date();
  const { status, settings } = useDinnerDance(now);
  const date = formatDate(settings.date);
  if (!date || !TICKETS[status]) return null;
  return (
    <Box component="section" aria-label="Dinner Dance" sx={{ bgcolor: INK, borderBottom: `2px solid ${AMBER}` }}>
      <Container maxWidth="lg" sx={{
        py: 2, display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 4, rowGap: 2,
      }}>
        <Countdown date={settings.date} />
        <Box sx={{ flex: '1 1 300px' }}>
          <Typography component="h2" sx={itemTitle}>{timeLeft(settings.date, now) && 'until '}ECE Dinner Dance {className(settings.date)}</Typography>
          <Typography sx={paragraph}>{date}. {TICKETS[status](limitText(settings))}</Typography>
        </Box>
        <Button component={Link} to="/dinnerdance" sx={primaryBtn}>{status === 'on-sale' ? 'Buy tickets' : 'See tickets'}</Button>
      </Container>
    </Box>
  );
}
