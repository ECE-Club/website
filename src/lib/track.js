import { GA_ID } from '../config';

// Google Analytics, on the live site only. Without an ID in config.js, all of this does nothing.
const LIVE_HOST = 'ece.skule.ca';
// Their addresses hold a code after # that opens someone's order or ticket, so visits to them are not counted.
const PRIVATE = /^\/(order|ticket)(\/|$)/;

let started = false;

// Google's script reads the `arguments` object itself, so this cannot be an arrow function or take an array.
function gtag() {
  window.dataLayer.push(arguments);
}

function start() {
  started = true;
  window.dataLayer = window.dataLayer || [];
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.append(script);
}

// Google would otherwise read the address itself, with the private code in it.
export function trackPage({ pathname, search }) {
  if (!GA_ID || window.location.hostname !== LIVE_HOST) return;
  const isPrivate = PRIVATE.test(pathname);
  if (!started && isPrivate) return;
  const first = !started;
  if (first) start();
  gtag('set', { page_location: `https://${LIVE_HOST}${pathname}${isPrivate ? '' : search}` });
  // `config` counts the first page itself
  if (first) gtag('config', GA_ID, { allow_google_signals: false });
  else if (!isPrivate) gtag('event', 'page_view');
}

// Never pass a name, email, order code or anything typed.
export function track(event, details = {}) {
  if (started) gtag('event', event, details);
}
