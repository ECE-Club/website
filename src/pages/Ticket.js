import React, { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import useAnswer from '../components/checkout/useAnswer';
import { DoorCheck, DoorSetup, doorCode } from '../components/checkout/Door';
import { Button, H2, INK, Notice, Panel, Pins, Row, Screen, Steps, Text, WHITE, Waiting, heading, logoWhite } from '../components/checkout/ui';
import { itemLabel } from '../lib/checkout';
import savePicture from '../lib/ticketPicture';

const TITLE = 'Your ticket';
const NOT_VALID = { waiting: 'Not paid yet', void: 'Cancelled', refunded: 'Refunded' };

function Card({ ticket, address }) {
  const merch = ticket.kind === 'merch';
  return (
    <div>
      <Box sx={{ bgcolor: INK, color: WHITE, p: '20px', borderRadius: '14px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '12px', alignItems: 'flex-start' }}>
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            <Box component="h1" sx={{ ...heading, fontSize: 34, lineHeight: 1.1 }}>{ticket.person}</Box>
            <Text sx={{ mt: '6px', fontSize: 18 }}>{merch ? 'Merch pickup' : itemLabel(ticket)}</Text>
          </Box>
          <Box component="img" src={logoWhite} alt="" sx={{ height: 64 }} />
        </Box>
        <Box sx={{ bgcolor: WHITE, p: '22px', borderRadius: '8px' }}>
          <QRCodeSVG value={address} size={256} level="M" style={{ width: '100%', height: 'auto', display: 'block' }} />
        </Box>
        <Text sx={{ fontSize: 18, fontWeight: 700, textAlign: 'center' }}>
          {merch ? 'Show this QR code to pick up' : 'Show this QR code at the door'}
        </Text>
      </Box>
      <Pins />
    </div>
  );
}

// "Hoodie, M" twice becomes one row with 2 beside it
function counted(items) {
  const counts = new Map();
  items.forEach((item) => counts.set(itemLabel(item), (counts.get(itemLabel(item)) || 0) + 1));
  return [...counts];
}

function Holder({ ticket, token }) {
  const address = `${window.location.origin}${process.env.PUBLIC_URL}/ticket#${token}`;
  const picture = useRef(null);
  const merch = ticket.kind === 'merch';
  const paid = ticket.status === 'paid';
  const status = NOT_VALID[ticket.status] || (ticket.usedAt ? (merch ? 'Collected' : 'Used') : ticket.kind === 'rsvp' ? 'On the list' : 'Paid');

  const save = () => savePicture({
    saleName: ticket.saleName,
    person: ticket.person,
    itemName: merch ? 'Merch pickup' : itemLabel(ticket),
    note: merch ? 'Show this to pick up. Do not share it.' : 'Bring ID that matches this name. Do not share.',
    logo: picture.current.querySelector('img'),
    qr: picture.current.querySelector('canvas'),
  });

  return (
    <>
      {merch && <Steps current={3} kind="merch" />}
      {paid ? (
        <>
          <Card ticket={ticket} address={address} />
          {/* what the saved picture is drawn from */}
          <Box ref={picture} sx={{ display: 'none' }}>
            <img src={logoWhite} alt="" />
            <QRCodeCanvas value={address} size={608} level="M" />
          </Box>
          <Button onClick={save}>{merch ? 'Save QR code to my phone' : 'Save ticket to my phone'}</Button>
        </>
      ) : (
        <>
          <Box component="h1" sx={{ ...heading, fontSize: 32 }}>{ticket.person}</Box>
          <Notice kind="stop" title="This ticket is not valid">
            {ticket.status === 'waiting' ? 'The order has not been paid for yet.' : 'The order was cancelled or refunded.'}
          </Notice>
        </>
      )}
      <Panel>
        <H2>{ticket.saleName}</H2>
        <Row label="Status" value={<strong>{status}</strong>} />
        {merch && counted(ticket.items).map(([label, count]) => <Row key={label} label={label} value={count} />)}
      </Panel>
      {paid && merch && (
        <Notice kind="warn" title="Check your items before you leave">This QR code works once and covers the whole order.</Notice>
      )}
      {paid && !merch && (
        <>
          <Notice kind="stop" title="Do not share or post this QR code">
            It works once. If someone else uses it first, you will not get in.
          </Notice>
          <Notice kind="warn" title="Bring your TCard or photo ID">
            The name must match this ticket. Save the ticket before you leave home in case the signal is bad.
          </Notice>
        </>
      )}
    </>
  );
}

function TicketView({ token }) {
  const { answer, load } = useAnswer('ticket', 'token', token);
  const [atDoor, setAtDoor] = useState(() => doorCode() !== '');

  // a door phone is told about a bad code too, but a failed load is only that
  if (!answer || (!answer.ok && (!atDoor || ['busy', 'error'].includes(answer.reason)))) {
    return <Waiting title={TITLE} answer={answer} onRetry={load} />;
  }
  if (atDoor) return <DoorCheck token={token} answer={answer} onShowTicket={() => setAtDoor(false)} />;
  return (
    <Screen title={TITLE} aside={answer.ticket.saleName}>
      <Holder ticket={answer.ticket} token={token} />
    </Screen>
  );
}

// The token is after the #. "/ticket#door" sets up a door phone.
function Ticket() {
  const token = useLocation().hash.slice(1);
  if (token === 'door') return <DoorSetup />;
  if (!token) return <Waiting title={TITLE} answer={{ message: 'This link is not complete. Open the whole link to your ticket.' }} />;
  return <TicketView key={token} token={token} />;
}

export default Ticket;
