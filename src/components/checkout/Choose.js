import React from 'react';
import { Box } from '@mui/material';
import { chosenLines, demand, itemKey, itemLabel, money, roomFor, totals } from '../../lib/checkout';
import { BLUE, Button, Column, H1, H2, LINE, MUTE, Notice, PALE, Panel, RED, RadioCard, Row, Text, WHITE, totalRow } from './ui';

export const price = (amount) => (Number.isInteger(amount) ? `$${amount}` : money(amount));
const soldOut = <Box component="span" sx={{ fontWeight: 700, color: RED }}>Sold out</Box>;

function Stepper({ label, count, max, onChange }) {
  const step = (by, sign, word, disabled) => (
    <Box component="button" type="button" aria-label={`${word} ${label}`} disabled={disabled} onClick={() => onChange(count + by)}
      sx={{
        width: 46, height: 46, borderRadius: '8px', border: `1.5px solid ${BLUE}`, bgcolor: WHITE, color: BLUE,
        font: '600 24px/1 Inter, sans-serif', cursor: 'pointer', '&:disabled': { opacity: 0.35, cursor: 'default' },
      }}>{sign}</Box>
  );
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', ml: 'auto' }}>
      {step(-1, '−', 'Fewer', count === 0)}
      <Box component="span" sx={{ fontSize: 20, fontWeight: 700, width: 24, textAlign: 'center' }}>{count}</Box>
      {step(1, '+', 'More', count >= max)}
    </Box>
  );
}

// With no card to pay by, the only price is the e-transfer one. A discount taken once an order can only be
// taken off a unit price when an order holds one.
const takenOffEach = (sale) => !sale.card && (sale.discountPer === 'item' || sale.maxPerOrder === 1);
const byEtransfer = (sale, item) => item.price - Math.min(item.price, sale.etransferDiscount || 0);
export const shownPrice = (sale, item) => (takenOffEach(sale) ? byEtransfer(sale, item) : item.price);

function PriceNotice({ sale }) {
  if (!sale.card || !(sale.etransferDiscount > 0)) return null;
  const each = sale.discountPer === 'item';
  const items = sale.items.filter((item) => item.left !== 0 && item.price > 0);
  // sizes of one product cost the same, so they share a line
  const lines = [...new Set(items.map((item) => `${item.name}: ${price(item.price)}, or ${price(byEtransfer(sale, item))} by e-transfer.`))];
  if (!lines.length) return null;
  return (
    <Notice kind="info" title={`Save ${price(sale.etransferDiscount)} ${each ? (sale.kind === 'ticket' ? 'a ticket' : 'an item') : 'an order'} by e-transfer`}>
      {lines.map((line) => <Box key={line} component="span" sx={{ display: 'block' }}>{line}</Box>)}
    </Notice>
  );
}

function TicketItem({ sale, counts, item, onCount }) {
  const label = itemLabel(item);
  return (
    <Panel>
      <Row label={<Box component="h3" sx={{ m: 0, fontSize: 18 }}>{label}</Box>} value={price(shownPrice(sale, item))}
        sx={{ fontSize: 20, fontWeight: 700 }} />
      {item.left === 0 ? soldOut : (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: '12px', color: MUTE, fontSize: 15 }}>
          Up to {sale.maxPerOrder} per order
          <Box component="span" sx={{ ml: 'auto', color: 'initial' }}>
            <Stepper label={label} count={counts[itemKey(item)] || 0} max={roomFor(sale, counts, item)}
              onChange={(count) => onCount({ ...counts, [itemKey(item)]: count })} />
          </Box>
        </Box>
      )}
    </Panel>
  );
}

// One product with its sizes. Picking a size replaces the size picked before.
function Product({ sale, counts, name, items, onCount }) {
  // the page title already says it when the sale is one product
  const picked = items.find((item) => counts[itemKey(item)] > 0);
  const others = Object.fromEntries(Object.entries(counts).filter(([key]) => !items.some((item) => itemKey(item) === key)));
  return (
    <Column sx={{ gap: '12px' }}>
      {name !== sale.name && <H2>{name}</H2>}
      <Row label="Price" value={price(shownPrice(sale, picked || items[0]))} />
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '10px' }}>
        {items.map((item) => {
          const chosen = item === picked;
          const out = item.left === 0;
          return (
            <Box component="button" type="button" key={item.option} disabled={out || (!chosen && roomFor(sale, others, item) === 0)}
              aria-pressed={chosen} onClick={() => onCount({ ...others, [itemKey(item)]: 1 })}
              sx={{
                minHeight: 52, borderRadius: '8px', font: '600 17px/1.2 Inter, sans-serif', cursor: 'pointer',
                border: chosen ? `3px solid ${BLUE}` : '1.5px solid #6b7c9e', color: 'inherit',
                bgcolor: chosen ? PALE : WHITE, '&:disabled': { bgcolor: '#eef0f4', color: MUTE, cursor: 'default' },
              }}>
              {item.option}
              {out && <Box component="span" sx={{ display: 'block', fontSize: 14 }}>Sold out</Box>}
            </Box>
          );
        })}
      </Box>
      {picked && sale.maxPerOrder > 1 && (
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          Quantity
          <Stepper label={name} count={counts[itemKey(picked)]} max={roomFor(sale, counts, picked)}
            onChange={(count) => onCount({ ...counts, [itemKey(picked)]: count })} />
        </Box>
      )}
    </Column>
  );
}

