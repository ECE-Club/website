// The terminal's commands. `run` works out what a line does and never touches the page:
// it returns the text to print and, when needed, a new folder, new files or something to open.
// What people type is only ever matched against this list. It is never run as code.

const HOME = '';
const show = (path) => (path ? `~/${path}` : '~');
const everyFile = ({ site, mine }) => ({ ...site, ...mine });

// "events/../contact.txt" from any folder becomes "contact.txt".
export function resolve(cwd, path = '') {
  const start = /^[~/]/.test(path) ? [] : cwd.split('/');
  return path.replace(/^~/, '').split('/').reduce((parts, part) => {
    if (part === '..') return parts.slice(0, -1);
    return part && part !== '.' ? [...parts, part] : parts;
  }, start.filter(Boolean)).join('/');
}

const isFolder = (shell, path) => path === HOME || Object.keys(everyFile(shell)).some((file) => file.startsWith(`${path}/`));
const hasFile = (shell, path) => Object.prototype.hasOwnProperty.call(everyFile(shell), path);

function entries(shell, folder) {
  const start = folder ? `${folder}/` : '';
  const names = Object.keys(everyFile(shell)).filter((path) => path.startsWith(start))
    .map((path) => path.slice(start.length)).map((path) => (path.includes('/') ? `${path.split('/')[0]}/` : path));
  return [...new Set(names)].sort();
}

function read(shell, command, name) {
  const path = resolve(shell.cwd, name);
  if (hasFile(shell, path)) return { text: everyFile(shell)[path] };
  return { error: `${command}: ${name}: ${isFolder(shell, path) ? 'Is a directory' : 'No such file or directory'}` };
}

const edit = (shell, [name]) => {
  if (!name) return { output: 'Name a file, such as: vim notes.txt' };
  const path = resolve(shell.cwd, name);
  return isFolder(shell, path) ? { output: `"${name}" is a directory` } : { edit: path };
};

const COMMANDS = {
  help: {
    use: 'help', about: 'list the commands',
    run: () => ({ output: `${Object.values(COMMANDS).filter(({ about }) => about).map(({ use, about }) => `${use.padEnd(22)}${about}`).join('\n')}` }),
  },
  ls: {
    use: 'ls [folder]', about: 'list files',
    run: (shell, args) => {
      const [name] = args.filter((arg) => !arg.startsWith('-'));
      const path = resolve(shell.cwd, name);
      if (hasFile(shell, path)) return { output: name };
      return { output: isFolder(shell, path) ? entries(shell, path).join('\n') : `ls: cannot access '${name}': No such file or directory` };
    },
  },
  cd: {
    use: 'cd [folder]', about: 'go to a folder',
    run: (shell, [name = '~']) => {
      const path = resolve(shell.cwd, name);
      if (isFolder(shell, path)) return { cwd: path };
      return { output: `cd: ${name}: ${hasFile(shell, path) ? 'Not a directory' : 'No such file or directory'}` };
    },
  },
  cat: {
    use: 'cat <file>', about: 'read a file',
    run: (shell, names) => {
      if (!names.length) return { output: 'Name a file, such as: cat contact.txt' };
      return { output: names.map((name) => read(shell, 'cat', name)).map(({ text, error }) => error || text.trimEnd()).join('\n') };
    },
  },
  grep: {
    use: 'grep <word> [file]', about: 'search, in every file here if you name none',
    run: (shell, args) => {
      const [word, ...names] = args.filter((arg) => !arg.startsWith('-'));
      if (!word) return { output: 'Name a word, such as: grep pizza' };
      const start = shell.cwd ? `${shell.cwd}/` : '';
      const files = names.length ? names : Object.keys(everyFile(shell)).filter((path) => path.startsWith(start)).map((path) => path.slice(start.length));
      return {
        output: files.flatMap((name) => {
          const { text, error } = read(shell, 'grep', name);
          if (error) return error;
          return text.split('\n').filter((line) => line.toLowerCase().includes(word.toLowerCase()))
            .map((line) => (files.length > 1 ? `${name}: ${line.trim()}` : line));
        }).join('\n'),
      };
    },
  },
  open: {
    use: 'open <page>', about: 'open a page or link',
    run: ({ places }, [name = '']) => {
      const place = Object.keys(places).find((each) => each === name.toLowerCase());
      return place ? { open: places[place] } : { output: `Open one of: ${Object.keys(places).join(', ')}` };
    },
  },
  vim: { use: 'vim <file>', about: 'edit a file. Esc then :q leaves', run: edit },
  vi: { run: edit },
  rm: {
    use: 'rm <file>', about: 'delete a file you made',
    run: (shell, args) => {
      const names = args.filter((arg) => !arg.startsWith('-'));
      const mine = { ...shell.mine };
      const problems = names.map((name) => {
        const path = resolve(shell.cwd, name);
        if (hasFile({ site: {}, mine }, path)) {
          delete mine[path];
          return '';
        }
        const exists = hasFile(shell, path) || isFolder(shell, path);
        return `rm: cannot remove '${name}': ${exists ? 'Permission denied' : 'No such file or directory'}`;
      });
      return { mine, output: problems.filter(Boolean).join('\n') };
    },
  },
  pwd: { use: 'pwd', about: 'show where you are', run: ({ cwd }) => ({ output: show(cwd) }) },
  echo: { run: (shell, args) => ({ output: args.join(' ') }) },
  whoami: { run: () => ({ output: 'ece' }) },
  date: { run: () => ({ output: new Date().toString() }) },
  history: { run: ({ history }) => ({ output: history.map((line, i) => `${String(i + 1).padStart(4)}  ${line}`).join('\n') }) },
  clear: { use: 'clear', about: 'empty the terminal', run: () => ({ clear: true }) },
};

