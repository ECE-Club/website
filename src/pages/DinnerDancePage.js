import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import { ArrowForward } from '@mui/icons-material';
import Page from '../components/Page';
import Card from '../components/Card';
import ExternalLink from '../components/ExternalLink';
import { CYAN, AMBER, TEXT, MUTED, display, body, mono, primaryBtn } from '../theme';
import useContent from '../hooks/useContent';
import useEvents from '../hooks/useEvents';
import { useLinks, useYearContent } from '../hooks/useSiteContent';
import { isShown, safeLink, settings as toSettings } from '../lib/drive';
import { splitEvents } from '../lib/events';
import { className, dinnerDanceStatus, formatDate } from '../lib/dinnerDance';

function Instagram() {
  const link = safeLink(useLinks().instagram);
  return <ExternalLink href={link} style={{ color: 'inherit' }}>Instagram</ExternalLink>;
}

const MESSAGES = {
  loading: 'Loading details...',
  failed: <>We could not load the details right now. Follow us on <Instagram /> for updates.</>,
  tba: <>Details coming soon. Follow us on <Instagram /> for the announcement.</>,
  announced: 'Tickets are not on sale yet.',
  'sold-out': 'Tickets are sold out.',
  closed: 'Ticket sales are closed.',
  over: "That's a wrap. Thanks for coming!",
};

const EXPECT = ['A three-course meal', 'Dancing', 'A night out with ECE'];

const cardGrid = {
  display: 'grid', gap: 2.5, gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
};
const cardTitle = { ...display, color: TEXT, fontWeight: 700, fontSize: 20 };
const muted = { ...body, color: MUTED, mt: 0.5, lineHeight: 1.6 };

function useDinnerDance() {
  const details = useYearContent('Dinner Dance');
  const prices = useYearContent('Dinner Dance Tickets');
  return { status: details.status, settings: toSettings(details.rows), tickets: prices.rows };
}

function Section({ title, children }) {
  return (
    <Box sx={{ mt: 6 }}>
      <Typography component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 26, md: 32 }, mb: 2.5 }}>
        {title}
      </Typography>
      <Box sx={cardGrid}>{children}</Box>
    </Box>
  );
}

function Details({ settings }) {
  const details = [
    ['Date', formatDate(settings.date)],
    ['Venue', settings.venue],
    ['Address', settings.address],
    ['Times', settings.times],
  ];
  return (
    <Box sx={cardGrid}>
      {details.map(([label, value]) => (
        <Card key={label} sx={{ p: 3, overflowWrap: 'anywhere' }}>
          <Typography sx={{ ...mono, color: AMBER, fontSize: 13 }}>{label}</Typography>
          <Typography sx={{ ...cardTitle, mt: 1 }}>{value || 'To be announced'}</Typography>
        </Card>
      ))}
    </Box>
  );
}

function TicketStatus({ status, link }) {
  if (status === 'on-sale' && link?.startsWith('https:')) {
    return (
      <Button href={link} target="_blank" rel="noopener noreferrer" sx={primaryBtn} endIcon={<ArrowForward />}>
        Get tickets
      </Button>
    );
  }
  return (
    <Typography sx={{ ...body, color: CYAN, fontSize: 18 }}>
      {MESSAGES[status === 'on-sale' ? 'announced' : status]}
    </Typography>
  );
}

const danceCards = (events) => events
  .filter((event) => event.type?.toLowerCase() === 'dinner dance')
  .map(({ startDay, location }) => (
    <Card key={startDay} sx={{ p: 3 }}>
      <Typography sx={cardTitle}>{className(startDay)}</Typography>
      <Typography sx={muted}>{formatDate(startDay)}</Typography>
      <Typography sx={muted}>{location}</Typography>
    </Card>
  ));

function OlderDances({ sheetId, now }) {
  const { rows } = useContent(sheetId, 'Events');
  return danceCards(splitEvents(rows, now).past);
}

export default function DinnerDancePage() {
  const now = new Date();
  const { past, olderYears } = useEvents(now);
  const pastDances = danceCards(past);
  const { status, settings, tickets } = useDinnerDance();
  const shownTickets = tickets.filter(isShown);
  const title = ['ECE Dinner Dance', className(settings.date)].filter(Boolean).join(' ');

  return (
    <Page kicker="// DINNER DANCE" title={title}
      description="The ECE Club's yearly dinner dance at the University of Toronto: date, venue, tickets and past years.">
      {status === 'ready' && <Details settings={settings} />}
      <Box sx={{ mt: 4 }}>
        <TicketStatus status={status === 'ready' ? dinnerDanceStatus(settings, now) : status} link={safeLink(settings['ticket link'])} />
      </Box>

      {shownTickets.length > 0 && (
        <Section title="Tickets">
          {shownTickets.map((ticket) => (
            <Card key={ticket.Name} sx={{ p: 3, overflowWrap: 'anywhere' }}>
              <Typography sx={cardTitle}>{ticket.Name}</Typography>
              <Typography sx={{ ...mono, color: AMBER, mt: 1 }}>{ticket.Price}</Typography>
              <Typography sx={muted}>{ticket.Includes}</Typography>
            </Card>
          ))}
        </Section>
      )}

      <Section title="What to expect">
        {EXPECT.map((item) => (
          <Card key={item} sx={{ p: 3 }}>
            <Typography sx={cardTitle}>{item}</Typography>
          </Card>
        ))}
      </Section>

      {(pastDances.length > 0 || olderYears.length > 0) && (
        <Section title="Past years">
          {pastDances}
          {olderYears.map((older) => <OlderDances key={older.Year} sheetId={older['Sheet ID']} now={now} />)}
        </Section>
      )}
    </Page>
  );
}
