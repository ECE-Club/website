import React, { useEffect, useRef } from 'react';
import { CAPTCHA_SITE_KEY } from '../../config';

const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=drawCaptcha&render=explicit';

// Cloudflare Turnstile's "are you human" box. Change `key` to get a new one after an answer is used.
function Captcha({ onAnswer }) {
  const box = useRef(null);

  useEffect(() => {
    const holder = box.current;
    let id;
    const draw = () => {
      id = window.turnstile.render(holder, {
        sitekey: CAPTCHA_SITE_KEY, callback: onAnswer, 'expired-callback': () => onAnswer(''), 'error-callback': () => onAnswer(''),
      });
    };
    if (window.turnstile?.render) {
      draw();
    } else {
      window.drawCaptcha = draw;
      if (!document.querySelector(`script[src="${SCRIPT}"]`)) {
        const script = document.createElement('script');
        script.src = SCRIPT;
        document.head.append(script);
      }
    }
    return () => {
      delete window.drawCaptcha;
      if (id !== undefined) window.turnstile?.remove?.(id);
      holder.replaceChildren();
    };
  }, [onAnswer]);

  return <div ref={box} />;
}

export default Captcha;
