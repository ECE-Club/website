import { complete, resolve, run, save } from './shell';

const shell = {
  cwd: '',
  site: { 'contact.txt': 'Email: club@example.com\n', 'events/dance.txt': 'Dance\nFree pizza\n', 'events/panel.txt': 'Panel\n' },
  mine: { 'notes.txt': 'mine\n' },
  places: { events: '/events', discord: 'https://example.com/discord' },
  history: ['ls', 'pwd'],
};
const inEvents = { ...shell, cwd: 'events' };

test.each([
  ['', '..', ''], ['events', '..', ''], ['events', '../contact.txt', 'contact.txt'], ['events', '~', ''],
  ['', './events/', 'events'], ['events', '/contact.txt', 'contact.txt'],
])('from "%s", %s is "%s"', (cwd, path, result) => {
  expect(resolve(cwd, path)).toBe(result);
});

test.each([
  ['ls', 'contact.txt\nevents/\nnotes.txt'],
  ['ls -la events', 'dance.txt\npanel.txt'],
  ['ls nope', "ls: cannot access 'nope': No such file or directory"],
  ['  CAT   contact.txt ', 'Email: club@example.com'],
  ['cat "events/panel.txt" notes.txt', 'Panel\nmine'],
  ['cat events', 'cat: events: Is a directory'],
  ['cat nope', 'cat: nope: No such file or directory'],
  ['cd contact.txt', 'cd: contact.txt: Not a directory'],
  ['grep PIZZA', 'events/dance.txt: Free pizza'],
  ['pwd', '~'],
  ['open nowhere', 'Open one of: events, discord'],
  ['nope', 'nope: command not found. Type help to see what works.'],
  ['constructor', 'constructor: command not found. Type help to see what works.'],
  ['history', '   1  ls\n   2  pwd'],
])('%s', (line, output) => {
  expect(run(line, shell).output).toBe(output);
});

test('cd, open, vim and clear say what should happen', () => {
  expect(run('cd events', shell)).toEqual({ cwd: 'events' });
  expect(run('cd', inEvents)).toEqual({ cwd: '' });
  expect(run('open Events', shell)).toEqual({ open: '/events' });
  expect(run('vim new.txt', inEvents)).toEqual({ edit: 'events/new.txt' });
  expect(run('clear', shell)).toEqual({ clear: true });
  expect(run('   ', shell)).toEqual({});
});

test('help lists the main commands', () => {
  ['ls', 'cd', 'cat', 'grep', 'open', 'vim', 'clear'].forEach((name) => expect(run('help', shell).output).toContain(name));
});

test('only the visitor\'s own files can be deleted or written', () => {
  expect(run('rm notes.txt', shell)).toEqual({ mine: {}, output: '' });
  expect(run('rm -rf contact.txt', shell)).toEqual({ mine: shell.mine, output: "rm: cannot remove 'contact.txt': Permission denied" });
  expect(save(shell, 'a.txt', 'x\n').mine).toEqual({ 'notes.txt': 'mine\n', 'a.txt': 'x\n' });
  expect(save(shell, 'contact.txt', 'x\n').error).toContain('E45');
  expect(save(shell, 'nowhere/a.txt', 'x\n').error).toContain('E212');
});

test.each([
  ['his', 'history '], ['cat con', 'cat contact.txt '], ['cat ev', 'cat events/'], ['cat events/d', 'cat events/dance.txt '],
  ['open dis', 'open discord '], ['cd c', 'cd c'], ['cat zz', 'cat zz'], ['', ''],
])('Tab turns "%s" into "%s"', (line, result) => {
  expect(complete(line, shell)).toBe(result);
});
