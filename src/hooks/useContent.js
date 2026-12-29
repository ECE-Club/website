import { useEffect, useMemo, useState } from 'react';
import { parseTab, tabUrl } from '../lib/drive';
import { TABS } from '../lib/tabs';

const NO_ROWS = [];
const requests = new Map();

const copyKey = (url) => `content:${url}`;

function readCopy(url) {
  try {
    const rows = JSON.parse(localStorage.getItem(copyKey(url)));
    return Array.isArray(rows) ? rows : null;
  } catch {
    return null;
  }
}

function saveCopy(url, rows) {
  try {
    localStorage.setItem(copyKey(url), JSON.stringify(rows));
  } catch {
    // Storage can be full or blocked; the copy is only a convenience.
  }
}

async function request(url, headings) {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const rows = parseTab(await response.text(), headings);
    if (rows) saveCopy(url, rows);
    return rows;
  } catch {
    return null;
  }
}

function requestOnce(url, headings) {
  if (!requests.has(url)) {
    requests.set(url, request(url, headings).finally(() => requests.delete(url)));
  }
  return requests.get(url);
}

export default function useContent(sheetId, tab) {
  const url = sheetId && Object.prototype.hasOwnProperty.call(TABS, tab) ? tabUrl(sheetId, tab) : '';
  const copy = useMemo(() => (url ? readCopy(url) : null), [url]);
  const [answer, setAnswer] = useState({ url: '', rows: null });

  useEffect(() => {
    if (!url) return undefined;
    let current = true;
    requestOnce(url, TABS[tab]).then((rows) => {
      if (current) setAnswer({ url, rows });
    });
    return () => { current = false; };
  }, [url, tab]);

  const answered = answer.url === url;
  const rows = (answered && answer.rows) || copy;
  if (rows) return { rows, status: 'ready' };
  return { rows: NO_ROWS, status: url && !answered ? 'loading' : 'failed' };
}

export function useCurrentYear(allYearsId) {
  const { rows, status } = useContent(allYearsId, 'Years');
  const current = rows.find((row) => row.Current.toLowerCase() === 'yes');
  const years = useMemo(() => [...rows].sort((a, b) => b.Year.localeCompare(a.Year)), [rows]);
  return { year: current?.Year ?? '', sheetId: current?.['Sheet ID'] ?? '', years, status };
}
