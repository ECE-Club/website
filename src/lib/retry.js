import { callOrders } from './orders';

const RETRIES = 6;
const pause = () => new Promise((done) => { setTimeout(done, 1000 + Math.random() * 3000); });

// Sends the same request again while the script is busy. Safe: the token in it stops a second order.
export default async function callWithRetry(action, data) {
  let answer = await callOrders(action, data);
  for (let retry = 0; retry < RETRIES && answer.reason === 'busy'; retry += 1) {
    await pause();
    answer = await callOrders(action, data);
  }
  return answer;
}
