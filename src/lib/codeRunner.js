import { judge, programFor, readableError, readOutput } from './codePrograms';
import { runProgram } from './codeServices';

const TIME_LIMIT = 2000;
const newToken = () => `run${Math.random().toString(36).slice(2, 12)}`;

// Runs inside the worker. It is text, not a function, because the build rewrites real code.
// It sends one message per test, so that the page knows how far an endless loop got.
const RUNNER = `({ token, code, name, tests }) => {
  const send = postMessage;
  const { stringify } = JSON;
  const show = (value) => {
    if (typeof value === 'string') return stringify(value);
    if (Array.isArray(value)) return '[' + Array.from(value, (item) => (item === value ? '...' : show(item))).join(',') + ']';
    try {
      return typeof value === 'object' && stringify(value) || String(value);
    } catch {
      return 'something that cannot be shown';
    }
  };
  const explain = (error) => (error instanceof Error ? String(error) : 'Error: ' + show(error));

  let lines = 0;
  console.log = (...values) => {
    lines += 1;
    if (lines <= 200) send({ token, output: values.map((value) => (typeof value === 'string' ? value : show(value))).join(' ') });
  };

  let solve;
  try {
    solve = new Function('"use strict";\\n' + code + '\\nreturn ' + name + ';')();
    if (typeof solve !== 'function') throw new Error(name + ' is not a function. Check your curly brackets.');
  } catch (error) {
    send({ token, failure: explain(error) });
    return;
  }
  tests.forEach(({ args }) => {
    try {
      send({ token, entry: { value: show(solve(...args)) } });
    } catch (error) {
      send({ token, entry: { error: explain(error) } });
    }
  });
}`;

export const workerSource = (token, { name, tests }, code) => (
  `(${RUNNER})(${JSON.stringify({ token, code, name, tests })});`
);

function runInWorker(problem, code) {
  return new Promise((resolve) => {
    const token = newToken();
    const entries = [];
    const output = [];
    const url = URL.createObjectURL(new Blob([workerSource(token, problem, code)], { type: 'text/javascript' }));
    const worker = new Worker(url);
    const finish = (rest) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({ entries, output: output.join('\n'), ...rest });
    };
    const timer = setTimeout(() => finish({ timedOut: true }), TIME_LIMIT);
    worker.onerror = () => finish({ failure: 'This browser could not run the tests.' });
    worker.onmessage = ({ data }) => {
      // The visitor's code can send messages too.
      if (data?.token !== token) return;
      if (data.failure) finish({ failure: data.failure });
      if (data.output !== undefined) output.push(data.output);
      if (data.entry) entries.push(data.entry);
      if (entries.length === problem.tests.length) finish();
    };
  });
}

async function runOnService(language, problem, code) {
  const token = newToken();
  const ran = await runProgram(language, programFor(problem, language, code, token));
  if (!ran) return undefined;
  if (ran.compileError) return { entries: [], failure: readableError(ran.compileError, language) };
  const read = readOutput(ran.stdout, token);
  const details = readableError(ran.stderr, language);
  // Python only finds a mistake such as a missing bracket when it starts.
  const failure = language === 'python' && read.entries.length === 0 && !read.timedOut && details;
  return { ...read, details, failure };
}

// Gives { results, output } with one result per test that ran.
// If not all of them did, `error` says why in one line and `details` may hold the compiler's message.
export async function runCode(language, code, problem) {
  const ran = language === 'javascript' ? await runInWorker(problem, code) : await runOnService(language, problem, code);
  if (!ran) {
    return {
      results: [],
      error: 'The compile service is not answering. Your code is saved, so try again later, or use JavaScript, which works without it.',
    };
  }
  const { entries, output, timedOut, failure, details } = ran;
  if (failure) return { results: [], output, error: 'Your code could not start.', details: failure };
  const results = judge(problem, entries);
  if (results.length === problem.tests.length) return { results, output };
  const test = results.length + 1;
  return timedOut
    ? { results, output, error: `Your code took too long on test ${test}. Check it for an endless loop.` }
    : { results, output, error: `Your code stopped during test ${test}.`, details };
}
