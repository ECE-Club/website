import { useEffect, useState } from 'react';
import { puzzleDay } from '../lib/puzzleDay';

const CHECK_EVERY = 30000;

// Looks at the clock often instead of setting one long timer, which would run late after a laptop sleeps.
export default function usePuzzleDay() {
  const [day, setDay] = useState(() => puzzleDay(new Date()));
  useEffect(() => {
    const timer = setInterval(() => setDay(puzzleDay(new Date())), CHECK_EVERY);
    return () => clearInterval(timer);
  }, []);
  return day;
}
