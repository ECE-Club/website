import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import CalendarIcon from '@mui/icons-material/CalendarMonth';
import ClockIcon from '@mui/icons-material/Schedule';
import PlaceIcon from '@mui/icons-material/Place';
import TicketIcon from '@mui/icons-material/ConfirmationNumber';
import PeopleIcon from '@mui/icons-material/Groups';
import RingIcon from '@mui/icons-material/RadioButtonUnchecked';
import ViewIcon from '@mui/icons-material/LocationCity';
import MusicIcon from '@mui/icons-material/MusicNote';
import DrinkIcon from '@mui/icons-material/LocalBar';
import CameraIcon from '@mui/icons-material/PhotoCamera';
import CnTower from '../components/CnTower';
import Countdown from '../components/Countdown';
import useAnswer from '../components/checkout/useAnswer';
import ExternalLink from '../components/ExternalLink';
import { HEADER_HEIGHT } from '../components/Navbar';
import Photos from '../components/Photos';
import { AMBER, CYAN, INK, LINE, MUTED, NAVY, TEXT, body, display, itemTitle, paragraph, primaryBtn, sectionTitle } from '../theme';
import useContent from '../hooks/useContent';
import useEvents from '../hooks/useEvents';
import usePageInfo from '../hooks/usePageInfo';
import useParty from '../hooks/useParty';
import { useLinks } from '../hooks/useSiteContent';
import { demand } from '../lib/checkout';
import { pictures, safeLink } from '../lib/drive';
import { splitEvents } from '../lib/events';
import { className, formatDate, nextMoment, timeLeft, yearOf } from '../lib/party';

function Instagram() {
  const link = safeLink(useLinks().instagram);
  return <ExternalLink href={link} style={{ color: CYAN }}>Instagram</ExternalLink>;
}

const MESSAGES = {
  loading: 'Loading details...',
  failed: <>We could not load the details right now. Follow us on <Instagram /> for updates.</>,
  tba: <>Tickets are not on sale yet. Follow us on <Instagram /> for the announcement.</>,
  announced: 'Tickets are not on sale yet.',
  'sold-out': 'Tickets are sold out.',
  closed: 'Ticket sales are closed.',
  over: "That's a wrap. Thanks for coming!",
};

const ICONS = { view: ViewIcon, music: MusicIcon, drink: DrinkIcon, camera: CameraIcon, ring: RingIcon, people: PeopleIcon };

// Everything that moves stops for people who ask their device for less motion.
const still = { '@media (prefers-reduced-motion: reduce)': { animation: 'none' } };
const rise = (delay) => ({
  '@keyframes rise': { from: { opacity: 0, transform: 'translateY(24px)' } },
  animation: `rise 700ms ${delay}ms ease-out backwards`, ...still,
});
// Sections rise as they are scrolled to, in browsers that can do it. Elsewhere they are simply there.
const reveal = {
  '@supports (animation-timeline: view())': {
    '@media (prefers-reduced-motion: no-preference)': {
      '@keyframes reveal': { from: { opacity: 0, transform: 'translateY(40px)' } },
      animation: 'reveal linear backwards', animationTimeline: 'view()', animationRange: 'entry 0% entry 60%',
    },
  },
};

// Out-of-focus party lights: [left %, top %, size in px, seconds to drift]
const LIGHTS = [[6, 62, 90, 9], [18, 20, 44, 12], [34, 74, 60, 10], [52, 14, 70, 14], [67, 66, 110, 11], [80, 26, 54, 9], [92, 58, 80, 13]];
const SECONDS_EACH = 6;

