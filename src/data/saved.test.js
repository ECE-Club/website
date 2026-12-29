import fs from 'fs';
import path from 'path';
import saved from './saved';
import { TABS } from '../lib/tabs';
import { parseEvent } from '../lib/events';
import { isShown, safeLink } from '../lib/drive';
import { TEAM_FOLDER } from '../config';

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

// Large pictures make the site slow on phones. docs/content.md says how to shrink them.
test('no picture that visitors see is over 300 KB', () => {
  const used = allRows.flatMap(([, row]) => Object.values(row)).join(',').match(/\/imgs\/[^,]+/g).map((picture) => picture.trim());
  const banners = fs.readFileSync('src/pages/Merch.js', 'utf8').match(/\/imgs\/[^)]+/g);
  const team = fs.readdirSync(`public/imgs/${TEAM_FOLDER}`).map((name) => `/imgs/${TEAM_FOLDER}/${name}`);
  const tooLarge = [...used, ...banners, ...team].filter((picture) => fs.statSync(`public${picture}`).size > 300 * 1024);
  expect(tooLarge).toEqual([]);
});
