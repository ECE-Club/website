import React from 'react';
import { Box, Container, Typography } from '@mui/material';
import Trace from './Trace';
import { chip } from '../lib/circuitBackground';
import { pageTitle, paragraph } from '../theme';
import usePageInfo from '../hooks/usePageInfo';

// `children` are TraceItems. `description` is for search engines, when the intro does not say enough.
// `hidden` keeps the page out of them.
function Page({ title, intro, description = intro, hidden, children }) {
  usePageInfo({ title, description, hidden });
  return (
    <Container maxWidth="lg" sx={{ pt: { xs: 4, md: 7 }, pb: 6 }}>
      <Box sx={{ ...chip, boxSizing: 'border-box', width: { md: 'fit-content' }, maxWidth: 720 }}>
        <Typography component="h1" sx={pageTitle}>{title}</Typography>
        {intro && <Typography sx={{ ...paragraph, mt: 2 }}>{intro}</Typography>}
      </Box>
      <Trace>{children}</Trace>
    </Container>
  );
}

export default Page;
