import React from 'react';
import { Box } from '@mui/material';
import { glass } from '../theme';

function Card({ sx, ...props }) {
  return <Box {...props} sx={{ ...glass, ...sx }} />;
}

export default Card;