const commandFor = (name) => (Object.prototype.hasOwnProperty.call(COMMANDS, name) ? COMMANDS[name] : null);

export function run(line, shell) {
  const [name, ...args] = Array.from(line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g), ([, a, b, c]) => a ?? b ?? c);
  if (!name) return {};
  const command = commandFor(name.toLowerCase());
  return command ? command.run(shell, args) : { output: `${name}: command not found. Type help to see what works.` };
}

// Saves a file from vim. Only files the visitor made can be written.
export function save(shell, path, text) {
  if (hasFile({ ...shell, mine: {} }, path)) return { error: "E45: 'readonly' option is set. Save a copy with :w name.txt" };
  const folder = path.split('/').slice(0, -1).join('/');
  if (!path || isFolder(shell, path) || !isFolder(shell, folder)) return { error: `E212: Can't open file for writing` };
  return { mine: { ...shell.mine, [path]: text } };
}

// Fills in the last word as far as it can be known, like pressing Tab.
export function complete(line, shell) {
  const [, before, word] = /^(.*?)(\S*)$/.exec(line);
  const [command] = before.trim().split(/\s+/);
  const folder = word.includes('/') ? word.slice(0, word.lastIndexOf('/') + 1) : '';
  let options = entries(shell, resolve(shell.cwd, folder || '.')).map((name) => folder + name);
  if (!command) options = Object.keys(COMMANDS);
  if (command === 'open') options = Object.keys(shell.places);
  if (command === 'cd') options = options.filter((name) => name.endsWith('/'));

  const matches = options.filter((option) => option.startsWith(word));
  if (!word || !matches.length) return line;
  // The first letter where two matches differ ends what they share.
  const shared = matches.reduce((start, match) => {
    const differs = Array.from(start).findIndex((letter, i) => letter !== match[i]);
    return differs < 0 ? start : start.slice(0, differs);
  });
  const done = matches.length === 1 && !shared.endsWith('/');
  return before + shared + (done ? ' ' : '');
}
