import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Choose from '../components/checkout/Choose';
import Details from '../components/checkout/Details';
import Confirm from '../components/checkout/Confirm';
import useAnswer, { keepAnswer } from '../components/checkout/useAnswer';
import { Button, ButtonLink, H1, Notice, Screen, Steps, Text, Waiting } from '../components/checkout/ui';
import { chosenLines, orderRequest, tooLong } from '../lib/checkout';
import callWithRetry from '../lib/retry';

const TITLE = 'Tickets and merch';
const storageKey = (slug) => `checkout:${slug}`;

// The token is made when checkout opens. With the typed details it survives a refresh,
// so sending again gets the same order back.
const fresh = () => ({
  token: window.crypto.randomUUID(), placed: '', sent: '', step: 0, counts: {}, buyerType: 'student', name: '', email: '', phone: '',
  hostName: '', hostEmail: '', discountCode: '', agreed: false, people: {},
});

function useSavedForm(slug) {
  const [form, setForm] = useState(() => JSON.parse(sessionStorage.getItem(storageKey(slug))) || fresh());
  const latest = useRef(form);
  // Saved at once, not in an effect: placing an order leaves the page before an effect would run.
  const replace = useCallback((next) => {
    latest.current = next;
    sessionStorage.setItem(storageKey(slug), JSON.stringify(next));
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
  return sale.kind === 'merch' ? 'Sales are closed' : 'Ticket sales are closed';
}

function NotOnSale({ sale, onCheck }) {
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

function Checkout({ sale, form, update, reload }) {
  const navigate = useNavigate();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState('');
  const [first, setFirst] = useState(null);
  const busy = useRef(false);
  const alive = useRef(true);
  // nothing chosen, perhaps because it has since sold out: back to the start
  const step = chosenLines(sale, form.counts).length ? form.step : 0;

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);

  const open = (answer) => {
    update({ placed: answer.order.token, sent: '' });
    keepAnswer('view', answer.order.token, answer);
    navigate(`/order#${answer.order.token}`);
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
    const request = orderRequest(sale, first ? { ...form, token: window.crypto.randomUUID() } : form, captcha);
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
    if (!alive.current) return;
    setSending(false);
    if (answer.changed) {
      setFirst(answer);
      return;
    }
    if (answer.ok) {
      open(answer);
      return;
    }
    if (!unclear(answer)) update({ sent: '' });
    setProblem(answer.message || 'Something went wrong. Please try again.');
    if (['sold_out', 'limit', 'not_open'].includes(answer.reason)) reload();
  };

  return (
    <>
      <Steps current={step} kind={sale.kind} />
      {step === 0 && problem && <Notice kind="stop" title={problem} />}
      {step === 0 && (
        // the step is reset too, or picking again after a sell-out would jump straight back to paying
        <Choose sale={sale} counts={form.counts} onCount={(counts) => { setProblem(''); update({ counts, step: 0 }); }}
          onNext={() => { setProblem(''); update({ step: 1 }); }} />
      )}
      {step === 1 && <Details sale={sale} form={form} update={update} onBack={() => update({ step: 0 })} onNext={() => update({ step: 2 })} />}
      {step === 2 && (
        <Confirm sale={sale} form={form} update={update} sending={sending} problem={problem} onPlace={place}
          onBack={() => update({ step: 1 })} onOpenFirst={first && (() => open(first))} />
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
      {!offer && sale.state === 'open' && <Checkout sale={sale} form={form} update={update} reload={load} />}
    </Screen>
  );
}

function Buy() {
  const { slug } = useParams();
  return <Sale key={slug} slug={slug} />;
}

export default Buy;
