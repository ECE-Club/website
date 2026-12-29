import { torontoDay } from './toronto';

const RESET_HOUR = 4;

// The day whose puzzles are showing, such as '2027-01-15'. It changes at 4 am in Toronto.
export const puzzleDay = (now) => torontoDay(now, RESET_HOUR);

// Counts up by one each day, for picking from a list and comparing days.
export const dayNumber = (day) => Date.parse(day) / 86400000;

export function currentStreak({ streak = 0, solvedOn }, day) {
  return dayNumber(day) - dayNumber(solvedOn) <= 1 ? streak : 0;
}
