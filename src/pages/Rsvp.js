import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Box } from '@mui/material';
import Captcha from '../components/checkout/Captcha';
import useAnswer from '../components/checkout/useAnswer';
import { Button, ButtonLink, Column, Field, H1, H2, Notice, Panel, Row, Screen, Text, Waiting } from '../components/checkout/ui';
import { CAPTCHA_SITE_KEY, PAY_EMAIL } from '../config';
import { answerError, emailError, readQuestion, tooLong } from '../lib/checkout';
import callWithRetry from '../lib/retry';
import uuid from '../lib/uuid';

const TITLE = 'RSVP';
const when = (sale, short) => {
  const show = (value, options) => new Date(value).toLocaleString('en-US', { timeZone: 'America/Toronto', ...options });
  const day = short ? { weekday: 'short', month: 'short', day: 'numeric' } : { weekday: 'long', month: 'long', day: 'numeric' };
  const time = { hour: 'numeric', minute: '2-digit' };
  if (!sale.starts) return '';
  // No time was given when it starts at midnight
  if (show(sale.starts, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) === '00:00') return show(sale.starts, day);
  return `${show(sale.starts, { ...day, ...time })}${sale.ends && !short ? ` to ${show(sale.ends, time)}` : ''}`;
};
// Two events can share a name or a day, so the list shows both.
const optionOf = (sale) => [sale.name, when(sale, true)].filter(Boolean).join(', ');

const CLOSED = {
  sold_out: ['This event is full', 'A place opens again when someone cancels. Check this page again.'],
  early: ['RSVPs are not open yet', 'Check this page again soon.'],
  paused: ['RSVPs are paused', 'Check this page again soon.'],
  closed: ['RSVPs are closed', 'This event no longer takes names.'],
};

function Done({ name, sale, ticket, onAgain }) {
  return (
    <>
      <Notice kind="ok" title="You are on the list!">{`${name}, we will see you at ${sale.name}.`}</Notice>
      <Panel>
        <H2>{sale.name}</H2>
        {sale.starts && <Row label="When" value={when(sale)} />}
        {sale.venue && <Row label="Where" value={sale.venue} />}
      </Panel>
      <Text>We are sending you an email with this QR code and a calendar entry. Show the code when you arrive.</Text>
      <ButtonLink to={`/ticket#${ticket}`}>Open my QR code</ButtonLink>
      <Button ghost onClick={onAgain}>RSVP for another event</Button>
      <Text>Can you no longer come? Email {PAY_EMAIL}, so that someone else can have your place.</Text>
    </>
  );
}

