import React, { useEffect, useRef } from 'react';
import { CAPTCHA_SITE_KEY } from '../../config';

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=drawCaptcha&render=explicit';

const GIVE_UP_AFTER = 15000;

// Cloudflare Turnstile's "are you human" box. Change `key` to get a new one after an answer is used.
// `onFail(true)` says it cannot be shown, such as when a blocker stops it.
function Captcha({ onAnswer, onFail }) {
  const box = useRef(null);

  useEffect(() => {
    const holder = box.current;
    let id;
    let script;
    const failed = () => {
      onAnswer('');
      onFail(true);
    };
    const notLoaded = () => {
      script?.remove(); // so that the next try asks for it again
      failed();
    };
    // some blockers answer with an empty file, which raises no error
    const timer = setTimeout(() => { if (id === undefined) failed(); }, GIVE_UP_AFTER);
    const draw = () => {
      onFail(false);
      id = window.turnstile.render(holder, {
        sitekey: CAPTCHA_SITE_KEY, 'expired-callback': () => onAnswer(''), 'error-callback': failed,
        callback: (answer) => { onFail(false); onAnswer(answer); },
      });
    };
    if (window.turnstile?.render) {
      draw();
    } else {
      window.drawCaptcha = draw;
      script = document.querySelector(`script[src="${SCRIPT}"]`);
      if (!script) {
        script = document.createElement('script');
        script.src = SCRIPT;
        document.head.append(script);
      }
      script.addEventListener('error', notLoaded);
    }
    return () => {
      clearTimeout(timer);
      script?.removeEventListener('error', notLoaded);
      delete window.drawCaptcha;
      if (id !== undefined) window.turnstile?.remove?.(id);
      holder.replaceChildren();
    };
  }, [onAnswer, onFail]);

  return <div ref={box} />;
}

export default Captcha;
