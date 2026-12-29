import React from 'react';
import { Link } from 'react-router-dom';
import { Typography } from '@mui/material';
import { AMBER, TEXT, body, mono } from '../theme';
import useEvents from '../hooks/useEvents';
import { formatWhen } from '../lib/events';

function NextEvent() {
  const [next] = useEvents(new Date()).upcoming;
  if (!next) return null;
  return (
    <Typography sx={{ ...body, color: TEXT, mt: 3 }}>
      <span style={{ ...mono, color: AMBER, fontSize: 13 }}>Next: </span>
      <Link to="/events" style={{ color: 'inherit' }}>{next.title}</Link>, {formatWhen(next)}
    </Typography>
  );
}

export default NextEvent;
