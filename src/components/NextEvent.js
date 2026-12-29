import React from 'react';
import { Link } from 'react-router-dom';
import { Box } from '@mui/material';
import { AMBER, CYAN } from '../theme';
import useEvents from '../hooks/useEvents';
import { formatWhen } from '../lib/events';

function NextEvent() {
  const [next] = useEvents(new Date()).upcoming;
  if (!next) return <>Nothing scheduled right now</>;
  return (
    <>
      <Link to="/events" style={{ color: CYAN }}>{next.title}</Link>
      <Box sx={{ color: AMBER }}>{formatWhen(next)}</Box>
    </>
  );
}

export default NextEvent;
