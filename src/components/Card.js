import React from 'react';
import { Box } from '@mui/material';
import { LINE, NAVY } from '../theme';

// A flat box, for something that is one object, such as a product. Lists do not need one.
function Card({ sx, ...props }) {
  return <Box {...props} sx={{ bgcolor: NAVY, border: `1px solid ${LINE}`, borderRadius: '4px', ...sx }} />;
}

export default Card;
