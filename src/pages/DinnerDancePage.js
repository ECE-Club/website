import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import Page from '../components/Page';
import ExternalLink from '../components/ExternalLink';
import Terminal, { Facts } from '../components/Terminal';
import { TraceItem } from '../components/Trace';
import { AMBER, CYAN, MUTED, TEXT, itemTitle, mono, paragraph, primaryBtn, sectionTitle, textLink } from '../theme';
import useContent from '../hooks/useContent';
import useEvents from '../hooks/useEvents';
import { useLinks, useYearContent } from '../hooks/useSiteContent';
import { isShown, pictures, safeLink, settings as toSettings } from '../lib/drive';
import { splitEvents } from '../lib/events';
import { className, dinnerDanceStatus, formatDate } from '../lib/dinnerDance';

function Instagram() {
  const link = safeLink(useLinks().instagram);
  return <ExternalLink href={link} style={{ color: CYAN }}>Instagram</ExternalLink>;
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

const TBA = 'To be announced';

const EXPECT = ['A three-course meal', 'Dancing', 'A night out with ECE'];

function useDinnerDance() {
  const details = useYearContent('Dinner Dance');
  const prices = useYearContent('Dinner Dance Tickets');
  return { status: details.status, settings: toSettings(details.rows), tickets: prices.rows };
}

function Section({ title, children }) {
  return (
    <TraceItem section>
      <Typography component="h2" sx={sectionTitle}>{title}</Typography>
      {children}
    </TraceItem>
  );
}

function Details({ settings }) {
  const date = formatDate(settings.date);
  return (
    <Terminal path="~/dinner-dance.txt" sx={{ maxWidth: 640, mb: 3 }}>
      <Facts rows={[
        ['Date', date ? <Box component="span" sx={{ color: AMBER }}>{date}</Box> : TBA],
        ['Venue', settings.venue || TBA],
        ['Address', settings.address || TBA],
        ['Times', settings.times || TBA],
      ]} />
    </Terminal>
  );
}

function TicketStatus({ status, link }) {
  if (status === 'on-sale' && link?.startsWith('https:')) {
    return (
      <Button href={link} target="_blank" rel="noopener noreferrer" sx={primaryBtn}>
        Get tickets
      </Button>
    );
  }
  return <Typography component="div" sx={paragraph}>{MESSAGES[status === 'on-sale' ? 'announced' : status]}</Typography>;
}

const danceCards = (events) => events
  .filter((event) => event.type?.toLowerCase() === 'dinner dance')
  .map(({ startDay, location, image, photos }) => {
    const [picture] = pictures(image);
    const name = className(startDay);
    return (
      <TraceItem key={startDay}>
        <Box sx={{ display: 'flex', gap: 3 }}>
          {picture && (
            <Box component="img" src={picture} alt="" loading="lazy"
              sx={{ width: { xs: 96, sm: 160 }, height: { xs: 96, sm: 120 }, objectFit: 'cover', borderRadius: '4px', flexShrink: 0 }} />
          )}
          <div>
            <Typography component="h3" sx={itemTitle}>{name}</Typography>
            <Typography sx={{ ...mono, color: MUTED, fontSize: 14, mt: 0.5 }}>{formatDate(startDay)}</Typography>
            <Typography sx={paragraph}>{location}</Typography>
            <Box component={Link} to={`/events#${startDay}`} sx={{ ...textLink, display: 'inline-block', py: 1 }}>
              See {name} {pictures(photos).length > 0 ? 'photos' : 'details'}
            </Box>
          </div>
        </Box>
      </TraceItem>
    );
  });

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
  const danceStatus = status === 'ready' ? dinnerDanceStatus(settings, now) : status;
  const title = ['ECE Dinner Dance', className(settings.date)].filter(Boolean).join(' ');

  return (
    <Page title={title} description="The ECE Club's yearly dinner dance at the University of Toronto: date, venue, tickets and past years.">
      <TraceItem next={status === 'ready' && danceStatus !== 'over'}>
        {status === 'ready' && <Details settings={settings} />}
        <TicketStatus status={danceStatus} link={safeLink(settings['ticket link'])} />
      </TraceItem>

      {shownTickets.length > 0 && (
        <Section title="Tickets">
          <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 2 }}>
            {shownTickets.map((ticket) => (
              <Box component="li" key={ticket.Name} sx={{ overflowWrap: 'anywhere' }}>
                <Typography component="h3" sx={itemTitle}>{ticket.Name}</Typography>
                <Typography sx={{ ...mono, color: TEXT, fontSize: 16 }}>{ticket.Price}</Typography>
                <Typography sx={paragraph}>{ticket.Includes}</Typography>
              </Box>
            ))}
          </Box>
        </Section>
      )}

      <Section title="What to expect">
        <Box component="ul" sx={{ ...paragraph, pl: 2.5, m: 0, mt: 1.5, mb: 2 }}>
          {EXPECT.map((item) => <li key={item}>{item}</li>)}
        </Box>
      </Section>

      {(pastDances.length > 0 || olderYears.length > 0) && <Section title="Past years" />}
      {pastDances}
      {olderYears.map((older) => <OlderDances key={older.Year} sheetId={older['Sheet ID']} now={now} />)}
    </Page>
  );
}
