import { useEffect, useState } from 'react';
import { callOrders } from '../lib/orders';
import { keepAnswer } from '../components/checkout/useAnswer';

const KEEP_MS = 60 * 1000;
const NONE = [];
let asked = null;

// The time a sale opens by itself, or NaN. An answer can be a minute old, so one that opened just before it still counts.
const opensAt = (sale, asked) => {
  const at = sale.state === 'early' ? Date.parse(sale.opens) : NaN;
  return at > asked - KEEP_MS ? at : NaN;
};
const openNow = (sales, asked) => sales.map((sale) => (opensAt(sale, asked) <= Date.now() ? { ...sale, state: 'open' } : sale));

// One request serves every part of the site that asks within a minute. A failure is forgotten, to be tried again.
function askSales() {
  if (!asked || Date.now() - asked.at > KEEP_MS) {
    const mine = { at: Date.now() };
    mine.answer = (async () => {
      const answer = await callOrders('list', {});
      if (answer?.ok) return openNow(answer.sales, mine.at);
      if (asked === mine) asked = null;
      return null;
    })();
    asked = mine;
  }
  return asked.answer;
}

// The events, parties and merch set up in the order Sheet. `status` is loading, ready or failed.
// Pages show their saved words until it answers, and if it never does.
export default function useSales() {
  const [answer, setAnswer] = useState({ sales: NONE, status: 'loading' });
  useEffect(() => {
    let current = true;
    let timer;
    const ask = () => askSales().then((sales) => {
      if (!current) return;
      setAnswer({ sales: sales || NONE, status: sales ? 'ready' : 'failed' });
      if (!sales) timer = setTimeout(ask, KEEP_MS + Math.random() * 10000);
    });
    ask();
    return () => { current = false; clearTimeout(timer); };
  }, []);
  // A sale's own page opens at once with this, while it asks for the newest numbers.
  useEffect(() => { answer.sales.forEach((sale) => keepAnswer('sale', sale.slug, { ok: true, sale })); }, [answer]);
  // Buttons turn on for people who are already waiting on the page. The order script still decides who can buy.
  useEffect(() => {
    const now = Date.now();
    const next = Math.min(...answer.sales.map((sale) => opensAt(sale, now)).filter((at) => at > now));
    if (next === Infinity) return undefined;
    // Looks at the clock each second: one long timer would stand still while the device sleeps.
    const timer = setInterval(() => {
      if (Date.now() >= next) setAnswer((old) => ({ ...old, sales: openNow(old.sales, now) }));
    }, 1000);
    return () => clearInterval(timer);
  }, [answer]);
  return answer;
}
