import React from 'react';
import { Link } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import Page from '../components/Page';
import { TraceItem } from '../components/Trace';
import { ghostBtn, primaryBtn } from '../theme';

function NotFound() {
  return (
    <Page title="Page not found" intro="Open circuit: nothing is connected at this address." hidden>
      <TraceItem>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
          <Button component={Link} to="/" sx={primaryBtn}>Home</Button>
          <Button component={Link} to="/events" sx={ghostBtn}>Events</Button>
        </Box>
      </TraceItem>
    </Page>
  );
}

export default NotFound;
