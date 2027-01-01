import React, { useState } from 'react';
import { Box, Button, ButtonBase, Dialog, Typography } from '@mui/material';
import { pictures } from '../lib/drive';
import { CYAN, INK, MUTED, TEXT, mono } from '../theme';

// Small pictures that open large on the same page. `size` is their height, and about their width.
export default function Photos({ title, cell, size = 140 }) {
  const photos = pictures(cell);
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  if (photos.length === 0) return null;

  const alt = (i) => `${title}, photo ${i + 1}`;
  const move = (step) => setIndex((i) => (i + step + photos.length) % photos.length);

  return (
    <>
      <Box sx={{ display: 'grid', gap: 1.5, mt: 2, gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${size}px), 1fr))` }}>
        {photos.map((src, i) => (
          <ButtonBase key={src} onClick={() => { setIndex(i); setOpen(true); }}
            sx={{ borderRadius: '4px', overflow: 'hidden', '&:hover img': { transform: 'scale(1.05)' } }}>
            <Box component="img" src={src} alt={alt(i)} loading="lazy"
              sx={{ display: 'block', width: '100%', height: size, objectFit: 'cover', transition: 'transform 300ms', '@media (prefers-reduced-motion: reduce)': { transition: 'none' } }} />
          </ButtonBase>
        ))}
      </Box>
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm"
        PaperProps={{ 'aria-label': `${title} photos`, sx: { bgcolor: INK, color: TEXT, m: 2 } }}>
        <Box component="img" src={photos[index]} alt={alt(index)}
          sx={{ display: 'block', maxWidth: '100%', maxHeight: '75vh', objectFit: 'contain' }} />
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1 }}>
          {photos.length > 1 && (
            <>
              <Button onClick={() => move(-1)} sx={{ color: TEXT }}>Previous</Button>
              <Typography sx={{ ...mono, color: MUTED, fontSize: 13 }}>{index + 1} / {photos.length}</Typography>
              <Button onClick={() => move(1)} sx={{ color: TEXT }}>Next</Button>
            </>
          )}
          <Button onClick={() => setOpen(false)} sx={{ color: CYAN, ml: 'auto' }}>Close</Button>
        </Box>
      </Dialog>
    </>
  );
}