// Last years' pictures fade into each other behind the title.
function Backdrop({ photos }) {
  const total = photos.length * SECONDS_EACH;
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      {photos.map((src, i) => (
        <Box key={src} component="img" src={src} alt="" sx={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: i ? 0 : 1,
          ...(photos.length > 1 && {
            '@keyframes slide': {
              '0%': { opacity: 0, transform: 'scale(1)' }, '8%': { opacity: 1 }, [`${100 / photos.length}%`]: { opacity: 1 },
              [`${100 / photos.length + 8}%`]: { opacity: 0, transform: 'scale(1.1)' }, '100%': { opacity: 0 },
            },
            // The first picture starts already faded in
            animation: `slide ${total}s ${i * SECONDS_EACH - total * 0.08}s infinite both`,
          }),
          ...still,
        }} />
      ))}
      <Box sx={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${INK}99 0%, ${INK}80 45%, ${INK} 100%)` }} />
      {LIGHTS.map(([left, top, size, seconds]) => (
        <Box key={left} sx={{
          position: 'absolute', left: `${left}%`, top: `${top}%`, width: size, height: size, borderRadius: '50%',
          background: `radial-gradient(circle, ${AMBER}66, ${AMBER}00 70%)`,
          '@keyframes drift': { from: { transform: 'translateY(20px)', opacity: 0.3 }, to: { transform: 'translateY(-30px)', opacity: 1 } },
          animation: `drift ${seconds}s ease-in-out infinite alternate`, ...still,
        }} />
      ))}
    </Box>
  );
}

// Where to buy, or '' until tickets are on sale and the link is a safe one.
function buyLink(status, settings) {
  const link = safeLink(settings['ticket link']);
  return status === 'on-sale' && link.startsWith('https:') ? link : '';
}

// The sale's slug when the link is to our own checkout
const ownSlug = (link) => /^https:\/\/ece\.skule\.ca\/buy\/([\w-]+)$/.exec(link)?.[1] || '';

// Our own checkout opens in this tab, so Back returns here.
function BuyButton({ link, ...props }) {
  const slug = ownSlug(link);
  const to = slug ? { component: Link, to: `/buy/${slug}` } : { href: link, target: '_blank', rel: 'noopener noreferrer' };
  return <Button {...to} {...props}>Buy tickets</Button>;
}

function Fact({ icon: FactIcon, title, children }) {
  return (
    <Box component="li" sx={{ display: 'flex', gap: 2, alignItems: 'flex-start' }}>
      <Box sx={{ display: 'flex', p: 1.25, borderRadius: '12px', bgcolor: `${AMBER}1f`, color: AMBER }}><FactIcon /></Box>
      <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography sx={{ ...itemTitle, fontSize: 18 }}>{title}</Typography>
        {children && <Typography sx={paragraph}>{children}</Typography>}
      </Box>
    </Box>
  );
}

function Facts({ party, settings }) {
  return (
    <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, display: 'grid', gap: 2.5 }}>
      <Fact icon={CalendarIcon} title={formatDate(settings.date) || 'Date to be announced'}>{!settings.date && `Usually in ${party.month}.`}</Fact>
      <Fact icon={ClockIcon} title={settings.times || 'Times to be announced'}>{settings.note}</Fact>
      <Fact icon={PlaceIcon} title={settings.venue || 'Venue to be announced'}>{settings.address}</Fact>
      <Fact icon={TicketIcon} title={party.tickets}>{party.ticketNote}</Fact>
    </Box>
  );
}

const greyedOut = { '&.Mui-disabled': { bgcolor: LINE, borderColor: LINE, color: MUTED } };

const plainBox = {
  bgcolor: INK, border: `1px solid ${LINE}`, borderTop: `4px solid ${AMBER}`, borderRadius: '16px', p: { xs: 2.5, md: 3.5 },
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
};

// A party at the CN Tower sells its tickets inside one.
function TicketFrame({ venue, children }) {
  const tower = /\bcn tower\b/i.test(venue);
  return (
    <Box component="section" id="tickets" aria-label="Tickets" sx={{
      ...(tower ? {} : plainBox), position: { md: 'sticky' }, top: HEADER_HEIGHT + 24, scrollMarginTop: `${HEADER_HEIGHT + 24}px`,
    }}>
      {tower ? <CnTower>{children}</CnTower> : children}
    </Box>
  );
}

function TicketBox({ party, status, settings, tickets }) {
  const wanted = buyLink(status, settings);
  const { answer } = useAnswer('sale', 'slug', ownSlug(wanted));
  const soldOut = answer?.ok && answer.sale.state === 'sold_out';
  const pace = answer?.ok ? demand(answer.sale, new Date()) : [];
  const link = soldOut ? '' : wanted;
  const shown = soldOut ? 'sold-out' : status === 'on-sale' && !link ? 'announced' : status;
  const next = nextMoment({ status: shown, settings }, new Date());
  const opens = next.opens && next.date;
  const big = { ...primaryBtn, fontSize: 18, py: 1.5, mt: 2.5, borderRadius: '10px' };
  return (
    <TicketFrame venue={settings.venue}>
      <Typography component="h2" sx={sectionTitle}>Get your tickets</Typography>
      <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2, display: 'grid', gap: 1.5 }}>
        {(tickets.length ? tickets : [{ Name: `${party.short} ticket`, Price: 'Price to be announced' }]).map((ticket) => (
          <Box component="li" key={ticket.Name} sx={{
            p: 2, border: `1px solid ${LINE}`, borderRadius: '12px', bgcolor: NAVY, overflowWrap: 'anywhere',
            transition: 'border-color 200ms', '&:hover': { borderColor: AMBER },
          }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 2 }}>
              <Typography component="h3" sx={itemTitle}>{ticket.Name}</Typography>
              <Typography sx={{ ...body, color: AMBER, fontWeight: 600, fontSize: 18 }}>{ticket.Price}</Typography>
            </Box>
            {ticket.Includes && <Typography sx={{ ...paragraph, mt: 0.5 }}>{ticket.Includes}</Typography>}
          </Box>
        ))}
      </Box>
      {pace.map((words, i) => (
        <Typography key={words} sx={{ ...body, color: i ? TEXT : AMBER, fontWeight: 600, fontSize: i ? 16 : 18, textAlign: 'center', mt: i ? 0.5 : 2.5 }}>{words}</Typography>
      ))}
      {link
        ? <BuyButton fullWidth link={link} sx={big} />
        : <Button fullWidth disabled aria-describedby="ticket-status" sx={{ ...big, ...greyedOut }}>Buy tickets</Button>}
      {!link && <Typography component="div" id="ticket-status" sx={{ ...paragraph, mt: 1.5, textAlign: 'center' }}>{opens ? `Tickets go on sale ${formatDate(opens)}.` : MESSAGES[shown]}</Typography>}
    </TicketFrame>
  );
}

// Every picture of one year, which open large on this page
function PastParty({ party, event: { startDay, location, photos } }) {
  const name = className(yearOf(startDay));
  return (
    <Box sx={{ ...reveal, mt: 5 }}>
      <Typography component="h3" sx={{ ...display, color: AMBER, fontWeight: 700, fontSize: 32, lineHeight: 1.2 }}>{name}</Typography>
      <Typography sx={paragraph}>{[formatDate(startDay), location].filter(Boolean).join(' · ')}</Typography>
      <Photos title={`${party.short} ${name}`} cell={photos} size={220} />
    </Box>
  );
}

const ofParty = (party, events) => events.filter((event) => event.type?.toLowerCase() === party.type);
const PastParties = ({ party, events }) => ofParty(party, events).map((event) => <PastParty key={event.startDay} party={party} event={event} />);

function OlderParties({ party, sheetId, now }) {
  const { rows } = useContent(sheetId, 'Events');
  return <PastParties party={party} events={splitEvents(rows, now).past} />;
}

export default function PartyPage({ party }) {
  const now = new Date();
  const { past, olderYears } = useEvents(now);
  const { status, settings, tickets, year } = useParty(party, now);
  const parties = ofParty(party, past);
  const ready = !['loading', 'failed'].includes(status);
  const coming = ready && status !== 'over';
  const next = nextMoment({ status, settings }, now);
  const title = [party.name, className(year)].filter(Boolean).join(' ');
  usePageInfo({ title, description: party.about });

  return (
    <Box sx={{ bgcolor: INK, backgroundImage: `linear-gradient(${INK}, ${NAVY} 1400px)` }}>
      <Box sx={{ position: 'relative', display: 'flex', alignItems: 'flex-end', minHeight: { xs: 540, md: 600 } }}>
        <Backdrop photos={parties.slice(0, 3).flatMap(({ image }) => pictures(image).slice(0, 1))} />
        <Container maxWidth="lg" sx={{ position: 'relative', py: { xs: 5, md: 8 } }}>
          {ready && formatDate(settings.date) && (
            <Typography sx={{ ...body, ...rise(0), color: AMBER, fontWeight: 600, fontSize: { xs: 16, md: 20 } }}>{formatDate(settings.date)}</Typography>
          )}
          <Typography component="h1" sx={{
            ...display, ...rise(120), color: TEXT, fontWeight: 700, fontSize: { xs: 46, md: 84 }, lineHeight: 1.02, mt: 1, textWrap: 'balance',
          }}>{title}</Typography>
          {!coming && <Typography component="div" sx={{ ...paragraph, color: TEXT, fontSize: 20, mt: 2 }}>{MESSAGES[status]}</Typography>}
          {coming && (
            <>
              {formatDate(next.date) && (
                <Box sx={{ ...rise(240), mt: 3 }}>
                  <Countdown date={next.date} size={40} />
                  {timeLeft(next.date, now) && <Typography sx={{ ...body, color: TEXT, fontWeight: 600, fontSize: 18, mt: 1 }}>{next.opens ? 'until tickets go on sale' : `until the ${party.short}`}</Typography>}
                </Box>
              )}
              <Box sx={{ ...rise(360), mt: 4 }}>
                <Button href="#tickets" sx={{ ...primaryBtn, fontSize: 18, px: 4, py: 1.5, borderRadius: '10px' }}>See tickets</Button>
              </Box>
            </>
          )}
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
        <Box sx={{
          display: 'grid', columnGap: 7, rowGap: 5, alignItems: 'start',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: coming ? 'minmax(0, 7fr) minmax(0, 5fr)' : 'minmax(0, 1fr)' },
        }}>
          {coming && <Facts party={party} settings={settings} />}
          {coming && <Box sx={{ gridColumn: { md: 2 }, gridRow: { md: '1 / span 2' }, height: '100%' }}><TicketBox party={party} status={status} settings={settings} tickets={tickets} /></Box>}
          <section>
            <Typography component="h2" sx={sectionTitle}>What to expect</Typography>
            <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, mt: 2.5, display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
              {party.expect.map(([icon, name, text]) => (
                <Box component="li" key={name} sx={{
                  ...reveal, p: 2.5, borderRadius: '16px', border: `1px solid ${LINE}`, bgcolor: `${NAVY}cc`,
                  transition: 'border-color 200ms', '&:hover': { borderColor: AMBER },
                }}>
                  <Box component={ICONS[icon]} sx={{ color: AMBER, fontSize: 32 }} />
                  <Typography component="h3" sx={{ ...itemTitle, mt: 1 }}>{name}</Typography>
                  <Typography sx={paragraph}>{text}</Typography>
                </Box>
              ))}
            </Box>
          </section>
        </Box>

        {(parties.length > 0 || olderYears.length > 0) && (
          <Box component="section" sx={{ mt: { xs: 7, md: 10 } }}>
            <Typography component="h2" sx={{ ...sectionTitle, fontSize: { xs: 32, md: 44 } }}>Past years</Typography>
            <PastParties party={party} events={parties} />
            {olderYears.map((older) => <OlderParties party={party} key={older.Year} sheetId={older['Sheet ID']} now={now} />)}
          </Box>
        )}
      </Container>
    </Box>
  );
}
