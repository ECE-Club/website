import fs from 'fs';
import path from 'path';
import saved from './saved';
import { TABS } from '../lib/tabs';
import { parseEvent } from '../lib/events';
import { isShown, safeLink } from '../lib/drive';

const allRows = Object.entries(saved).flatMap(([tab, rows]) => rows.map((row) => [tab, row]));
const inFolder = (file) => fs.readdirSync(path.dirname(file)).includes(path.basename(file));

test('uses only the columns of each tab', () => {
  const unknown = allRows.flatMap(([tab, row]) => Object.keys(row).filter((column) => !TABS[tab].includes(column)));
  expect(unknown).toEqual([]);
});

test('every shown event has a date the site can read', () => {
  const unreadable = saved.Events.filter((row) => isShown(row) && row.Type !== 'Announcement' && !parseEvent(row));
  expect(unreadable.map((row) => row.Title)).toEqual([]);
});

test('every link works as a link', () => {
  const broken = allRows.filter(([, row]) => row.Link && !safeLink(row.Link));
  expect(broken.map(([, row]) => row.Link)).toEqual([]);
});

// Compares names exactly: the web server treats capital letters as different, Windows does not.
test('every picture exists in public', () => {
  const pictures = allRows.flatMap(([, row]) => Object.values(row)).join(',').match(/\/imgs\/[^,]+/g);
  expect(pictures.map((picture) => picture.trim()).filter((picture) => !inFolder(`public${picture}`))).toEqual([]);
});
