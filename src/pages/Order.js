import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Box } from '@mui/material';
import useAnswer from '../components/checkout/useAnswer';
import {
  BLUE, Button, ButtonLink, Column, H1, H2, LINE, MUTE, Notice, Panel, Row, Screen, Steps, Text, WHITE, Waiting, totalRow,
} from '../components/checkout/ui';
import { itemLabel, money } from '../lib/checkout';
import { PAY_EMAIL } from '../config';
import callWithRetry from '../lib/retry';
import { read, remove, write } from '../lib/storage';

const TITLE = 'Your order';
// The script matches payments once a minute.
const EVERY = 60000;
// What is still owed, after any part payments
const owed = (order) => order.total - (order.paid || 0);
const mono = { fontFamily: "'JetBrains Mono', monospace" };

function CopyRow({ number, title, name, shown, copied = shown, note, font }) {
  const [done, setDone] = useState(false);
  const copy = () => navigator.clipboard?.writeText(copied).then(() => setDone(true), () => {});
  return (
    <Box component="li" sx={{ display: 'flex', gap: '14px', borderTop: `1.5px solid ${LINE}`, py: 2 }}>
      <Box component="span" aria-hidden="true" sx={{
        flex: 'none', width: 36, height: 36, borderRadius: '50%', bgcolor: BLUE, color: WHITE, fontWeight: 700, fontSize: 18,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{number}</Box>
      <Column sx={{ flex: 1, gap: '8px' }}>
        <Box component="span" sx={{ fontSize: 17, fontWeight: 600 }}>{title}</Box>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box component="span" sx={{ ...font, fontSize: 24, fontWeight: 700, overflowWrap: 'anywhere' }}>{shown}</Box>
          <Box component="button" type="button" aria-label={`Copy ${name}`} onClick={copy} sx={{
            height: 44, px: '18px', borderRadius: '8px', border: `2px solid ${BLUE}`, bgcolor: WHITE, color: BLUE,
            font: '600 16px Inter, sans-serif', cursor: 'pointer',
          }}>{done ? 'Copied' : 'Copy'}</Box>
        </Box>
        <Box component="span" sx={{ lineHeight: 1.45, color: MUTE }}>{note}</Box>
      </Column>
    </Box>
  );
}

function YourOrder({ order }) {
  const price = order.lines.reduce((sum, line) => sum + line.price, 0);
  return (
    <Panel>
      <H2>Your order</H2>
      {order.lines.map((line, index) => (
        <Row key={index} value={money(line.price)}
          label={order.kind === 'ticket' ? `${line.person}, ${itemLabel(line)}` : itemLabel(line)} />
      ))}
      {price > order.total && <Row label="Discounts" value={`−${money(price - order.total)}`} />}
      <Row label="Total" value={money(order.total)} sx={{ ...totalRow, borderTop: `1.5px solid ${LINE}`, pt: '10px' }} />
    </Panel>
  );
}

// Stripe's own page takes the card; nothing about it is typed here.
export function PayByCard({ order, go = (url) => window.location.assign(url) }) {
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  // Back from Stripe can restore this page as it was left, with the button still "Opening..."
  useEffect(() => {
    const restored = (event) => { if (event.persisted) setSending(false); };
    window.addEventListener('pageshow', restored);
    return () => window.removeEventListener('pageshow', restored);
  }, []);
  const pay = async () => {
    setSending(true);
    const answer = await callWithRetry('card', { token: order.token });
    if (answer.ok && String(answer.url).startsWith('https://checkout.stripe.com/')) {
      go(answer.url);
      return;
    }
    setSending(false);
    setProblem(answer.message || 'Card payment did not open. Please try again.');
  };
  return (
    <Notice kind="info" title="Prefer to pay by card?">
      It is {money(order.cardTotal)} by card, or {money(order.total)} by e-transfer. Use one or the other, not both.
      <Button ghost disabled={sending} onClick={pay}>{sending ? 'Opening...' : `Pay ${money(order.cardTotal)} by card`}</Button>
      {problem && <Text>{problem}</Text>}
    </Notice>
  );
}

function HowToPay({ order, onSent }) {
  const message = `${order.code} ${order.name}`;
  return (
    <>
      <Steps current={2} kind={order.kind} />
      <Text sx={{ fontWeight: 700, color: BLUE }}>Your order {order.code} is placed. Now pay for it to keep it.</Text>
      <H1>Send {money(owed(order))} by e-transfer</H1>
      {order.paid > 0 && (
        <Notice kind="info" title={`We have received ${money(order.paid)}`}>Send the remaining {money(owed(order))}.</Notice>
      )}
      <Notice kind="stop" title="Not paid yet. Send your e-transfer now.">
        Unpaid orders are cancelled and what they hold goes to someone else.
      </Notice>
      <Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, gap: { xs: '20px', md: '32px' }, alignItems: { md: 'flex-start' } }}>
        <Column sx={{ flex: { md: 2 } }}>
          <Text>Open your banking app and send a new Interac e-Transfer:</Text>
          <Box component="ol" sx={{ listStyle: 'none', m: 0, p: 0, borderBottom: `1.5px solid ${LINE}` }}>
            <CopyRow number={1} title="Send the e-transfer to" name="address" shown={PAY_EMAIL}
              note="Check the address before you send. It deposits automatically, so there is no security question." />
            <CopyRow number={2} title="Send exactly this amount" name="amount" shown={money(owed(order))} copied={owed(order).toFixed(2)}
              note="One e-transfer for the whole order. Do not round it or split it." />
            <CopyRow number={3} title="Put this in the message box" name="message" shown={message} font={mono}
              note="Include the code and the name. Without them, we cannot tell the payment is yours." />
          </Box>
          <Notice kind="warn" title="Copy all three exactly">
            If the amount, code or name is wrong, your order is held until a club member checks it.
          </Notice>
          <Button onClick={onSent}>I have sent it</Button>
          {order.card && <PayByCard order={order} />}
        </Column>
        <Column sx={{ flex: { md: 1 } }}>
          <Box sx={{ display: { xs: 'none', md: 'block' } }}><YourOrder order={order} /></Box>
          <Notice kind="info" title="Save this page">
            Bookmark it so you can come back to your order. We also email you the link to this page.
          </Notice>
        </Column>
      </Box>
    </>
  );
}

