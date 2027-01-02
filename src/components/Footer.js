import React from 'react';
import { Box, Container } from '@mui/material';
import ExternalLink from './ExternalLink';
import { useLinks } from '../hooks/useSiteContent';
import { safeLink } from '../lib/drive';
import { GA_ID } from '../config';
import { INK, LINE, MUTED, TEXT, body, display, textLink } from '../theme';

const row = { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', columnGap: 4, rowGap: 2 };

// The university's name is in words, because student groups may not use its official signature.
function Footer() {
  const { instagram, discord, email } = useLinks();
  const links = [['Instagram', instagram], ['Discord', discord], [email, `mailto:${email}`]];

  return (
    <Box component="footer" sx={{ ...body, bgcolor: INK, color: MUTED, borderTop: `1px solid ${LINE}`, fontSize: 14 }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Box sx={{ ...row, pb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Box component="img" src={`${process.env.PUBLIC_URL}/logo-white.svg`} alt="" sx={{ width: 48, height: 48, flexShrink: 0 }} />
            <div>
              <Box sx={{ ...display, color: TEXT, fontSize: 17, lineHeight: 1.4 }}>Electrical and Computer Engineering Club</Box>
              University of Toronto
            </div>
          </Box>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', columnGap: 3 }}>
            {links.filter(([, link]) => safeLink(link)).map(([name, link]) => (
              <Box key={name} component={ExternalLink} href={safeLink(link)} sx={{ ...textLink, py: 1 }}>{name}</Box>
            ))}
          </Box>
        </Box>
        <Box sx={{ borderTop: `1px solid ${LINE}`, pt: 3 }}>
          Site maintained by the ECE Club.
          {GA_ID && ' We count visits with Google Analytics, which uses cookies. We do not send it your name, email or order.'}
        </Box>
      </Container>
    </Box>
  );
}

export default Footer;
