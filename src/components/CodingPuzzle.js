import React, { useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import Card from './Card';
import ExternalLink from './ExternalLink';
import usePuzzleProgress from '../hooks/usePuzzleProgress';
import { problemFor } from '../lib/codingProblem';
import { CYAN, TEXT, MUTED, SOFT, AMBER, display, body, mono, primaryBtn, ghostBtn } from '../theme';

const focusRing = { '&.Mui-focusVisible': { outline: `2px solid ${CYAN}`, outlineOffset: 2 } };
const noLift = { '@media (hover: hover)': {} };
const text = { ...body, color: SOFT, lineHeight: 1.6 };

function CodingPuzzle({ day }) {
  const { title, slug, topic, hint } = problemFor(day);
  const { solved, streak, solve } = usePuzzleProgress('coding', day);
  const [hintOpen, setHintOpen] = useState(false);

  return (
    <Card component="section" aria-labelledby="coding-heading" sx={{ ...noLift, p: { xs: 2.5, md: 4 } }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', columnGap: 2 }}>
        <Typography id="coding-heading" component="h2" sx={{ ...display, color: TEXT, fontWeight: 700, fontSize: { xs: 24, md: 28 } }}>
          Coding
        </Typography>
        {streak > 0 && (
          <Typography sx={{ ...mono, color: AMBER, fontSize: 14 }}>
            Streak: {streak} {streak === 1 ? 'day' : 'days'}
          </Typography>
        )}
      </Box>

      <Typography component="h3" sx={{ ...display, color: TEXT, fontWeight: 600, fontSize: { xs: 20, md: 22 }, mt: 2.5 }}>
        {title}
      </Typography>
      <Typography sx={{ ...mono, color: CYAN, fontSize: 14, mt: 0.5 }}>{topic}</Typography>
      <Typography sx={{ ...body, color: MUTED, lineHeight: 1.6, mt: 1.5 }}>
        The problem opens on LeetCode. You need a free LeetCode account to submit your answer there.
      </Typography>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 2.5 }}>
        <Button component={ExternalLink} href={`https://leetcode.com/problems/${slug}/`} sx={{ ...primaryBtn, ...focusRing }}>
          Open on LeetCode
        </Button>
        <Button aria-expanded={hintOpen} aria-controls="coding-hint" onClick={() => setHintOpen(!hintOpen)}
          sx={{ ...ghostBtn, ...focusRing }}>
          {hintOpen ? 'Hide hint' : 'Show hint'}
        </Button>
        {/* Stays in place once solved, so keyboard users do not lose their spot. */}
        <Button aria-disabled={solved} onClick={() => !solved && solve()}
          sx={{ ...ghostBtn, ...focusRing, ...(solved && { opacity: 0.6, pointerEvents: 'none' }) }}>
          I solved it
        </Button>
      </Box>

      <Typography id="coding-hint" hidden={!hintOpen} sx={{ ...text, mt: 2 }}>{hint}</Typography>
      {/* Always on the page, because screen readers only announce changes inside it. */}
      <Box role="status">
        {solved && (
          <Typography sx={{ ...text, color: TEXT, fontWeight: 600, mt: 2 }}>
            ✓ Solved for today. A new problem comes at 4 am Toronto time.
          </Typography>
        )}
      </Box>
    </Card>
  );
}

export default CodingPuzzle;
