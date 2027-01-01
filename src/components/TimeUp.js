import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Button, Container } from '@mui/material';
import { AMBER, INK, body } from '../theme';

// Says why a buyer is back here after the checkout ran out of time.
export default function TimeUp() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  if (!state?.timeUp) return null;
  return (
    <Box role="alert" sx={{ ...body, bgcolor: AMBER, color: INK, fontSize: 16, fontWeight: 600 }}>
      <Container maxWidth="lg" sx={{ py: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
        Your {state.timeUp} minutes ran out, so nothing was ordered. You can start again.
        <Button onClick={() => navigate(pathname, { replace: true })} sx={{ color: INK, fontWeight: 700 }}>Close</Button>
      </Container>
    </Box>
  );
}
