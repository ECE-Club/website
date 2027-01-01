import React, { useState } from 'react';
import { Box } from '@mui/material';
import { asksGuest, buyerTypeOf, detailErrors, emailRule, filledLines, itemLabel, readQuestion } from '../../lib/checkout';
import { Button, Column, Field, H1, H2, Notice, Panel, RadioCard, Text } from './ui';

const BUYERS = [
  ['student', 'U of T student'],
  ['staff', 'U of T staff or faculty', 'Professors, instructors and other U of T employees.'],
  ['guest', 'Guest', 'Not at U of T. A student, staff or faculty member invited you.'],
];

const EMAILS = {
  uoft: ['U of T email', 'It ends in utoronto.ca. We send the ticket here.'],
  optional: ['Email (optional)', 'We send the ticket here. If you leave it empty, we send it to the buyer.'],
  any: ['Ticket holder’s email'],
};

const sentence = (words) => {
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0];
  return `${list[0].toUpperCase()}${list.slice(1)}`;
};

function Details({ sale, form, update, onBack, onNext }) {
  const [tried, setTried] = useState(false);
  const errors = tried ? detailErrors(sale, form) : {};
  const wrong = Object.values(errors);
  const lines = filledLines(sale, form);
  const tickets = sale.kind === 'ticket';
  const buyerType = buyerTypeOf(sale, form);
  const questions = sale.questions.map((text, q) => ({ ...readQuestion(text), q }));
  const locker = sale.kind === 'locker';
  const uoft = locker || buyerType === 'staff';
  const mixed = new Set(lines.map(({ item }) => item)).size > 1;
  const thing = !tickets ? 'order' : lines.length > 1 ? 'tickets' : 'ticket';

  const field = (name) => ({ id: name, value: form[name], error: errors[name]?.message, onChange: (value) => update({ [name]: value }) });
  const person = (line, change) => update({ people: { ...form.people, [line.id]: { ...form.people[line.id], ...change } } });

  const next = () => {
    setTried(true);
    if (Object.keys(detailErrors(sale, form)).length === 0) onNext();
    else window.scrollTo(0, 0);
  };

  return (
    <Box component="form" noValidate onSubmit={(event) => { event.preventDefault(); next(); }} sx={{ display: 'contents' }}>
      {wrong.length > 0 && (
        <Notice kind="stop" title={`Fix ${wrong.length} ${wrong.length === 1 ? 'thing' : 'things'} to continue`}>
          {sentence([...new Set(wrong.map(({ name }) => name))])}, marked in red below.
        </Notice>
      )}
      <H1>Your details</H1>
      {buyerType && <Column component="fieldset" sx={{ border: 0, m: 0, p: 0, gap: '10px' }}>
        <Box component="legend" sx={{ fontWeight: 700, fontSize: 18, p: 0, mb: '10px' }}>Who is buying?</Box>
        {BUYERS.filter(([type]) => type !== 'guest' || sale.guests).map(([type, title, about]) => (
          <RadioCard key={type} name="buyerType" title={title} checked={form.buyerType === type}
            onChange={() => update({ buyerType: type })}>{about}</RadioCard>
        ))}
      </Column>}

      {buyerType === 'guest' && (
        <>
          <Notice kind="warn" title="You need a U of T host">
            Your host is the student, staff or faculty member who invited you. Ask your host for these details before
            you order. We use them to match your order with theirs.
          </Notice>
          <Panel>
            <H2>Your host</H2>
            <Field {...field('hostName')} label="Host’s full name" hint="First and last name. A middle name is optional." maxLength={80} />
            <Field {...field('hostEmail')} label="Host’s U of T email" hint="It ends in utoronto.ca" type="email" maxLength={120} />
          </Panel>
        </>
      )}

      <H2>Buyer</H2>
      <Field {...field('name')} label="Full name" maxLength={80} autoComplete="name"
        hint="First and last name. A middle name is optional. Use the letters A to Z, without accents. If you pay by e-transfer, you will put this name in the message." />
      <Field {...field('email')} type="email" maxLength={120} autoComplete="email"
        label={uoft ? 'U of T email' : 'Email'}
        hint={uoft ? 'It ends in utoronto.ca' : undefined} />
      <Field {...field('phone')} label="Phone" type="tel" maxLength={30} autoComplete="tel" />
      <Notice kind="warn" title="Check your email address">
        {locker ? 'We send your locker number here.' : `We use it if there is a problem with your ${thing}.`} Check the spelling.
      </Notice>
      {tickets && (
        <Notice kind="warn" title="Names must match ID">
          At the door, each person shows a TCard or photo ID. If the name on the ticket is different, they may not get in.
        </Notice>
      )}

      {(tickets || sale.questions.length > 0) && lines.map((line, index) => {
        const [emailLabel, emailHint] = EMAILS[emailRule(sale, line.answers)];
        const answerField = ({ text, label, choices, isAge, form: set, q }) => (
          <Field key={text} id={`${line.id}-answer${q}`} label={label} maxLength={isAge ? 2 : 300}
            options={choices.length ? choices : undefined} inputMode={isAge ? 'numeric' : undefined}
            hint={set ? set[3] : choices.length || isAge ? undefined : 'Write None if you have none.'}
            value={line.answers[text] || ''} error={errors[`${line.id}-answer${q}`]?.message}
            onChange={(value) => person(line, { answers: { ...line.answers, [text]: value } })} />
        );
        return (
          <Panel key={line.id}>
            <H2>{tickets ? `Ticket ${index + 1}` : locker ? 'Your locker' : `Item ${index + 1}`}</H2>
            {(mixed || !tickets) && <Text>{itemLabel(line.item)}</Text>}
            {tickets && (
              <>
                <Field id={`${line.id}-person`} label="Ticket holder’s full name" maxLength={80} value={line.person}
                  error={errors[`${line.id}-person`]?.message} onChange={(value) => person(line, { person: value })}
                  hint={index === 0
                    ? 'We filled in the buyer’s name. Change it if this ticket is for someone else.'
                    : 'First and last name, as on their TCard or photo ID.'} />
                {questions.filter(asksGuest).map(answerField)}
                <Field id={`${line.id}-email`} label={emailLabel} hint={emailHint} type="email" maxLength={120} value={line.email}
                  error={errors[`${line.id}-email`]?.message} onChange={(value) => person(line, { email: value })} />
              </>
            )}
            {questions.filter((question) => !tickets || !asksGuest(question)).map(answerField)}
          </Panel>
        );
      })}

      {wrong.length > 0 && <Text>Nothing you typed was lost.</Text>}
      <Button type="submit">Continue to payment</Button>
      <Button ghost onClick={onBack}>Back</Button>
    </Box>
  );
}

export default Details;