// One locker an order, for one or both semesters
function Semesters({ sale, counts, onCount }) {
  return (
    <Column component="fieldset" sx={{ border: 0, m: 0, p: 0, gap: '10px' }}>
      <Box component="legend" sx={{ fontWeight: 700, fontSize: 18, p: 0, mb: '10px' }}>When do you need it?</Box>
      {sale.items.map((item) => (
        <RadioCard key={item.option} name="semester" title={item.option} aside={price(shownPrice(sale, item))} disabled={item.left === 0}
          checked={counts[itemKey(item)] > 0} onChange={() => onCount({ [itemKey(item)]: 1 })}>
          {item.left === 0 ? soldOut : `${item.left} left`}
        </RadioCard>
      ))}
    </Column>
  );
}

function Summary({ sale, lines }) {
  const { price: full, discount, total } = totals(sale, lines);
  const chosen = new Map();
  lines.forEach(({ item }) => chosen.set(item, (chosen.get(item) || 0) + 1));
  return (
    <Panel>
      {[...chosen].map(([item, count]) => (
        <Row key={itemKey(item)} label={`${count} × ${itemLabel(item)}`} value={money(shownPrice(sale, item) * count)} />
      ))}
      {discount > 0 && !takenOffEach(sale) && <Row label={sale.card ? 'E-transfer discount' : 'Discount'} value={`−${money(discount)}`} />}
      <Row label={total > 0 ? 'By e-transfer' : 'Total'} value={money(total)}
        sx={{ ...totalRow, color: BLUE, borderTop: `1.5px solid ${LINE}`, pt: '10px' }} />
      {full === 0 && <Text>Nothing to pay.</Text>}
    </Panel>
  );
}

function Choose({ sale, counts, onCount, onNext }) {
  const lines = chosenLines(sale, counts);
  const merch = sale.kind === 'merch';
  const locker = sale.kind === 'locker';
  const pace = demand(sale, new Date());
  const sizes = merch && sale.items.every((item) => item.option);
  const names = [...new Set(sale.items.map((item) => item.name))];
  return (
    <>
      <Column sx={{ gap: '8px' }}>
        <H1>{sale.kind === 'ticket' ? 'Get your tickets' : sale.name}</H1>
        {sale.details && <Text sx={{ whiteSpace: 'pre-line' }}>{sale.details}</Text>}
      </Column>
      {sale.kind === 'ticket' && (
        <Notice kind="warn" title="Everyone needs their own ticket">
          Buying for friends or family? Add one ticket for each person. Each name must match their TCard or photo ID.
        </Notice>
      )}
      {locker && <Semesters sale={sale} counts={counts} onCount={onCount} />}
      {!locker && (sizes
        ? names.map((name) => (
          <Product key={name} sale={sale} counts={counts} onCount={onCount} name={name}
            items={sale.items.filter((item) => item.name === name)} />
        ))
        : sale.items.map((item) => <TicketItem key={itemKey(item)} sale={sale} counts={counts} item={item} onCount={onCount} />))}
      <PriceNotice sale={sale} />
      {lines.length > 0 && <Summary sale={sale} lines={lines} />}
      {locker && (
        <Notice kind="info" title="We choose the locker">You get its number as soon as your payment arrives. Bring your own lock.</Notice>
      )}
      {merch && (
        <>
          <Notice kind="warn" title="Check your size first." />
          <Notice kind="stop" title="Pickup only. We do not ship.">After you pay, we email you to set a pickup time, in the ECE Club room or the Common Room (BA1120).</Notice>
        </>
      )}
      {pace.length > 0 && <Notice kind="info" title={pace[0]}>{pace[1]}</Notice>}
      <Button disabled={lines.length === 0} onClick={onNext}>Continue to details</Button>
    </>
  );
}

export default Choose;