function Looking({ order, stale, onBack }) {
  return (
    <>
      <Steps current={2} kind={order.kind} />
      <H1>Looking for your payment</H1>
      <Notice kind="stop" title="Already sent it? Do not send it again">
        One payment is enough. This page changes when it arrives.
      </Notice>
      <Panel>
        <Row label="Order code" value={<strong>{order.code}</strong>} />
        <Row label="Amount" value={<strong>{money(owed(order))}</strong>} />
        <Row label="Last checked" value={<strong>{stale ? 'could not check, trying again' : 'just now'}</strong>} />
      </Panel>
      <Text>Some banks are slower than others. You can close this page and come back to it.</Text>
      <Notice kind="warn" title="Still waiting?">
        Check in your banking app that it was sent, with the right amount and message. Then email us your order code.
      </Notice>
      <Button ghost onClick={onBack}>I have not sent it yet: show payment details</Button>
    </>
  );
}

// The script got money it could not match to this order by itself.
function BeingChecked({ order }) {
  return (
    <>
      <Steps current={2} kind={order.kind} />
      <H1>We need to check your payment</H1>
      <Notice kind="stop" title="Do not send more money yet">
        A payment arrived that we could not match to this order without checking it.
      </Notice>
      <Panel>
        <H2>What happens now</H2>
        <Box component="ol" sx={{ m: 0, pl: '22px', lineHeight: 1.6 }}>
          <li>{order.kind === 'ticket' ? 'Your tickets are' : 'Your order is'} held for you.</li>
          <li>A club member will check the payment.</li>
          <li>We will then email you what to do next.</li>
        </Box>
      </Panel>
      <Panel>
        <Row label="Order code" value={<strong>{order.code}</strong>} />
        <Row label="You ordered" value={<strong>{money(order.total)}</strong>} />
      </Panel>
    </>
  );
}

function CheckingCard({ order }) {
  return (
    <>
      <Steps current={2} kind={order.kind} />
      <H1>Confirming your card payment</H1>
      <Notice kind="stop" title="Do not pay again">This page changes in a minute or two.</Notice>
      <Panel><Row label="Order code" value={<strong>{order.code}</strong>} /></Panel>
    </>
  );
}

