import React, { useState } from 'react';
import { Box } from '@mui/material';
import Captcha from './Captcha';
import { filledLines, itemLabel, money, totals } from '../../lib/checkout';
import { RECAPTCHA_SITE_KEY } from '../../config';
import { BLUE, Button, Field, H1, H2, Notice, Panel, RadioCard, Text } from './ui';

// `onPlace(captcha)` sends the order. `problem` is why the last try failed.
function Confirm({ sale, form, update, sending, problem, onPlace, onBack }) {
  const [captcha, setCaptcha] = useState('');
  const [boxNumber, setBoxNumber] = useState(0);
  const [unticked, setUnticked] = useState(false);
  const lines = filledLines(sale, form);
  const { discount, total } = totals(sale, lines);
  const free = total === 0;
  const coded = form.discountCode.trim() !== '';
  const emails = [...new Set([form.email, ...lines.map((line) => line.email)])];

  const place = async () => {
    if (RECAPTCHA_SITE_KEY && !captcha) { setUnticked(true); return; }
    setUnticked(false);
    await onPlace(captcha);
    // Google accepts each answer once
    if (RECAPTCHA_SITE_KEY) { setCaptcha(''); setBoxNumber((number) => number + 1); }
  };

  return (
    <>
      <H1>Check your order</H1>
      <Panel>
        {lines.map((line) => (
          <Text key={line.id}>{sale.kind === 'ticket' ? `${line.person}, ${itemLabel(line.item)}` : itemLabel(line.item)}</Text>
        ))}
        <Text>Contact</Text>
        <Text sx={{ overflowWrap: 'anywhere' }}>{emails.map((email) => <Box key={email} component="span" sx={{ display: 'block' }}>{email}</Box>)}</Text>
        <Box component="button" type="button" onClick={onBack} disabled={sending} sx={{
          alignSelf: 'flex-start', border: 0, background: 'none', p: '10px 0', cursor: 'pointer',
          color: BLUE, font: '600 16px Inter, sans-serif', textDecoration: 'underline',
        }}>Change details</Box>
      </Panel>

      <Field id="discountCode" label="Discount code (if you have one)" value={form.discountCode} maxLength={40}
        onChange={(discountCode) => update({ discountCode })} />
      {coded && <Text>The code is taken off when you place the order.</Text>}

      {!free && (
        <>
          <H2>How do you want to pay?</H2>
          <RadioCard name="pay" title="E-transfer" aside={money(total)} checked onChange={() => {}}>
            {discount > 0 && `You save ${money(discount)}. `}Send it from your own banking app.
          </RadioCard>
          <Notice kind="warn" title={`Your ${sale.kind === 'ticket' ? 'tickets are' : 'order is'} not final until you pay`}>
            Unpaid orders are cancelled and what they hold goes to someone else. Send your e-transfer right after you order.
          </Notice>
          <Box component="label" sx={{ display: 'flex', gap: '12px', fontSize: 17, lineHeight: 1.45, fontWeight: 600, cursor: 'pointer' }}>
            <Box component="input" type="checkbox" checked={form.agreed} onChange={(event) => update({ agreed: event.target.checked })}
              sx={{ width: 24, height: 24, m: 0, accentColor: BLUE, flex: 'none' }} />
            I can send {coded ? 'the amount shown after I order' : `exactly ${money(total)}`}, in one e-transfer, right after I order.
          </Box>
        </>
      )}

      {RECAPTCHA_SITE_KEY && <Captcha key={boxNumber} onAnswer={setCaptcha} />}
      {unticked && <Notice kind="stop" title="Tick the reCAPTCHA box first." />}
      {problem && <Notice kind="stop" title={problem} />}
      {sending && (
        <Box role="status"><Notice kind="info" title="Placing your order, please keep this page open" /></Box>
      )}
      <Button disabled={sending || (!free && !form.agreed)} onClick={place}>
        {free ? 'Place order' : 'Place order and see how to pay'}
      </Button>
      <Button ghost disabled={sending} onClick={onBack}>Back</Button>
    </>
  );
}

export default Confirm;
