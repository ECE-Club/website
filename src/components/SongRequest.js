import React, { useRef, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import MusicIcon from '@mui/icons-material/MusicNote';
import Captcha from './checkout/Captcha';
import callWithRetry from '../lib/retry';
import uuid from '../lib/uuid';
import { AMBER, CYAN, INK, LINE, NAVY, TEXT, body, itemTitle, paragraph, primaryBtn } from '../theme';

const EMPTY = { song: '', artist: '' };

function Field({ id, label, ...props }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box component="label" htmlFor={id} sx={{ ...body, display: 'block', color: TEXT, fontWeight: 600, mb: 0.75 }}>{label}</Box>
      {/* The pattern refuses an answer of only spaces */}
      <Box component="input" id={id} required pattern=".*\S.*" maxLength={100} autoComplete="off" {...props} sx={{
        ...body, fontSize: 16, color: TEXT, bgcolor: INK, height: 48, width: '100%', boxSizing: 'border-box', px: 1.75,
        border: `1px solid ${LINE}`, borderRadius: '8px', '&:focus-visible': { outline: `2px solid ${CYAN}`, outlineOffset: 1 },
      }} />
    </Box>
  );
}

function SongForm({ onSent }) {
  const [words, setWords] = useState(EMPTY);
  const [captcha, setCaptcha] = useState('');
  const [boxNumber, setBoxNumber] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  // Kept for another try of the same song, so a lost reply does not add it twice.
  const token = useRef('');

  const type = (field) => (event) => {
    token.current = '';
    setWords({ ...words, [field]: event.target.value });
  };

  const send = async (event) => {
    event.preventDefault();
    if (!captcha) { setProblem('Complete the security check first.'); return; }
    setSending(true);
    setProblem('');
    token.current = token.current || uuid();
    const answer = await callWithRetry('song', { ...words, token: token.current, captcha });
    if (answer.ok) { onSent(words.song.trim()); return; }
    setSending(false);
    setProblem(answer.reason === 'busy' ? 'We could not send your song. Check your connection and try again.' : answer.message);
    // Each answer works once
    setCaptcha('');
    setBoxNumber((number) => number + 1);
  };

  return (
    <Box component="form" onSubmit={send} sx={{ display: 'grid', gap: 2, mt: 2.5 }}>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' } }}>
        <Field id="song" label="Song name" value={words.song} onChange={type('song')} disabled={sending} autoFocus />
        <Field id="artist" label="Artist" value={words.artist} onChange={type('artist')} disabled={sending} />
      </Box>
      {/* The check is 300 px wide, a little more than a small phone leaves here */}
      <Box sx={{ mx: { xs: -1, sm: 0 } }}><Captcha key={boxNumber} onAnswer={setCaptcha} onFail={setBlocked} /></Box>
      {(blocked || problem) && (
        <Typography role="alert" sx={{ ...body, color: AMBER, fontWeight: 600 }}>
          {blocked ? 'The security check did not load. Turn off your ad or script blocker for this site, then reload the page.' : problem}
        </Typography>
      )}
      <Button type="submit" disabled={sending || blocked} sx={{ ...primaryBtn, justifySelf: 'start', '&.Mui-disabled': { color: INK, opacity: 0.5 } }}>
        {sending ? 'Sending...' : 'Send request'}
      </Button>
    </Box>
  );
}

// Asks for songs for the party's playlist. They go to the Songs tab of the order Sheet.
export default function SongRequest() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState('');
  const start = () => { setSent(''); setOpen(true); };
  const finish = (song) => { setSent(song); setOpen(false); };

  return (
    <Box sx={{ mt: 2, p: 2.5, borderRadius: '16px', border: `1px solid ${LINE}`, borderLeft: `4px solid ${AMBER}`, bgcolor: `${NAVY}cc` }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <MusicIcon sx={{ color: AMBER, fontSize: 32 }} />
        <Box role="status" sx={{ flex: '1 1 200px', minWidth: 0, overflowWrap: 'anywhere' }}>
          <Typography component="h3" sx={itemTitle}>{sent ? 'Thanks for the song!' : 'Have a song you want played?'}</Typography>
          <Typography sx={paragraph}>{sent ? `We got "${sent}".` : 'Tell us and we will try to fit it in.'}</Typography>
        </Box>
        {!open && <Button onClick={start} sx={primaryBtn}>{sent ? 'Request another' : 'Request a song'}</Button>}
      </Box>
      {open && <SongForm onSent={finish} />}
    </Box>
  );
}
