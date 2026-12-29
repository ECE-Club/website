// Free public services that compile and run Python, C++ and Java. The first one that answers is used.
// If a service retires a version, pick a new name from these lists:
// https://godbolt.org/api/compilers?fields=id,name,supportsExecute and https://wandbox.org/api/list.json
const COMPILER_EXPLORER = {
  python: { id: 'python313', lang: 'python' },
  cpp: { id: 'g142', lang: 'c++', userArguments: '-std=c++20' },
  java: { id: 'java2102', lang: 'java' },
};
const WANDBOX = {
  python: { compiler: 'cpython-3.13.18' },
  cpp: { compiler: 'gcc-13.2.0', 'compiler-option-raw': '-std=c++20' },
  java: { compiler: 'openjdk-jdk-21+35' },
};

async function post(url, seconds, body) {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), seconds * 1000);
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: stop.signal,
    });
    if (!response.ok) throw new Error(`Status ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

const join = (lines = []) => lines.map(({ text }) => text).join('\n');

// Both give { compileError } or { stdout, stderr }, and throw if the service itself failed.
async function compilerExplorer(language, source) {
  const { id, lang, userArguments = '' } = COMPILER_EXPLORER[language];
  const result = await post(`https://godbolt.org/api/compiler/${id}/compile`, 15, {
    source,
    lang,
    options: {
      userArguments,
      executeParameters: { args: [], stdin: '' },
      compilerOptions: { executorRequest: true },
      filters: { execute: true },
    },
    allowStoreCodeDebug: false,
  });
  if (result.didExecute) return { stdout: join(result.stdout), stderr: join(result.stderr) };
  const compileError = result.buildResult?.code > 0 && join(result.buildResult.stderr);
  if (!compileError) throw new Error('The program did not run');
  return { compileError };
}

async function wandbox(language, code) {
  const result = await post('https://wandbox.org/api/compile.json', 30, { ...WANDBOX[language], code, save: false });
  const { status, signal, compiler_error: compileError, program_output: stdout, program_error: stderr } = result;
  if (stdout || stderr) return { stdout, stderr };
  if (compileError && status !== '0') return { compileError };
  if (status === undefined || signal) throw new Error('The program did not run');
  return { stdout: '', stderr: '' };
}

// Gives nothing if no service answers.
export async function runProgram(language, source) {
  for (const service of [compilerExplorer, wandbox]) {
    try {
      return await service(language, source);
    } catch {
      // Try the next one.
    }
  }
  return undefined;
}
