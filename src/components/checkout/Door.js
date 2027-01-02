import React, { useState } from 'react';
import { Box } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import Scanner from './Scanner';
import callWithRetry from '../../lib/retry';
import { itemLabel } from '../../lib/checkout';
import { read, readJson, remove, write } from '../../lib/storage';
import uuid from '../../lib/uuid';
import { BLUE, Button, Column, H1, H2, INK, Icon, Panel, RED, Row, Screen, Text, WHITE, heading } from './ui';

// A phone checks people in once it holds the door code. The script checks the code each time.
const STORE = 'doorCode';
export const doorCode = () => read('localStorage', STORE) || '';
// The one event this phone is checking in, as { slug, name }. A new door code asks again.
const EVENT = 'doorEvent';
const doorEvent = () => readJson('localStorage', EVENT);
const keepEvent = (event) => write('localStorage', EVENT, JSON.stringify(event));

const atTime = (iso) => new Date(iso).toLocaleTimeString('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' })
  .replace(/a\.m\./, 'AM').replace(/p\.m\./, 'PM');

function CodeForm({ onSaved }) {
  const [code, setCode] = useState('');
  return (
    <Box component="form" sx={{ display: 'contents' }} onSubmit={(event) => {
      event.preventDefault();
      if (!code.trim()) return;
      write('localStorage', STORE, code.trim());
      remove('localStorage', EVENT);
      onSaved();
    }}>
      <Box component="label" htmlFor="door" sx={{ fontWeight: 600 }}>Door code</Box>
      <Box component="input" id="door" type="password" autoComplete="off" value={code} onChange={(event) => setCode(event.target.value)}
        sx={{ height: 50, px: '14px', borderRadius: '8px', border: '1.5px solid #6b7c9e', fontSize: 17 }} />
      <Button type="submit">Save door code</Button>
    </Box>
  );
}

// The page at /ticket#door
export function DoorSetup() {
  const [saved, setSaved] = useState(() => doorCode() !== '');
  const { state } = useLocation();
  const navigate = useNavigate();
  // "Scan next ticket" comes back here with the camera already wanted
  const [scanning, setScanning] = useState(() => Boolean(state?.scan));
  return (
    <Screen title="Door check-in" brand="Door check-in">
      <H1>{saved ? 'This phone is ready' : 'Set up this phone'}</H1>
      {saved ? (
        <>
          {scanning ? (
            <Scanner skip={state?.last} onStop={() => setScanning(false)}
              onToken={(token) => navigate({ pathname: '/ticket', hash: token })} />
          ) : (
            <>
              {doorEvent() && <Text sx={{ fontSize: 20 }}>Checking in: <strong>{doorEvent().name}</strong></Text>}
              <Button onClick={() => setScanning(true)}>Scan tickets</Button>
              <Text>The phone’s own camera app works too.</Text>
              <Button ghost onClick={() => { remove('localStorage', STORE); remove('localStorage', EVENT); setSaved(false); }}>Stop door check-in on this phone</Button>
            </>
          )}
        </>
      ) : (
        <>
          <Text>For door staff only. Enter the code for tonight’s event.</Text>
          <CodeForm onSaved={() => setSaved(true)} />
        </>
      )}
    </Screen>
  );
}

const STOPS = {
  used: ['Stop. Already used.', 'This ticket has been scanned before'],
  unpaid: ['Stop. Not paid.', 'This order has not been paid for'],
  void: ['Stop. Order cancelled.', 'This order was cancelled'],
  refunded: ['Stop. Refunded.', 'This order was refunded'],
  not_found: ['Stop. No such ticket.', 'This code is not one of ours'],
  mismatch: ['Stop. Name does not match.', 'The ticket and the ID are for different people'],
  other_sale: ['Stop. Wrong event.', 'This ticket is for another event'],
};

// What to show for a ticket as the script last described it
function verdict({ ticket, reason, usedAt, message }) {
  if (reason === 'in') return ['Checked in. Let them in.', 'This ticket cannot be used again'];
  const stop = reason || (ticket.status === 'waiting' && 'unpaid') || (ticket.status !== 'paid' && ticket.status)
    || (ticket.usedAt && 'used');
  if (!stop) return ['Valid. Check their ID.', 'The name must match their TCard or photo ID'];
  const [title, text] = STOPS[stop] || ['Stop.', 'This ticket cannot be used'];
  if (stop === 'other_sale') return [title, message || text, true];
  const time = usedAt || ticket?.usedAt;
  return [title, stop === 'used' && time ? `This ticket was scanned at ${atTime(time)}` : text, true];
}

