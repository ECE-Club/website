// Turns a problem and the visitor's code into a program that runs every test, and reads what it printed.

export const LANGUAGES = { python: 'Python', cpp: 'C++', java: 'Java', javascript: 'JavaScript' };

const TYPES = {
  python: { int: 'int', double: 'float', bool: 'bool', string: 'str', 'int[]': 'list[int]', 'string[]': 'list[str]' },
  cpp: { int: 'int', double: 'double', bool: 'bool', string: 'string', 'int[]': 'vector<int>', 'string[]': 'vector<string>' },
  java: { int: 'int', double: 'double', bool: 'boolean', string: 'String', 'int[]': 'int[]', 'string[]': 'String[]' },
};

export const TIME_LIMIT = 5; // seconds

// C++ and Java only compile a function that returns something.
function emptyValue(type, language) {
  if (type.endsWith('[]')) return language === 'cpp' ? '{}' : `new ${TYPES.java[type].replace('[]', '[0]')}`;
  return { int: '0', double: '0', bool: 'false', string: '""' }[type];
}

export function stubFor({ name, params, returns }, language) {
  const types = TYPES[language];
  const typed = params.map(([param, type]) => `${types?.[type]} ${param}`).join(', ');
  const body = `    // Write your code here\n    return ${emptyValue(returns, language)};\n}`;
  switch (language) {
    case 'python': {
      const hinted = params.map(([param, type]) => `${param}: ${types[type]}`).join(', ');
      return `def ${name}(${hinted}) -> ${types[returns]}:\n    # Write your code here\n    pass`;
    }
    case 'cpp': return `${types[returns]} ${name}(${typed}) {\n${body}`;
    case 'java': return `static ${types[returns]} ${name}(${typed}) {\n${body}`;
    default: return `function ${name}(${params.map(([param]) => param).join(', ')}) {\n  // Write your code here\n}`;
  }
}

const digits = (number, base, length) => number.toString(base).padStart(length, '0');
const octal = (number) => `\\${digits(number, 8, 3)}`;

// How each language writes a character that cannot stand in a string as it is.
const ESCAPES = {
  python: (character) => `\\U${digits(character.codePointAt(0), 16, 8)}`,
  // C++ strings hold UTF-8 bytes, which encodeURIComponent spells out as %C3%A9.
  cpp: (character) => encodeURIComponent(character).replace(/%(..)/g, (_, hex) => octal(parseInt(hex, 16))),
  java: (character) => character.split('').map((unit) => {
    const number = unit.charCodeAt(0);
    return number < 128 ? octal(number) : `\\u${digits(number, 16, 4)}`;
  }).join(''),
};

export function literal(value, type, language) {
  if (type.endsWith('[]')) {
    const items = value.map((item) => literal(item, type.slice(0, -2), language)).join(', ');
    if (language === 'python') return `[${items}]`;
    return `${language === 'java' ? 'new ' : ''}${TYPES[language][type]}{${items}}`;
  }
  if (type === 'string') {
    const isPlain = (character) => /^[ -~]$/.test(character) && character !== '"' && character !== '\\';
    return `"${Array.from(value, (character) => (isPlain(character) ? character : ESCAPES[language](character))).join('')}"`;
  }
  if (type === 'bool' && language === 'python') return value ? 'True' : 'False';
  return type === 'double' && Number.isInteger(value) ? `${value}.0` : String(value);
}

