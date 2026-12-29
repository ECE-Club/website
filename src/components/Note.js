import React from 'react';
import { Typography } from '@mui/material';
import Card from './Card';
import { CYAN, body } from '../theme';

export function emptyNote(status, things) {
  if (status === 'loading') return `Loading ${things}...`;
  if (status === 'failed') return `We could not load ${things} right now.`;
  return `No ${things} right now.`;
}

export default function Note({ children }) {
  return (
    <Card sx={{ p: 3 }}>
      <Typography sx={{ ...body, color: CYAN, fontSize: 18 }}>{children}</Typography>
    </Card>
  );
}
