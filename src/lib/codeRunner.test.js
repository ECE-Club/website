import vm from 'vm';
import { runCode } from './codeRunner';

const problem = {
  name: 'double',
  params: [['x', 'int']],
  returns: 'int',
  tests: [{ args: [2], result: 4 }, { args: [3], result: 6 }],
};

describe('JavaScript', () => {
  let source;
  let worker;
  const original = { Blob: global.Blob, create: URL.createObjectURL, revoke: URL.revokeObjectURL };

  beforeEach(() => {
    jest.useFakeTimers();
    global.Blob = function Blob([text]) { source = text; };
    URL.createObjectURL = () => 'blob:';
    URL.revokeObjectURL = () => {};
    global.Worker = function Worker() {
      worker = this;
      this.terminate = jest.fn();
      setTimeout(() => {
        const postMessage = (message) => this.onmessage({ data: JSON.parse(JSON.stringify(message)) });
        try {
          vm.runInNewContext(source, { postMessage, console: {} }, { timeout: 300 });
        } catch {
          // A real worker would go on until it is stopped.
        }
      });
    };
  });
  afterEach(() => {
    jest.useRealTimers();
    delete global.Worker;
    global.Blob = original.Blob;
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
  });

  const run = (code) => {
    const outcome = runCode('javascript', code, problem);
    jest.advanceTimersByTime(2000);
    return outcome;
  };

  test('says which answers are right and shows what came back', async () => {
    const { results, error } = await run('function double(x) { return x === 2 ? 4 : "no"; }');
    expect(results).toEqual([{ passed: true, returned: '4' }, { passed: false, returned: '"no"' }]);
    expect(error).toBeUndefined();
    expect(worker.terminate).toHaveBeenCalled();
  });

  test('turns every kind of result into text', async () => {
    const returned = async (value) => (await run(`function double() { return ${value}; }`)).results[0].returned;
    expect(await returned('undefined')).toBe('undefined');
    expect(await returned('null')).toBe('null');
    expect(await returned('() => 1')).toBe('() => 1');
    expect(await returned('[1, [undefined, "a"]]')).toBe('[1,[undefined,"a"]]');
    expect(await returned('(() => { const a = []; a.push(a); return a; })()')).toBe('[...]');
    expect(await returned('(() => { const a = {}; a.a = a; return a; })()')).toBe('something that cannot be shown');
  });

  test('explains errors', async () => {
    expect((await run('function double(x) { return y; }')).results[0].error).toBe('ReferenceError: y is not defined');
    expect((await run('function double(x) { throw "oops"; }')).results[0].error).toBe('Error: "oops"');
    expect((await run('function triple(x) {}')).details).toBe('ReferenceError: double is not defined');
    expect((await run('function double(x) { return x * ; }')).details).toMatch('SyntaxError');
    expect((await run('return 4;')).details).toMatch('Check your curly brackets');
  });

  test('stops an endless loop and says where it was', async () => {
    const { results, error } = await run('function double(x) { while (x === 3) {} return 4; }');
    expect(results).toHaveLength(1);
    expect(error).toMatch('too long on test 2');
    expect(worker.terminate).toHaveBeenCalled();
  });

  test('shows prints and ignores messages from the visitor\'s code', async () => {
    const { results, output } = await run('function double(x) { console.log("x is", [x]); postMessage({ entry: { value: "4" } }); return 0; }');
    expect(output).toBe('x is [2]\nx is [3]');
    expect(results.map(({ passed }) => passed)).toEqual([false, false]);
  });
});

describe('the other languages', () => {
  const lines = (text) => (text ? text.split('\n').map((line) => ({ text: line })) : []);
  // The shapes that Compiler Explorer and Wandbox really send. TOKEN stands for the token in the program.
  const explorer = {
    ran: (stdout, stderr = '', code = 0) => ({ code, didExecute: true, timedOut: false, stdout: lines(stdout), stderr: lines(stderr), buildResult: { code: 0, stdout: [], stderr: [] } }),
    notCompiled: (stderr) => ({ code: -1, didExecute: false, stdout: [], stderr: [{ text: 'Build failed' }], buildResult: { code: 1, stdout: [], stderr: lines(stderr) } }),
    broken: { code: -1, didExecute: false, stdout: [], stderr: [], buildResult: { code: 0, stdout: [], stderr: [] } },
  };
  const wandbox = (parts) => ({
    status: '0', signal: '', compiler_output: '', compiler_error: '', compiler_message: '', program_output: '', program_error: '', program_message: '', ...parts,
  });

  let answers;
  beforeEach(() => {
    global.fetch = jest.fn(async (url, { body }) => {
      const answer = answers[new URL(url).host];
      if (!answer) throw new TypeError('Failed to fetch');
      if (typeof answer === 'number') return { ok: false, status: answer };
      const [token] = body.match(/run[a-z0-9]{6,}/);
      return { ok: true, json: async () => JSON.parse(JSON.stringify(answer).replaceAll('TOKEN', token)) };
    });
  });
  afterEach(() => delete global.fetch);

  const run = (language, next) => {
    answers = next;
    return runCode(language, 'my code', problem);
  };

  test('sends only the program, and reads the results', async () => {
    const { results, output, error } = await run('python', { 'godbolt.org': explorer.ran('hi\nTOKEN=4\nTOKEN!"IndexError: oops"') });
    expect(results).toEqual([{ passed: true, returned: '4' }, { passed: false, error: 'IndexError: oops' }]);
    expect(output).toBe('hi');
    expect(error).toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/^https:\/\/godbolt\.org\/api\/compiler\/python\d+\/compile$/);
    expect(options).toMatchObject({ method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(JSON.parse(options.body).source).toMatch('my code');
  });

  test('shows compiler errors without trying the other service', async () => {
    const { error, details, results } = await run('cpp', { 'godbolt.org': explorer.notCompiled('your code:2:10: error: x') });
    expect([error, details, results]).toEqual(['Your code could not start.', 'line 2: error: x', []]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test('says where a crash or an endless loop was', async () => {
    const crash = await run('cpp', { 'godbolt.org': explorer.ran('TOKEN=4', 'Program terminated with signal SIGABRT (6)', 134) });
    expect(crash).toMatchObject({ error: 'Your code stopped during test 2.', details: expect.stringMatching('SIGABRT') });
    expect(crash.results).toHaveLength(1);
    expect((await run('java', { 'godbolt.org': explorer.ran('TOKEN=4\nTOKEN#') })).error).toMatch('too long on test 2');
    const syntax = await run('python', { 'godbolt.org': explorer.ran('', '  File "/app/output.s", line 3\nSyntaxError: x', 1) });
    expect(syntax).toMatchObject({ error: 'Your code could not start.', details: 'line 2\nSyntaxError: x' });
  });

  test('turns to Wandbox when Compiler Explorer fails', async () => {
    const good = wandbox({ program_output: 'TOKEN=4\nTOKEN=6\n' });
    for (const failure of [undefined, 503, explorer.broken]) {
      const { results } = await run('java', { 'godbolt.org': failure, 'wandbox.org': good });
      expect(results.map(({ passed }) => passed)).toEqual([true, true]);
    }
    const notCompiled = wandbox({ status: '1', compiler_error: 'prog.java:3: error: x' });
    expect((await run('java', { 'wandbox.org': notCompiled })).details).toBe('line 2: error: x');
  });

  test('says so when no service answers', async () => {
    expect((await run('python', {})).error).toMatch('compile service is not answering');
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