function Paid({ order }) {
  const merch = order.kind === 'merch';
  const locker = order.kind === 'locker';
  const count = order.lines.length;
  return (
    <>
      <Steps current={3} kind={order.kind} />
      <Notice kind="ok" title={locker ? 'Payment received. The locker is yours.' : merch ? 'Payment received. Your order is confirmed.' : `Payment received. Your ${count === 1 ? 'ticket is' : 'tickets are'} ready.`}>
        {order.total > 0 ? `We received your ${money(order.total)}.` : 'There was nothing to pay.'}
      </Notice>
      {locker && order.lines.map((line) => (
        <Panel key={line.token}>
          <Box component="h1" sx={{ m: 0, fontSize: 44, lineHeight: 1.1 }}>{line.item}</Box>
          <Text>ECE Common Room (BA1120), {line.option}</Text>
          <Text>Bring your own lock, and keep the combination or key safe: we do not have a copy. Please empty the locker and take your lock off when your rental ends.</Text>
        </Panel>
      ))}
      {!locker && (merch ? (
        <>
          <H1>Your pickup code</H1>
          {order.collectedAt ? <Text>This order has been collected.</Text> : (
            <Notice kind="info" title="We will email you to set a pickup time">
              Pickup is in the ECE Club room or the Common Room (BA1120). Bring your ID and this code.
            </Notice>
          )}
          <ButtonLink to={`/ticket#${order.token}`}>Open pickup code</ButtonLink>
          <YourOrder order={order} />
        </>
      ) : (
        <>
          <H1>{count === 1 ? 'Your ticket' : `Your ${count} tickets`}</H1>
          <Notice kind="warn" title="Each person needs their own ticket at the door">
            We email each ticket to its holder. You can also open each one here, save its picture and give it to the person it is for. Everyone also
            needs a TCard or photo ID that matches the name on their ticket.
          </Notice>
          {order.lines.map((line) => (
            <Panel key={line.token}>
              <div>
                <Box component="h2" sx={{ m: 0, fontSize: 20 }}>{line.person}</Box>
                <Text sx={{ color: MUTE }}>{itemLabel(line)}</Text>
              </div>
              <ButtonLink to={`/ticket#${line.token}`}>Open ticket</ButtonLink>
            </Panel>
          ))}
        </>
      ))}
      <Notice kind="info" title="Is something wrong?">Email {PAY_EMAIL} with your order code, {order.code}.</Notice>
    </>
  );
}

function Cancelled({ order }) {
  const refunded = order.status === 'refunded';
  return (
    <>
      <Steps current={2} kind={order.kind} />
      <H1>{refunded ? 'This order was refunded' : 'This order was cancelled'}</H1>
      <Notice kind="stop" title="Do not send money for this order">
        {refunded ? 'The money was sent back to you.' : 'We did not receive your payment in time, so it went back on sale.'}
      </Notice>
      <ButtonLink to={`/buy/${order.saleSlug}`}>Start a new order</ButtonLink>
      {!refunded && (
        <Notice kind="warn" title="Already sent it?">
          Email {PAY_EMAIL} with your order code, <strong>{order.code}</strong>, and we will sort it out with you.
        </Notice>
      )}
    </>
  );
}

function OrderView({ token }) {
  const { answer, stale, load } = useAnswer('view', 'token', token);
  // Back from Stripe: the payment takes a minute to show, and must not be paid twice.
  const byCard = new URLSearchParams(useLocation().search).get('card') === 'done';
  // "I have sent it" survives a reload, so nobody is asked to pay twice. It is kept with what had arrived
  // by then, so a part payment brings back the amount still owed.
  const sentKey = `sent:${token}`;
  const [sentAt, setSentAt] = useState(() => read('localStorage', sentKey));
  const order = answer?.ok ? answer.order : null;
  const waiting = order?.status === 'waiting';
  const arrived = String(order?.paid || 0);
  const sent = byCard || sentAt === arrived;
  const checking = waiting && order.checking;
  const onSent = () => { write('localStorage', sentKey, arrived); setSentAt(arrived); };
  const onBack = () => { remove('localStorage', sentKey); setSentAt(null); };

  useEffect(() => {
    if (!waiting) return undefined;
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load({ once: true }); }, EVERY);
    return () => clearInterval(timer);
  }, [waiting, load]);

  useEffect(() => { window.scrollTo(0, 0); }, [sent, order?.status]);

  if (!order) return <Waiting title={TITLE} answer={answer} onRetry={load} />;
  return (
    <Screen title={TITLE} aside={order.saleName} wide={waiting && !sent && !checking}>
      {checking && <BeingChecked order={order} />}
      {waiting && !checking && !sent && <HowToPay order={order} onSent={onSent} />}
      {waiting && !checking && sent && !byCard && <Looking order={order} stale={stale} onBack={onBack} />}
      {waiting && !checking && sent && byCard && <CheckingCard order={order} />}
      {order.status === 'paid' && <Paid order={order} />}
      {(order.status === 'void' || order.status === 'refunded') && <Cancelled order={order} />}
    </Screen>
  );
}

// The order's token is after the #, so it stays out of server logs.
function Order() {
  const token = useLocation().hash.slice(1);
  if (!token) return <Waiting title={TITLE} answer={{ message: 'This link is not complete. Open the whole link to your order.' }} />;
  return <OrderView key={token} token={token} />;
}

export default Order;
