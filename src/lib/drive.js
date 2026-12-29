import Papa from 'papaparse';

const DRIVE_FILE_ID = /drive\.google\.com\/(?:file\/d\/|(?:open|uc)\?id=)([\w-]+)/g;

export function tabUrl(sheetId, tab) {
  return `https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
}

// Google answers a wrong tab name with the first tab, so the headings are the only check.
export function parseTab(csv, headings) {
  const { data, meta } = Papa.parse(csv, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (heading) => heading.trim(),
    transform: (value) => value.trim(),
  });
  const matches = headings.every((heading) => meta.fields?.includes(heading));
  return matches ? data : null;
}

export function isShown(row) {
  return row.Show?.toLowerCase() === 'yes';
}

export function safeLink(value = '') {
  const link = value.trim();
  try {
    return ['https:', 'mailto:'].includes(new URL(link).protocol) ? link : '';
  } catch {
    return '';
  }
}

export function imageUrls(cell = '', width = 800) {
  return Array.from(cell.matchAll(DRIVE_FILE_ID), ([, id]) =>
    `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`);
}

// Names are lower-cased, so it does not matter how the sheet capitalises them.
export function settings(rows) {
  return Object.fromEntries(rows.filter((row) => row.Name).map((row) => [row.Name.toLowerCase(), row.Value]));
}
