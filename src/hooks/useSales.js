import { useEffect, useState } from 'react';
import { callOrders } from '../lib/orders';

const KEEP_MS = 60 * 1000;
const LONGEST_WAIT_MS = 2 ** 31 - 1;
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
    askSales().then((sales) => {
      if (current) setAnswer({ sales: sales || NONE, status: sales ? 'ready' : 'failed' });
    });
    return () => { current = false; };
  }, []);
  // Buttons turn on for people who are already waiting on the page. The order script still decides who can buy.
  useEffect(() => {
    const now = Date.now();
    const wait = Math.min(...answer.sales.map((sale) => opensAt(sale, now)).filter((at) => at > now)) - now;
    if (wait > LONGEST_WAIT_MS) return undefined;
    const timer = setTimeout(() => setAnswer((old) => ({ ...old, sales: openNow(old.sales, now) })), wait);
    return () => clearTimeout(timer);
  }, [answer]);
  return answer;
}
