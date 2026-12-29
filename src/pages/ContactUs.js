import React from 'react';
import { Box, Typography } from '@mui/material';
import ExternalLink from '../components/ExternalLink';
import Page from '../components/Page';
import { TraceItem } from '../components/Trace';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';
import { itemTitle, paragraph, textLink } from '../theme';

// "https://linktr.ee/ece__club" is shown as "@ece__club"
const handle = (link) => `@${link.split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? ''}`;

function ContactUs() {
  const links = useLinks();
  const instagram = safeLink(links.instagram);
  const linktree = safeLink(links.linktree);
  const ways = [
    ['Instagram', instagram, handle(instagram), 'Announcements, promotions, and more. DMs always open.'],
    ['Discord', safeLink(links.discord), 'Join the server', 'Our community. Join here for everything ECE Club.'],
    ['Email', safeLink(`mailto:${links.email}`), links.email, 'Reach out here for formal inquiries. Fast replies.'],
    ['Linktree', linktree, handle(linktree), 'All of the links and resources you need in one place.'],
  ];

  return (
    <Page title="Contact Us" intro="The best ways to get in touch." description="How to reach the ECE Club at the University of Toronto.">
      {ways.map(([name, link, label, info]) => (
        <TraceItem key={name}>
          <Typography component="h2" sx={itemTitle}>{name}</Typography>
          <Typography sx={{ ...paragraph, mt: 0.5 }}>{info}</Typography>
          <Box component={ExternalLink} href={link} sx={{ ...textLink, display: 'inline-block', mt: 1, overflowWrap: 'anywhere' }}>{label}</Box>
        </TraceItem>
      ))}
    </Page>
  );
}

export default ContactUs;