// Each test prints one line: the token, then = and the result as JSON, or ! and the error as JSON.
// The token is random for each run, so the visitor's own prints cannot be mistaken for a result.
// After TIME_LIMIT the program prints # and stops itself, because the services would wait much longer.
const PROGRAMS = {
  python: (code, calls, token) => `import json as _json, os as _os, sys as _sys, threading as _threading; \
_stop = _threading.Timer(${TIME_LIMIT}, lambda: (_sys.stdout.write("${token}#" + chr(10)), _sys.stdout.flush(), _os._exit(0))); \
_stop.daemon = True; _stop.start()
${code}

def _run_${token}(call):
    try:
        value = call()
        try:
            text = "=" + _json.dumps(value)
        except Exception:
            text = "=" + repr(value).replace(chr(10), " ")
    except BaseException as error:
        text = "!" + _json.dumps(type(error).__name__ + ": " + str(error))
    _sys.stdout.write("${token}" + text + chr(10))
    _sys.stdout.flush()

${calls.map((call) => `_run_${token}(lambda: ${call})`).join('\n')}
`,

  cpp: (code, calls, token, type) => String.raw`#define _GLIBCXX_ASSERTIONS
#include <bits/stdc++.h>
using namespace std;
#line 1 "your code"
${code}
#line 1 "the tests"
static string json_${token}(int value) { return to_string(value); }
static string json_${token}(bool value) { return value ? "true" : "false"; }
static string json_${token}(double value) {
  ostringstream out;
  out << setprecision(17) << value;
  return out.str();
}
static string json_${token}(const string& value) {
  string out = "\"";
  for (unsigned char c : value) {
    if (c < 32 || c == '"' || c == '\\') {
      char escaped[8];
      snprintf(escaped, sizeof escaped, "\\u%04x", c);
      out += escaped;
    } else {
      out += static_cast<char>(c);
    }
  }
  return out + "\"";
}
template <class T> static string json_${token}(const vector<T>& value) {
  string out;
  for (const T& item : value) out += (out.empty() ? "" : ",") + json_${token}(item);
  return "[" + out + "]";
}
static void print_${token}(const string& text) { cout << "${token}" << text << endl; }
#ifdef SIGALRM
static void stop_${token}(int) {
  if (write(1, "${token}#\n", ${token.length + 2})) _exit(0);
}
#endif
int main() {
  cout << unitbuf;
#ifdef SIGALRM
  signal(SIGALRM, stop_${token});
  alarm(${TIME_LIMIT});
#endif
${calls.map((call) => `  try {
    ${type} value = ${call};
    print_${token}("=" + json_${token}(value));
  } catch (const exception& error) {
    print_${token}("!" + json_${token}(string(error.what())));
  } catch (...) {
    print_${token}("!" + json_${token}(string("Your code threw something")));
  }`).join('\n')}
}
`,

  // Imports only work at the top of the file, so the visitor's own move up there. Blank lines stay behind.
  java: (code, calls, token, type) => {
    const imports = [];
    const rest = code.replace(/^[ \t]*import\s[^;\n]*;/gm, (line) => {
      imports.push(line.trim());
      return '';
    });
    return String.raw`import java.util.*; import java.util.function.*; import java.util.stream.*; ${imports.join(' ')} class Solution {
${rest}
}
class Main {
  static String json(int value) { return String.valueOf(value); }
  static String json(boolean value) { return String.valueOf(value); }
  static String json(double value) { return String.valueOf(value); }
  static String json(String value) {
    if (value == null) return "null";
    StringBuilder out = new StringBuilder("\"");
    for (char c : value.toCharArray()) {
      if (c < 32 || c > 126 || c == '"' || c == '\\') out.append(String.format("\\%c%04x", 'u', (int) c));
      else out.append(c);
    }
    return out.append('"').toString();
  }
  static String json(int[] value) { return value == null ? "null" : Arrays.toString(value); }
  static String json(String[] value) {
    if (value == null) return "null";
    List<String> items = new ArrayList<>();
    for (String item : value) items.add(json(item));
    return "[" + String.join(",", items) + "]";
  }
  static void print(String text) {
    System.out.println("${token}" + text);
    System.out.flush();
  }
  public static void main(String[] args) {
    Thread stop = new Thread(() -> {
      try {
        Thread.sleep(${TIME_LIMIT * 1000});
      } catch (InterruptedException error) {
        return;
      }
      print("#");
      Runtime.getRuntime().halt(0);
    });
    stop.setDaemon(true);
    stop.start();
${calls.map((call) => `    try {
      ${type} value = Solution.${call};
      print("=" + json(value));
    } catch (Throwable error) {
      print("!" + json(error.toString().replaceFirst("^java[.]lang[.]", "")));
    }`).join('\n')}
  }
}
`;
  },
};

export function programFor({ name, params, returns, tests }, language, code, token) {
  const calls = tests.map(({ args }) => (
    `${name}(${args.map((value, i) => literal(value, params[i][1], language)).join(', ')})`
  ));
  return PROGRAMS[language](code, calls, token, TYPES[language][returns]);
}

function parse(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// Splits what a program printed into the test entries and the visitor's own output.
export function readOutput(stdout, token) {
  const entries = [];
  const output = [];
  let timedOut = false;
  stdout.split('\n').forEach((line) => {
    const at = line.indexOf(token);
    if (at !== 0) output.push(at < 0 ? line : line.slice(0, at));
    if (at < 0) return;
    const mark = line[at + token.length];
    const text = line.slice(at + token.length + 1);
    if (mark === '#') timedOut = true;
    else entries.push(mark === '=' ? { value: text } : { error: parse(text) || 'Error' });
  });
  return { entries, timedOut, output: output.join('\n').trimEnd() };
}

const PYTHON_LINES = 1; // before the visitor's code

// Gives messages the line numbers of the code box, without colours and names of files nobody sees.
export function readableError(text, language) {
  const colours = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, 'g');
  const plain = text.replace(colours, '');
  const readable = {
    python: () => plain.replace(/(File "[^"]*",|on) line (\d+)/g, (_, start, line) => (
      `${start === 'on' ? 'on ' : ''}line ${line - PYTHON_LINES}`
    )),
    cpp: () => plain.replace(/your code:(\d+)(:\d+)?/g, 'line $1').replace(/your code: /g, '')
      .replace(/the tests:[\d:]+/g, 'the tests:').replace(/^.*: Assertion /gm, 'Assertion '),
    java: () => plain.replace(/(?:<source>|\w+\.java):(\d+)/g, (_, line) => `line ${line - 1}`),
  }[language]();
  return readable.trim().slice(0, 3000);
}

function matches(actual, expected, type) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length
      && expected.every((item, i) => matches(actual[i], item, type));
  }
  return actual === expected || (type === 'double' && Math.abs(actual - expected) < 1e-6);
}

export function judge({ tests, returns }, entries) {
  return entries.slice(0, tests.length).map(({ value, error }, i) => (
    error ? { passed: false, error } : { passed: matches(parse(value), tests[i].result, returns), returned: value }
  ));
}
