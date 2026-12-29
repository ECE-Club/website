import { useState } from 'react';
import { LANGUAGES } from '../lib/codePrograms';

const STORAGE_NAME = 'puzzle-coding-language';
const [FIRST] = Object.keys(LANGUAGES);

function read() {
  try {
    const saved = localStorage.getItem(STORAGE_NAME);
    return Object.keys(LANGUAGES).includes(saved) ? saved : FIRST;
  } catch {
    return FIRST;
  }
}

// The language for the coding puzzle, remembered from one day to the next.
export default function useLanguage() {
  const [language, setLanguage] = useState(read);
  const choose = (next) => {
    setLanguage(next);
    try {
      localStorage.setItem(STORAGE_NAME, next);
    } catch {
      // Storage is blocked or full: the choice lasts until the page closes.
    }
  };
  return [language, choose];
}
