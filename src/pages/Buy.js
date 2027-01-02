import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import Choose from '../components/checkout/Choose';
import Details from '../components/checkout/Details';
import Confirm from '../components/checkout/Confirm';
import Placing from '../components/checkout/Placing';
import TimeLeft from '../components/checkout/TimeLeft';
import useAnswer, { keepAnswer } from '../components/checkout/useAnswer';
import { Button, ButtonLink, H1, Notice, Screen, Steps, Text, Waiting } from '../components/checkout/ui';
import { chosenLines, detailErrors, orderRequest, salePage, tooLong } from '../lib/checkout';
import callWithRetry from '../lib/retry';
import { readJson, write } from '../lib/storage';
import { track } from '../lib/track';
import uuid from '../lib/uuid';

const TITLE = 'Tickets and merch';
const MINUTES = 8;
const MORE_MINUTES = 2;
// The steps are in the address, so the browser's Back and Forward move between them and a refresh stays put.
const STEPS = ['', '#details', '#pay'];
const STEP_EVENTS = ['checkout_opened', 'checkout_details', 'checkout_payment'];
const storageKey = (slug) => `checkout:${slug}`;

// The token is made when checkout opens. With the typed details it survives a refresh,
// so sending again gets the same order back.
const fresh = () => ({
  token: uuid(), placed: '', sent: '', until: 0, counts: {}, buyerType: 'student', name: '', email: '', phone: '',
  hostName: '', hostEmail: '', discountCode: '', agreed: false, people: {},
});

function useSavedForm(slug) {
  const [form, setForm] = useState(() => ({ ...fresh(), ...readJson('sessionStorage', storageKey(slug)) }));
  const latest = useRef(form);
  // Saved at once, not in an effect: placing an order leaves the page before an effect would run.
  const replace = useCallback((next) => {
    latest.current = next;
    write('sessionStorage', storageKey(slug), JSON.stringify(next));
    setForm(next);
  }, [slug]);
  useEffect(() => replace(latest.current), [replace]);
  const update = (change) => replace({ ...latest.current, ...change });
  const startOver = useCallback(() => replace(fresh()), [replace]);
  return [form, update, startOver];
}

// What was sent, to tell later whether the order the script holds is still the one on screen
const sentAs = (request) => JSON.stringify({ ...request, captcha: '' });
// The order may or may not have been saved
const unclear = (answer) => !answer.ok && ['busy', 'error'].includes(answer.reason);

function closedHeading(sale) {
  if (sale.state === 'sold_out') return `${sale.name} is sold out`;
  if (sale.state === 'early') return `${sale.name} is not on sale yet`;
  if (sale.state === 'paused') return 'Sales are paused';
  return sale.kind === 'ticket' ? 'Ticket sales are closed' : 'Sales are closed';
}

const LATE_MS = 10 * 60000;

function NotOnSale({ sale, onCheck }) {
  // Asks by itself when sales open, a few seconds apart for different people. This device's clock may be fast,
  // so it goes on asking for a while. A sale that is only announced can have an Opens long past.
  useEffect(() => {
    const opens = Date.parse(sale.opens);
    if (sale.state !== 'early' || !(Date.now() - opens < LATE_MS)) return undefined;
    const at = Math.max(opens, Date.now() + 15000 * (Date.now() >= opens)) + Math.random() * 5000;
    const timer = setInterval(() => {
      if (Date.now() < at) return;
      clearInterval(timer);
      onCheck();
    }, 1000);
    return () => clearInterval(timer);
  }, [sale, onCheck]);
  return (
    <>
      <H1>{closedHeading(sale)}</H1>
      {sale.details && <Text sx={{ whiteSpace: 'pre-line' }}>{sale.details}</Text>}
      {sale.state === 'early' && sale.opens && (
        <Text>Sales open {new Date(sale.opens).toLocaleDateString('en-CA', { dateStyle: 'long', timeZone: 'America/Toronto' })}.</Text>
      )}
      <Notice kind="stop" title="Do not send an e-transfer">You cannot order right now, so we would have to send it back.</Notice>
      {sale.state === 'sold_out' && (
        <>
          <Notice kind="info" title="Some may come back">
            Unpaid orders are cancelled and what they hold goes back on sale. Check this page again.
          </Notice>
          {sale.kind === 'ticket' && (
            <Notice kind="warn" title="Buying from someone else?">
              A ticket works once. If it has already been used, you will not get in. Buy only from the club.
            </Notice>
          )}
        </>
      )}
      <Button ghost onClick={onCheck}>Check again</Button>
    </>
  );
}

