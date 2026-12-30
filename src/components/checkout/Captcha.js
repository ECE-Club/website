import React, { useEffect, useRef } from 'react';
import { RECAPTCHA_SITE_KEY } from '../../config';

const SCRIPT = 'https://www.google.com/recaptcha/api.js?onload=drawCaptcha&render=explicit';

// Google's "I'm not a robot" box. Change `key` to get a new one after an answer is used.
function Captcha({ onAnswer }) {
  const box = useRef(null);

  useEffect(() => {
    const holder = box.current;
    const draw = () => {
      // a fresh element each time, because Google refuses to draw twice in one
      const widget = holder.appendChild(document.createElement('div'));
      window.grecaptcha.render(widget, {
        sitekey: RECAPTCHA_SITE_KEY, callback: onAnswer, 'expired-callback': () => onAnswer(''),
      });
    };
    if (window.grecaptcha?.render) {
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
      holder.replaceChildren();
    };
  }, [onAnswer]);

  return <div ref={box} />;
}

export default Captcha;
