import { tabUrl, parseTab, isShown, safeLink, imageUrls, pictures, settings } from './drive';
import { TABS } from './tabs';

test('TABS lists the headings of every tab in both sheets', () => {
  expect(Object.keys(TABS)).toEqual([
    'Years', 'Links', 'Resources', 'Courses', 'Coding Problems',
    'Settings', 'Team', 'Events', 'Dinner Dance', 'Dinner Dance Tickets', 'Iron Ring', 'Iron Ring Tickets',
    'Merch', 'Careers', 'Articles', 'You Said We Did',
  ]);
  expect(TABS.Years).toEqual(['Year', 'Sheet ID', 'Current']);
});

test('tabUrl asks for one tab by name as CSV', () => {
  expect(tabUrl('abc123', 'You Said We Did')).toBe(
    'https://docs.google.com/spreadsheets/d/abc123/gviz/tq?tqx=out:csv&headers=1&sheet=You%20Said%20We%20Did'
  );
});

describe('parseTab', () => {
  test('trims headings and values and skips empty rows', () => {
    const csv = '" Name ","Value "\n" a "," 1 "\n"",""\n  ,  \n\n"b","2"\n';
    expect(parseTab(csv, ['Name', 'Value'])).toEqual([
      { Name: 'a', Value: '1' },
      { Name: 'b', Value: '2' },
    ]);
  });

  test('returns null when an expected heading is absent', () => {
    expect(parseTab('Name,Other\na,1\n', ['Name', 'Value'])).toBeNull();
    expect(parseTab('', ['Name', 'Value'])).toBeNull();
  });

  test('allows an extra heading', () => {
    expect(parseTab('Name,Value,Note\na,1,x\n', ['Name', 'Value'])).toEqual([
      { Name: 'a', Value: '1', Note: 'x' },
    ]);
  });

  test('a tab with headings only is empty, not wrong', () => {
    expect(parseTab('Name,Value\n', ['Name', 'Value'])).toEqual([]);
  });
});

test('isShown is true only for yes', () => {
  expect(isShown({ Show: 'yes' })).toBe(true);
  expect(isShown({ Show: 'YES' })).toBe(true);
  expect(isShown({ Show: 'no' })).toBe(false);
  expect(isShown({ Show: '' })).toBe(false);
  expect(isShown({})).toBe(false);
});

test('safeLink keeps only https and mailto links', () => {
  expect(safeLink(' https://example.com/a ')).toBe('https://example.com/a');
  expect(safeLink('mailto:someone@example.com')).toBe('mailto:someone@example.com');
  expect(safeLink('http://example.com')).toBe('');
  // eslint-disable-next-line no-script-url
  expect(safeLink('javascript:alert(1)')).toBe('');
  expect(safeLink('example.com')).toBe('');
  expect(safeLink(undefined)).toBe('');
});

describe('imageUrls', () => {
  const thumb = (id, width = 800) => `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`;

  test('finds every link form, however they are separated', () => {
    const cell = 'https://drive.google.com/file/d/aaa-1_x/view?usp=sharing, '
      + 'https://drive.google.com/open?id=bbb2\nhttps://drive.google.com/uc?id=ccc3 '
      + 'https://drive.google.com/file/d/ddd4/view';
    expect(imageUrls(cell)).toEqual(['aaa-1_x', 'bbb2', 'ccc3', 'ddd4'].map((id) => thumb(id)));
  });

  test('takes a width', () => {
    expect(imageUrls('https://drive.google.com/open?id=abc', 400)).toEqual([thumb('abc', 400)]);
  });

  test('gives nothing for other text', () => {
    expect(imageUrls('photo.jpg, https://example.com/a')).toEqual([]);
    expect(imageUrls('')).toEqual([]);
    expect(imageUrls(undefined)).toEqual([]);
  });
});

test('pictures takes site paths or Drive links', () => {
  expect(pictures('/imgs/a.png, /imgs/b c.png,')).toEqual(['/imgs/a.png', '/imgs/b c.png']);
  expect(pictures('https://drive.google.com/open?id=abc')).toEqual(['https://drive.google.com/thumbnail?id=abc&sz=w800']);
  expect(pictures('https://example.com/a.png')).toEqual([]);
  expect(pictures(undefined)).toEqual([]);
});

test('settings turns Name/Value rows into an object', () => {
  expect(settings([
    { Name: 'Lockers Open', Value: 'yes' },
    { Name: '', Value: 'ignored' },
    { Name: 'locker link', Value: '' },
  ])).toEqual({ 'lockers open': 'yes', 'locker link': '' });
});
