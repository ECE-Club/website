import React from 'react';
import { Container, Typography } from '@mui/material';
import { CYAN, TEXT, MUTED, display, body, mono } from '../theme';
import useTitle from '../hooks/useTitle';

function Page({ kicker, title, intro, children }) {
  useTitle(title);
  return (
    <Container maxWidth="lg" sx={{ py: { xs: 5, md: 8 } }}>
      <Typography sx={{ ...mono, color: CYAN, fontSize: 13, letterSpacing: 1.5 }}>{kicker}</Typography>
      <Typography component="h1" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 28, md: 38 }, mt: 0.5 }}>
        {title}
      </Typography>
      {intro && (
        <Typography sx={{ ...body, color: MUTED, fontSize: { xs: 17, md: 19 }, lineHeight: 1.7, maxWidth: 780, mt: 2 }}>
          {intro}
        </Typography>
      )}
      <div style={{ marginTop: 32 }}>{children}</div>
    </Container>
  );
}

export default Page;
