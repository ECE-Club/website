import { useCallback, useEffect, useRef, useState } from 'react';
import callWithRetry from '../../lib/retry';

// Asks the script about one sale, order or ticket. `answer` is null until it replies.
// A later failure keeps the last good answer and sets `stale`.
export default function useAnswer(action, field, value) {
  const [answer, setAnswer] = useState(null);
  const [stale, setStale] = useState(false);
  const alive = useRef(true);

  const load = useCallback(async () => {
    const next = await callWithRetry(action, { [field]: value });
    if (!alive.current) return;
    setStale(!next.ok);
    setAnswer((last) => (!next.ok && last?.ok ? last : next));
  }, [action, field, value]);

  useEffect(() => {
    alive.current = true;
    if (value) load();
    return () => { alive.current = false; };
  }, [load, value]);

  return { answer, stale, load };
}
