import React from 'react';
import { Typography } from '@mui/material';
import { TraceItem } from './Trace';
import { paragraph } from '../theme';

export function emptyNote(status, things) {
  if (status === 'loading') return `Loading ${things}...`;
  if (status === 'failed') return `We could not load ${things} right now.`;
  return `No ${things} right now.`;
}

// A sentence on the trace, for when there is nothing to list.
export default function Note({ children }) {
  return <TraceItem><Typography component="div" sx={paragraph}>{children}</Typography></TraceItem>;
}
