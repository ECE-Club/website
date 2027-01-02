import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Typography } from '@mui/material';
import Page from '../components/Page';
import Note from '../components/Note';
import EventCard from '../components/EventCard';
import ExternalLink from '../components/ExternalLink';
import { TraceItem } from '../components/Trace';
import { CYAN, SOFT, itemTitle, mono, primaryBtn, sectionTitle } from '../theme';
import useContent from '../hooks/useContent';
import useEvents from '../hooks/useEvents';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';
import { splitEvents } from '../lib/events';

function Heading({ children }) {
  return <TraceItem section><Typography component="h2" sx={sectionTitle}>{children}</Typography></TraceItem>;
}

function FollowUs() {
  const instagram = safeLink(useLinks().instagram);
  return <>Follow us on <ExternalLink href={instagram} style={{ color: CYAN }}>Instagram</ExternalLink> for updates.</>;
}

const eventKey = ({ title, startDay }) => `${title} ${startDay}`;
const yearOf = ({ startDay }) => startDay.slice(0, 4);

// Past events, newest first, with a stop on the trace wherever a new year starts.
const pastEvents = (events) => events.map((event, i) => (
  <React.Fragment key={eventKey(event)}>
    {(i === 0 || yearOf(event) !== yearOf(events[i - 1])) && (
      <TraceItem section><Typography sx={{ ...mono, color: SOFT, fontSize: 20, lineHeight: 1.3 }}>{yearOf(event)}</Typography></TraceItem>
    )}
    <EventCard event={event} />
  </React.Fragment>
));

function Upcoming({ status, events }) {
  if (status === 'loading') return <Note>Loading events...</Note>;
  if (status === 'failed') return <Note>We could not load events right now. <FollowUs /></Note>;
  if (events.length === 0) return <Note>Nothing scheduled right now. <FollowUs /></Note>;
  return events.map((event, i) => <EventCard key={eventKey(event)} event={event} upcoming next={i === 0} />);
}

function OlderYear({ year, sheetId, now }) {
  const { rows } = useContent(sheetId, 'Events');
  const { past } = splitEvents(rows, now);
  if (past.length === 0) return null;
  return (
    <>
      <TraceItem section><Typography component="h3" sx={itemTitle}>{year}</Typography></TraceItem>
      {pastEvents(past)}
    </>
  );
}

export default function Events() {
  const now = new Date();
  const { status, announcements, upcoming, past, olderYears } = useEvents(now);

  return (
    <Page title="Events" intro="What is coming up, and what we have done so far.">
      {announcements.length > 0 && <Heading>Announcements</Heading>}
      {announcements.map((announcement) => <EventCard key={announcement.title} event={announcement} />)}
      <Heading>Upcoming</Heading>
      {upcoming.filter(({ sale }) => sale?.kind === 'rsvp' && sale.state === 'open').length > 1 && (
        <TraceItem><Button component={Link} to="/rsvp" sx={primaryBtn}>Choose an event to RSVP for</Button></TraceItem>
      )}
      <Upcoming status={status} events={upcoming} />
      <Heading>Past</Heading>
      {pastEvents(past)}
      {olderYears.map((older) => (
        <OlderYear key={older.Year} year={older.Year} sheetId={older['Sheet ID']} now={now} />
      ))}
    </Page>
  );
}
