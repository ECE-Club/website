import { useState } from 'react';
import { currentStreak } from '../lib/puzzleDay';
import { track } from '../lib/track';

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked or full: the puzzle still works until the page closes.
  }
}

// One puzzle's play for the day and its streak, kept in this browser.
// `play` is whatever the puzzle saves, and undefined until it saves something that day.
export default function usePuzzleProgress(name, day) {
  const key = `puzzle-${name}`;
  const [saved, setSaved] = useState(() => read(key));

  const save = (change) => {
    // Another tab may have saved since this one opened.
    const latest = { ...saved, ...read(key) };
    const next = { ...latest, day, ...change(latest) };
    if (latest.day !== day) track(`${name}_puzzle_started`);
    if (next.solvedOn === day && latest.solvedOn !== day) track(`${name}_puzzle_solved`);
    setSaved(next);
    write(key, next);
  };

  return {
    play: saved.day === day ? saved.play : undefined,
    solved: saved.solvedOn === day,
    streak: currentStreak(saved, day),
    setPlay: (play) => save(() => ({ play })),
    solve: (play) => save((latest) => ({
      play,
      solvedOn: day,
      streak: currentStreak(latest, day) + (latest.solvedOn === day ? 0 : 1),
    })),
  };
}
