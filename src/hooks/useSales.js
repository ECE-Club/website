import { useEffect, useState } from 'react';
import { callOrders } from '../lib/orders';

const KEEP_MS = 60 * 1000;
const NONE = [];
let asked = null;

// One request serves every part of the site that asks within a minute. A failure is forgotten, to be tried again.
function askSales() {
  if (!asked || Date.now() - asked.at > KEEP_MS) {
    const mine = { at: Date.now() };
    mine.answer = (async () => {
      const answer = await callOrders('list', {});
      if (answer?.ok) return answer.sales;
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
  return answer;
}