function Form({ events, slug, onSlug, onDone, reload }) {
  const [answers, setAnswers] = useState({});
  const [email, setEmail] = useState('');
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const [captcha, setCaptcha] = useState('');
  const [boxNumber, setBoxNumber] = useState(0);
  const [blocked, setBlocked] = useState(false);
  // Sending the same RSVP again gives the same answer, so a lost reply does no harm.
  const token = useRef({ slug: '', value: '' });
  const sale = events.find((one) => one.slug === slug);
  const open = sale?.state === 'open';
  const questions = (open ? sale.questions : []).map(readQuestion);
  const answer = (text) => (answers[text] || '').trim();
  const errors = {
    ...(sale ? {} : { event: 'Choose an event' }),
    ...Object.fromEntries(questions.map((question) => [question.text, answerError(question, answer(question.text), { name: '' })])),
    ...(open && { email: emailError(email, true) }),
  };
  const wrong = Object.values(errors).filter(Boolean).length;
  const error = (key) => (tried && errors[key]) || undefined;

  const send = async () => {
    setTried(true);
    setProblem('');
    if (wrong) { window.scrollTo(0, 0); return; }
    if (CAPTCHA_SITE_KEY && !captcha) { setProblem('Complete the security check first.'); return; }
    if (token.current.slug !== slug) token.current = { slug, value: uuid() };
    const name = `${answer('First name')} ${answer('Last name')}`;
    const request = {
      token: token.current.value, slug, buyerType: '', name, email: email.trim(), phone: '', hostName: '', hostEmail: '', discountCode: '', captcha,
      lines: [{ item: sale.items[0].name, option: '', person: name, email: email.trim(), answers: Object.fromEntries(questions.map(({ text }) => [text, answer(text)])) }],
    };
    if (tooLong(request)) { setProblem('Your answers are too long to send. Make them shorter and try again.'); return; }
    setSending(true);
    const result = await callWithRetry('order', request);
    setSending(false);
    // Each security check works once
    if (CAPTCHA_SITE_KEY) { setCaptcha(''); setBoxNumber((number) => number + 1); }
    if (result.ok) { onDone({ name: answer('First name'), sale, ticket: result.order.lines[0].token }); return; }
    setProblem(result.message || 'Something went wrong. Please try again.');
    if (['sold_out', 'not_open'].includes(result.reason)) reload();
  };

  const field = ({ text, label, choices, isAge, form }, index) => (
    <Field key={text} id={`answer${index}`} label={label} maxLength={isAge ? 2 : 80} options={choices.length ? choices : undefined}
      hint={form ? form[3] : choices.length || isAge ? undefined : 'Write None if you have none.'} error={error(text)}
      value={answers[text] || ''} onChange={(value) => setAnswers({ ...answers, [text]: value })} />
  );

  return (
    <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); if (!sending) send(); }} sx={{ display: 'contents' }}>
      <H1>RSVP for an event</H1>
      {tried && wrong > 0 && <Notice kind="stop" title={`Fix ${wrong} ${wrong === 1 ? 'thing' : 'things'} to continue`}>They are marked in red below.</Notice>}
      <Column sx={{ gap: '6px' }}>
        <label htmlFor="event" style={{ fontWeight: 600 }}>Which event are you coming to?</label>
        <Box component="select" id="event" value={sale ? slug : ''} onChange={(event) => { setProblem(''); onSlug(event.target.value); }}
          aria-invalid={error('event') ? true : undefined} sx={{ font: '400 17px Inter, sans-serif', height: 50, width: '100%', px: '14px', borderRadius: '8px', bgcolor: 'white', color: 'inherit', border: error('event') ? '3px solid #b42318' : '1.5px solid #6b7c9e' }}>
          <option value="">Choose an event</option>
          {events.map((one) => <option key={one.slug} value={one.slug}>{optionOf(one)}{one.state === 'sold_out' ? ' (full)' : ''}</option>)}
        </Box>
      </Column>
      {sale && (
        <Panel>
          <H2>{sale.name}</H2>
          {sale.starts && <Row label="When" value={when(sale)} />}
          {sale.venue && <Row label="Where" value={sale.venue} />}
          {open && sale.left !== null && <Row label="Places left" value={sale.left} />}
          {sale.details && <Text sx={{ whiteSpace: 'pre-line' }}>{sale.details}</Text>}
        </Panel>
      )}
      {sale && !open && <Notice kind="warn" title={CLOSED[sale.state][0]}>{CLOSED[sale.state][1]}</Notice>}
      {open && (
        <>
          {questions.slice(0, 2).map(field)}
          <Field id="email" label="U of T email" hint="It ends in utoronto.ca. We send your QR code here." type="email" maxLength={120} autoComplete="email"
            value={email} error={error('email')} onChange={setEmail} />
          {questions.slice(2).map((question, index) => field(question, index + 2))}
          {CAPTCHA_SITE_KEY && <Captcha key={boxNumber} onAnswer={setCaptcha} onFail={setBlocked} />}
          {blocked && <Notice kind="stop" title="The security check did not load">Turn off your ad or script blocker for this site and reload the page, or email {PAY_EMAIL}.</Notice>}
          {problem && <Notice kind="stop" title={problem} />}
          <Button type="submit" disabled={sending || blocked}>{sending ? 'Sending...' : 'RSVP'}</Button>
        </>
      )}
      <ButtonLink ghost to="/events">See all events</ButtonLink>
    </Box>
  );
}

// One form for every event. A club member opens each event in the order Sheet, and /rsvp/<slug> starts with that one chosen.
export default function Rsvp() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { answer, load } = useAnswer('list', 'of', 'sales');
  const [done, setDone] = useState(null);
  useEffect(() => { window.scrollTo(0, 0); }, [done]);

  if (!answer?.ok) return <Waiting title={TITLE} answer={answer} onRetry={load} />;
  const choose = (next) => navigate(next ? `/rsvp/${next}` : '/rsvp', { replace: true });
  // The list holds what can be answered now, and the event that was asked for even when it cannot.
  const events = answer.sales.filter((sale) => sale.kind === 'rsvp' && (['open', 'sold_out'].includes(sale.state) || sale.slug === slug))
    .sort((a, b) => (a.starts || '9').localeCompare(b.starts || '9'));
  return (
    <Screen title={TITLE} aside={TITLE}>
      {done && <Done {...done} onAgain={() => { setDone(null); choose(''); load(); }} />}
      {!done && events.length === 0 && (
        <>
          <H1>No RSVPs are open right now</H1>
          <Text>See what is coming up, and check again soon.</Text>
          <ButtonLink to="/events">See all events</ButtonLink>
        </>
      )}
      {!done && events.length > 0 && <Form events={events} slug={slug} onSlug={choose} onDone={setDone} reload={load} />}
    </Screen>
  );
}