export function DoorCheck({ token, answer, onShowTicket }) {
  const ticket = answer.ok ? answer.ticket : null;
  const [result, setResult] = useState(answer.ok ? {} : { reason: answer.reason });
  const [sending, setSending] = useState(false);
  const navigate = useNavigate();
  // sent again with every retry, so the script knows it is the same check-in
  const [scan] = useState(() => uuid());
  const [event, setEvent] = useState(doorEvent);
  const theirs = ticket?.saleSlug ? { slug: ticket.saleSlug, name: ticket.saleName } : null;
  const otherEvent = Boolean(event && theirs && event.slug !== theirs.slug);
  const switchEvent = () => {
    keepEvent(theirs);
    setEvent(theirs);
    setResult({});
  };

  const checkIn = async () => {
    setSending(true);
    const next = await callWithRetry('checkin', { token, door: doorCode(), scan, sale: event?.slug || '' });
    setSending(false);
    if (next.reason === 'door') remove('localStorage', STORE);
    setResult(next.ok ? { reason: 'in' } : next);
  };

  if (result.reason === 'door') {
    return (
      <Screen title="Door check-in" brand="Door check-in">
        <H1>Wrong door code</H1>
        <Text>Nobody was checked in. Enter the code again.</Text>
        <CodeForm onSaved={() => setResult({})} />
      </Screen>
    );
  }

  // no answer about the ticket: the person at the door needs to try again, not to be turned away
  const failed = result.reason === 'busy' || result.reason === 'error';
  let [title, text, stop] = failed ? ['Not checked in.', result.message, true] : verdict({ ticket, ...result });
  if (otherEvent) [title, text, stop] = verdict({ reason: 'other_sale', message: `This ticket is for ${theirs.name}.` });
  // the first ticket on this phone says which event it is for; staff agree to it before anyone is let in
  const confirming = !stop && !event && Boolean(theirs) && result.reason !== 'in';
  if (confirming) [title, text] = [theirs.name, 'Is this the event you are checking in?'];
  const open = !stop && !confirming && result.reason !== 'in';
  const color = stop ? RED : BLUE;

  return (
    <Screen title="Door check-in" brand="Door check-in" bare>
      <Column component="main" aria-live="assertive" sx={{ flex: 1, bgcolor: color, color: WHITE, p: '36px 20px', alignItems: 'center', textAlign: 'center' }}>
        {event && <Text sx={{ ...heading, fontSize: 30, lineHeight: 1.2 }}>{event.name}</Text>}
        <Icon kind={stop ? 'stop' : confirming ? 'info' : 'ok'} color={WHITE} size={110} />
        <H1 sx={{ ...heading, fontSize: 46, lineHeight: 1.05 }}>{title}</H1>
        <Text sx={{ fontSize: 20 }}>{text}</Text>
        {(ticket || failed) && (
          <Box sx={{ bgcolor: WHITE, color: INK, width: '100%', maxWidth: 440, textAlign: 'left', borderRadius: '10px' }}>
            <Panel>
              {ticket && (
                <>
                  <H2>{ticket.person}</H2>
                  {ticket.kind === 'merch'
                    ? ticket.items.map((item, index) => <Text key={index}>{itemLabel(item)}</Text>)
                    : <Row label="Ticket" value={itemLabel(ticket)} />}
                </>
              )}
              {stop && !failed && <Text>Do not let this person in yet. Check their ID, then call an event lead.</Text>}
              {confirming && <Button onClick={switchEvent}>Yes, check in this event</Button>}
              {(open || (failed && !otherEvent)) && (
                <Button disabled={sending} onClick={checkIn}>{sending ? 'Checking in...' : failed ? 'Try again' : 'Name matches: let them in'}</Button>
              )}
              {open && <Button ghost disabled={sending} onClick={() => setResult({ reason: 'mismatch' })}>Name does not match</Button>}
              {result.reason === 'mismatch' && !otherEvent && <Button ghost onClick={() => setResult({})}>Go back</Button>}
            </Panel>
          </Box>
        )}
        <Box sx={{ width: '100%', maxWidth: 440, bgcolor: WHITE, borderRadius: '10px' }}>
          <Button ghost disabled={sending} onClick={() => navigate({ pathname: '/ticket', hash: 'door' }, { state: { scan: true, last: token } })}>
            Scan next ticket
          </Button>
        </Box>
        {otherEvent && (
          <Box component="button" type="button" onClick={switchEvent}
            sx={{ border: 0, background: 'none', color: WHITE, textDecoration: 'underline', font: '400 16px Inter, sans-serif', cursor: 'pointer', p: 1 }}>
            Switch this phone to {theirs.name}
          </Box>
        )}
        <Box component="button" type="button" onClick={onShowTicket}
          sx={{ border: 0, background: 'none', color: WHITE, textDecoration: 'underline', font: '400 16px Inter, sans-serif', cursor: 'pointer', p: 1 }}>
          Show the ticket instead
        </Box>
      </Column>
    </Screen>
  );
}
