import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button, Container, Typography } from '@mui/material';
import ExternalLink from '../components/ExternalLink';
import DinnerDanceBanner from '../components/DinnerDanceBanner';
import NextEvent from '../components/NextEvent';
import Shell from '../components/Shell';
import { Facts } from '../components/Terminal';
import Trace, { TraceItem } from '../components/Trace';
import { useLinks } from '../hooks/useSiteContent';
import usePageInfo from '../hooks/usePageInfo';
import { chip } from '../lib/circuitBackground';
import { safeLink } from '../lib/drive';
import { CYAN, ghostBtn, itemTitle, pageTitle, paragraph, primaryBtn, sectionTitle, textLink } from '../theme';

const whatWeDo = [
  {
    title: 'Events',
    text: 'From the ECE Dinner Dance to socials, we run the events that make the program feel like a community.',
    link: '/events',
    linkLabel: 'See all events',
  },
  { title: 'Mentorship', text: 'Lower-year ECE students get paired with upper-years who have been there.' },
  { title: 'Spaces', text: 'We manage the ECE Common Room and Study Hall, so you have somewhere to hang out and work.' },
  {
    title: 'Advocacy',
    text: 'We take academic concerns to ECE professors and represent students in the department.',
    link: '/contactus',
    linkLabel: 'Contact us',
  },
];

const terminalLink = { color: CYAN };

function Home() {
  usePageInfo();
  const links = useLinks();
  const discord = safeLink(links.discord);

  return (
    <>
      <DinnerDanceBanner />
      <Container maxWidth="lg" sx={{
        pt: { xs: 5, md: 9 }, display: 'grid', columnGap: 6, rowGap: 4, alignItems: 'stretch',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 7fr) minmax(0, 6fr)' },
      }}>
        <Box sx={chip}>
          <Typography component="h1" sx={pageTitle}>Electrical and Computer Engineering Club</Typography>
          <Typography sx={{ ...paragraph, fontSize: 20, mt: 2.5 }}>
            Your first stop for life as an undergraduate ECE student at UofT.
          </Typography>
          <Box sx={{ mt: 4, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
            {discord && <Button component={ExternalLink} href={discord} sx={primaryBtn}>Join the Discord</Button>}
            <Button component={Link} to="/events" sx={discord ? ghostBtn : primaryBtn}>See upcoming events</Button>
          </Box>
        </Box>
        <Shell height={{ xs: 380, md: 300 }} action={<Link to="/terminal" style={{ ...terminalLink, whiteSpace: 'nowrap' }}>Full page</Link>}>
          <Facts rows={[
            ['Next event', <NextEvent />],
            ['Puzzles', <><Link to="/puzzles" style={terminalLink}>Circuit and coding</Link>, new every day</>],
            ['Common room', 'BA1120'],
            ['Email', <a href={safeLink(`mailto:${links.email}`)} style={terminalLink}>{links.email}</a>],
          ]} />
        </Shell>
      </Container>

      <Container component="section" maxWidth="lg" sx={{ pb: 6 }}>
        <Trace>
          <TraceItem section>
            <Typography component="h2" sx={sectionTitle}>What we do</Typography>
            <Typography sx={{ ...paragraph, mt: 1.5, mb: 2 }}>
              We're a team of student volunteers dedicated to student life and academics for undergraduate ECE
              students. If there's a large event that involves ECEs, odds are we're involved.
            </Typography>
          </TraceItem>
          {whatWeDo.map(({ title, text, link, linkLabel }) => (
            <TraceItem key={title}>
              <Box sx={{ display: 'grid', columnGap: 4, rowGap: 0.5, gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: '180px minmax(0, 1fr)' } }}>
                <Typography component="h3" sx={itemTitle}>{title}</Typography>
                <div>
                  <Typography sx={paragraph}>{text}</Typography>
                  {link && <Box component={Link} to={link} sx={{ ...textLink, display: 'inline-block', mt: 1 }}>{linkLabel}</Box>}
                </div>
              </Box>
            </TraceItem>
          ))}
        </Trace>
      </Container>
    </>
  );
}

export default Home;