function Checkout({ sale, form, update, startOver, reload }) {
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const [first, setFirst] = useState(null);
  const busy = useRef(false);
  const alive = useRef(true);
  const asked = Math.max(0, STEPS.indexOf(hash));
  // nothing chosen, perhaps because it has since sold out: back to the start. No paying before the details are right.
  const furthest = !chosenLines(sale, form.counts).length ? 0 : Object.keys(detailErrors(sale, form)).length ? 1 : 2;
  const step = Math.min(asked, furthest);

  // Before the screen is painted, so a quick tap cannot land on the old step
  useLayoutEffect(() => { if (step !== asked || (hash && !asked)) navigate({ hash: STEPS[step] }, { replace: true }); }, [step, asked, hash, navigate]);
  const forward = () => {
    setProblem('');
    // The clock starts once, and a refresh or going back does not add time.
    if (!form.until) update({ until: Date.now() + MINUTES * 60000 });
    navigate({ hash: STEPS[step + 1] }, { state: { stepped: true } });
  };
  // The page's own Back does the same as the browser's, unless the step was not reached from the one before.
  const back = () => (state?.stepped ? navigate(-1) : navigate({ hash: STEPS[step - 1] }, { replace: true }));

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => {
    window.scrollTo(0, 0);
    track(STEP_EVENTS[step]);
  }, [step]);

  const open = (answer) => {
    track('order_placed');
    // The typed details are not kept: this may be a shared computer.
    update({ ...fresh(), placed: answer.order.token });
    keepAnswer('view', answer.order.token, answer);
    // Back from the order does not return to the payment step
    navigate(`/order#${answer.order.token}`, { replace: true });
  };

  // An order that was being sent when the page was refreshed or closed may have been saved.
  const findSent = async () => {
    busy.current = true;
    setSending(true);
    const found = await callWithRetry('view', { token: form.token });
    busy.current = false;
    if (!alive.current) return { ok: true };
    setSending(false);
    if (found.ok) open(found);
    return found;
  };
  const opened = useRef(false);
  useEffect(() => {
    if (form.sent && !opened.current) findSent();
    opened.current = true;
    // Only when the page opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const timeUp = async () => {
    if (form.sent) {
      const found = await findSent();
      if (found.ok) return;
      // Nobody is told that nothing was ordered unless the script said so.
      if (found.reason !== 'not_found') {
        setProblem('We could not check if your order was saved. Look for our email, or try again, before you order anything else.');
        update({ until: Date.now() + MORE_MINUTES * 60000 });
        return;
      }
    }
    track('checkout_time_up');
    startOver();
    navigate(salePage(sale), { replace: true, state: { timeUp: MINUTES } });
  };

  // After a lost reply the order is looked up before anything is sent again
  const send = async (request, earlier) => {
    const look = () => callWithRetry('view', { token: request.token });
    if (earlier) {
      const found = await look();
      if (found.ok) return earlier === sentAs(request) ? found : { ...found, changed: true };
      if (found.reason !== 'not_found') return found;
    }
    update({ sent: sentAs(request) });
    const answer = await callWithRetry('order', request);
    if (!unclear(answer)) return answer;
    const found = await look();
    return found.ok ? found : answer;
  };

  const place = async (captcha) => {
    if (busy.current) return; // a second tap before the button greys out
    // `first` is an order already saved: what is on screen now goes as a second one
    const request = orderRequest(sale, first ? { ...form, token: uuid() } : form, captcha);
    if (tooLong(request)) {
      setProblem('Your answers are too long to send. Make them shorter and try again.');
      return;
    }
    busy.current = true;
    setSending(true);
    setProblem('');
    if (first) {
      update({ token: request.token, sent: '' });
      setFirst(null);
    }
    const answer = await send(request, first ? '' : form.sent);
    busy.current = false;
    if (!alive.current) {
      if (answer.ok && !answer.changed) {
        track('order_placed');
        update({ ...fresh(), placed: answer.order.token });
      }
      return;
    }
    setSending(false);
    if (answer.changed) {
      setFirst(answer);
      return;
    }
    if (answer.ok) {
      open(answer);
      return;
    }
    track('order_failed', { reason: answer.reason });
    if (!unclear(answer)) update({ sent: '' });
    setProblem(answer.message || 'Something went wrong. Please try again.');
    if (['sold_out', 'limit', 'not_open'].includes(answer.reason)) reload();
  };

  return (
    <>
      <Steps current={step} kind={sale.kind} />
      {form.until > 0 && !sending && <TimeLeft until={form.until} onEnd={timeUp} />}
      {sending && <Placing />}
      {step < 2 && problem && <Notice kind="stop" title={problem} />}
      {step === 0 && (
        <Choose sale={sale} counts={form.counts} onCount={(counts) => { setProblem(''); update({ counts }); }} onNext={forward} />
      )}
      {step === 1 && <Details sale={sale} form={form} update={update} onBack={back} onNext={forward} />}
      {step === 2 && (
        <Confirm sale={sale} form={form} update={update} sending={sending} problem={problem} onPlace={place}
          onBack={back} onOpenFirst={first && (() => open(first))} />
      )}
    </>
  );
}

// An order made earlier in this tab: offer it while it is unpaid, otherwise start over.
// Returns true while it should be offered.
function useEarlierOrder(placed, startOver) {
  const [earlier] = useState(placed);
  const { answer } = useAnswer('view', 'token', earlier);
  const over = answer?.ok && answer.order.status !== 'waiting';
  const settled = earlier !== '' && earlier === placed;
  useEffect(() => { if (over && settled) startOver(); }, [over, settled, startOver]);
  return settled && !over;
}

function Sale({ slug }) {
  const { answer, load } = useAnswer('sale', 'slug', slug);
  const [form, update, startOver] = useSavedForm(slug);
  const offer = useEarlierOrder(form.placed, startOver);

  if (!answer?.ok) return <Waiting title={TITLE} answer={answer} onRetry={load} />;
  const { sale } = answer;
  // An RSVP has its own form
  if (sale.kind === 'rsvp') return <Navigate to={`/rsvp/${sale.slug}`} replace />;
  return (
    <Screen title={sale.name} aside={sale.name}>
      {offer && (
        <>
          <H1>You already have an order</H1>
          <Notice kind="warn" title="It is not paid yet">Open it to see how to pay. Do not order the same thing twice.</Notice>
          <ButtonLink to={`/order#${form.placed}`}>Open my order</ButtonLink>
          <Button ghost onClick={startOver}>Start another order</Button>
        </>
      )}
      {!offer && sale.state !== 'open' && <NotOnSale sale={sale} onCheck={load} />}
      {!offer && sale.state === 'open' && <Checkout sale={sale} form={form} update={update} startOver={startOver} reload={load} />}
    </Screen>
  );
}

function Buy() {
  const { slug } = useParams();
  return <Sale key={slug} slug={slug} />;
}

export default Buy;
