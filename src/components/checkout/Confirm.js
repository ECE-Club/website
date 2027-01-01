import React, { useState } from 'react';
import { Box } from '@mui/material';
import Captcha from './Captcha';
import Placing from './Placing';
import { filledLines, itemLabel, money, totals } from '../../lib/checkout';
import { CAPTCHA_SITE_KEY, PAY_EMAIL } from '../../config';
import { BLUE, Button, Field, H1, H2, Notice, Panel, RadioCard, Text } from './ui';

// `onPlace(captcha)` sends the order. `problem` is why the last try failed.
// `onOpenFirst` is given when an earlier try was saved after all, without the latest changes.
function Confirm({ sale, form, update, sending, problem, onPlace, onBack, onOpenFirst }) {
  const [captcha, setCaptcha] = useState('');
  const [boxNumber, setBoxNumber] = useState(0);
  const [unticked, setUnticked] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const lines = filledLines(sale, form);
  const { discount, total } = totals(sale, lines);
  const free = total === 0;
  const coded = form.discountCode.trim() !== '';
  const emails = [...new Set([form.email, ...lines.map((line) => line.email)])];

  const place = async () => {
    if (CAPTCHA_SITE_KEY && !captcha) { setUnticked(true); return; }
    setUnticked(false);
    await onPlace(captcha);
    // Each answer works once
    if (CAPTCHA_SITE_KEY) { setCaptcha(''); setBoxNumber((number) => number + 1); }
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
            {sale.card && discount > 0 && `You save ${money(discount)}. `}Send it from your own banking app.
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

      {CAPTCHA_SITE_KEY && <Captcha key={boxNumber} onAnswer={setCaptcha} onFail={setBlocked} />}
      {unticked && !blocked && <Notice kind="stop" title="Complete the security check first." />}
      {problem && <Notice kind="stop" title={problem} />}
      {sending && <Placing />}
      {onOpenFirst && (
        <>
          <Notice kind="stop" title="Your first order was saved">
            It does not have the changes you made since. Open it, or order again with the changes. Pay for only one of them.
          </Notice>
          <Button disabled={sending} onClick={onOpenFirst}>Open the first order</Button>
        </>
      )}
      {blocked ? (
        <>
          <Notice kind="stop" title="The security check did not load, so you cannot order yet">
            Reload the page. If that does not help, turn off your ad or script blocker for this site, or email {PAY_EMAIL}.
            What you typed is kept.
          </Notice>
          <Button onClick={() => window.location.reload()}>Reload the page</Button>
        </>
      ) : (
        <Button ghost={Boolean(onOpenFirst)} disabled={sending || (!free && !form.agreed)} onClick={place}>
          {onOpenFirst ? 'Place the changed one as a new order' : free ? 'Place order' : 'Place order and see how to pay'}
        </Button>
      )}
      <Button ghost disabled={sending} onClick={onBack}>Back</Button>
    </>
  );
}

export default Confirm;
