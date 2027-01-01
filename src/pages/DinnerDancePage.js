import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import Card from '../components/Card';
import Countdown from '../components/Countdown';
import Page from '../components/Page';
import ExternalLink from '../components/ExternalLink';
import Terminal, { Facts } from '../components/Terminal';
import { TraceItem } from '../components/Trace';
import { AMBER, CYAN, LINE, MUTED, TEXT, itemTitle, mono, paragraph, primaryBtn, sectionTitle, textLink } from '../theme';
import useContent from '../hooks/useContent';
import useDinnerDance from '../hooks/useDinnerDance';
import useEvents from '../hooks/useEvents';
import { useLinks } from '../hooks/useSiteContent';
import { pictures, safeLink } from '../lib/drive';
import { splitEvents } from '../lib/events';
import { className, formatDate, limitText } from '../lib/dinnerDance';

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

const greyedOut = { '&.Mui-disabled': { bgcolor: LINE, borderColor: LINE, color: MUTED } };

const TBA = 'To be announced';

const EXPECT = ['Great views', 'Dancing all night', 'Drinks for ages 19+, with a drink ticket', 'Memories with your ECE friends'];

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
    <Terminal path="~/dinner-dance.txt" sx={{ minWidth: 0 }}>
      <Facts rows={[
        ['Date', date ? <Box component="span" sx={{ color: AMBER }}>{date}</Box> : TBA],
        ['Venue', settings.venue || TBA],
        ['Address', settings.address || TBA],
        ['Times', settings.times || TBA],
      ]} />
    </Terminal>
  );
}

const NO_TICKETS = [{ Name: 'Dinner Dance ticket', Price: 'Price to be announced' }];

// The button stays grey until the status is on-sale and there is a link to buy from.
function TicketBox({ status, settings, tickets }) {
  const { date } = settings;
  const link = safeLink(settings['ticket link']);
  const canBuy = status === 'on-sale' && link.startsWith('https:');
  const shown = status === 'on-sale' && !canBuy ? 'announced' : status;
  return (
    <Card component="section" aria-label="Tickets" sx={{ p: { xs: 2.5, md: 3 } }}>
      <Typography component="h2" sx={sectionTitle}>Get your tickets</Typography>
      {!['sold-out', 'closed'].includes(shown) && <Typography sx={{ ...paragraph, color: AMBER }}>{limitText(settings)}</Typography>}
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, my: 2, borderTop: `1px solid ${LINE}` }}>
        {(tickets.length ? tickets : NO_TICKETS).map((ticket) => (
          <Box component="li" key={ticket.Name} sx={{ py: 1.5, borderBottom: `1px solid ${LINE}`, overflowWrap: 'anywhere' }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 2 }}>
              <Typography component="h3" sx={itemTitle}>{ticket.Name}</Typography>
              <Typography sx={{ ...mono, color: TEXT, fontSize: 16 }}>{ticket.Price}</Typography>
            </Box>
            {ticket.Includes && <Typography sx={paragraph}>{ticket.Includes}</Typography>}
          </Box>
        ))}
      </Box>
      {formatDate(date) && (
        <>
          <Typography sx={{ ...paragraph, mb: 0.5 }}>Countdown to the dance</Typography>
          <Countdown date={date} />
        </>
      )}
      {canBuy
        ? <Button fullWidth href={link} target="_blank" rel="noopener noreferrer" sx={{ ...primaryBtn, mt: 2 }}>Buy tickets</Button>
        : (
          <>
            <Button fullWidth disabled aria-describedby="ticket-status" sx={{ ...primaryBtn, ...greyedOut, mt: 2 }}>Buy tickets</Button>
            <Typography component="div" id="ticket-status" sx={{ ...paragraph, mt: 1.5 }}>{MESSAGES[shown]}</Typography>
          </>
        )}
    </Card>
  );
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
  const { status, settings, tickets } = useDinnerDance(now);
  const ready = !['loading', 'failed'].includes(status);
  const coming = ready && status !== 'over';
  const title = ['ECE Dinner Dance', className(settings.date)].filter(Boolean).join(' ');

  return (
    <Page title={title} description="The ECE Club's yearly dinner dance at the University of Toronto: date, venue, tickets and past years.">
      <TraceItem next={coming} wide>
        <Box sx={{ display: 'grid', gap: 3, alignItems: 'start', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' } }}>
          {ready && <Details settings={settings} />}
          {coming
            ? <TicketBox status={status} settings={settings} tickets={tickets} />
            : <Typography component="div" sx={paragraph}>{MESSAGES[status]}</Typography>}
        </Box>
      </TraceItem>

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
