import { callOrders } from './orders';

const RETRIES = 6;
// With a queue at the door, staff need to hear soon that it did not work.
const DOOR_MS = 45000;
const pause = () => new Promise((done) => { setTimeout(done, 1000 + Math.random() * 3000); });

// Sends the same request again while the script is busy. Safe: the token in it stops a second order.
export default async function callWithRetry(action, data) {
  const started = Date.now();
  const late = () => action === 'checkin' && Date.now() - started > DOOR_MS;
  let answer = await callOrders(action, data);
  for (let retry = 0; retry < RETRIES && answer.reason === 'busy' && !late(); retry += 1) {
    await pause();
    answer = await callOrders(action, data);
  }
  return answer;
}
