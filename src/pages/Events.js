import React from 'react';
import { Box, Typography } from '@mui/material';
import Page from '../components/Page';
import Card from '../components/Card';
import EventCard from '../components/EventCard';
import ExternalLink from '../components/ExternalLink';
import { CYAN, TEXT, display, body } from '../theme';
import useContent from '../hooks/useContent';
import useEvents from '../hooks/useEvents';
import { splitEvents } from '../lib/events';
import { announcements } from '../data/savedEvents';
import { INSTAGRAM_URL } from '../config';

const list = { display: 'grid', gap: 2.5, gridTemplateColumns: 'minmax(0, 1fr)' };
const heading = { ...display, color: TEXT, fontWeight: 700 };

function Section({ title, children }) {
  return (
    <Box component="section" sx={{ mt: 6, '&:first-of-type': { mt: 0 } }}>
      <Typography component="h2" sx={{ ...heading, fontSize: { xs: 26, md: 32 }, mb: 2.5 }}>{title}</Typography>
      <Box sx={list}>{children}</Box>
    </Box>
  );
}

function Note({ children }) {
  return (
    <Card sx={{ p: 3 }}>
      <Typography sx={{ ...body, color: CYAN, fontSize: 18 }}>{children}</Typography>
    </Card>
  );
}

function FollowUs() {
  return <>Follow us on <ExternalLink href={INSTAGRAM_URL} style={{ color: 'inherit' }}>Instagram</ExternalLink> for updates.</>;
}

const eventCards = (events, upcoming) => events.map((event) => (
  <EventCard key={`${event.title} ${event.startDay}`} event={event} upcoming={upcoming} />
));

function Upcoming({ status, events }) {
  if (status === 'loading') return <Note>Loading events...</Note>;
  if (status === 'failed') return <Note>We could not load events right now. <FollowUs /></Note>;
  if (events.length === 0) return <Note>Nothing scheduled right now. <FollowUs /></Note>;
  return eventCards(events, true);
}

function OlderYear({ year, sheetId, now }) {
  const { rows } = useContent(sheetId, 'Events');
  const { past } = splitEvents(rows, now);
  if (past.length === 0) return null;
  return (
    <>
      <Typography component="h3" sx={{ ...heading, fontSize: 24, mt: 2 }}>{year}</Typography>
      {eventCards(past)}
    </>
  );
}

export default function Events() {
  const now = new Date();
  const { status, upcoming, past, olderYears } = useEvents(now);

  return (
    <Page kicker="// EVENTS" title="Events"
      intro="Explore our catalogue of upcoming and past events, showcasing a spectrum of amazing events.">
      <Section title="Announcements">
        {announcements.map((announcement) => <EventCard key={announcement.title} event={announcement} />)}
      </Section>
      <Section title="Upcoming">
        <Upcoming status={status} events={upcoming} />
      </Section>
      <Section title="Past">
        {eventCards(past)}
        {olderYears.map((older) => (
          <OlderYear key={older.Year} year={older.Year} sheetId={older['Sheet ID']} now={now} />
        ))}
      </Section>
    </Page>
  );
}
