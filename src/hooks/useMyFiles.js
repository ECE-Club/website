import { useState } from 'react';

const KEY = 'terminal-files';

function read() {
  try {
    const saved = Object.entries(JSON.parse(localStorage.getItem(KEY)) || {});
    return Object.fromEntries(saved.filter(([, text]) => typeof text === 'string'));
  } catch {
    return {};
  }
}

// The files a visitor writes in the terminal, kept in this browser.
export default function useMyFiles() {
  const [files, setFiles] = useState(read);
  const saveFiles = (next) => {
    setFiles(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage is blocked or full: the files last until the page closes.
    }
  };
  return [files, saveFiles];
}
