import React from 'react';
import { Box, Container } from '@mui/material';
import ExternalLink from './ExternalLink';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';
import { INK, LINE, MUTED, body, textLink } from '../theme';

function Footer() {
  const { instagram, discord, email } = useLinks();
  const links = [['Instagram', instagram], ['Discord', discord], [email, `mailto:${email}`]];

  return (
    <Box component="footer" sx={{ bgcolor: INK, borderTop: `1px solid ${LINE}` }}>
      <Container maxWidth="lg" sx={{
        ...body, color: MUTED, fontSize: 14, py: 3,
        display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 4, rowGap: 1,
      }}>
        <span>University of Toronto Electrical and Computer Engineering Club</span>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3 }}>
          {links.filter(([, link]) => safeLink(link)).map(([name, link]) => (
            <Box key={name} component={ExternalLink} href={safeLink(link)} sx={{ ...textLink, py: 1 }}>{name}</Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}

export default Footer;
