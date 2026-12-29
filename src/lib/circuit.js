// Makes the day's circuit from its date alone, so everyone gets the same one and nothing is stored.
// Changing VERSION, or anything in the generator, changes every day's circuit.
const VERSION = 'circuit-1';
const MAX_DEPTH = 3;
const SETTINGS = 32;
const GATES = {
  AND: (a, b) => a & b,
  OR: (a, b) => a | b,
  XOR: (a, b) => a ^ b,
  NAND: (a, b) => ~(a & b),
  NOT: (a) => ~a,
};
const TYPES = Object.keys(GATES);

export const SWITCHES = ['A', 'B', 'C', 'D', 'E'];

// Returns pick(n), which gives whole numbers from 0 to n - 1. Integer steps only, so every browser agrees.
function seededPick(text) {
  let state = 2166136261;
  for (const letter of text) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return (n) => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) % n;
  };
}

const output = ({ type, from }, values) => GATES[type](...from.map((name) => values[name]));

// A table holds a signal's value in all 32 switch settings, one bit for each.
const SWITCH_TABLES = Object.fromEntries(SWITCHES.map((name, i) => {
  let table = 0;
  for (let n = 0; n < SETTINGS; n++) table |= ((n >> i) & 1) << n;
  return [name, table];
}));

function pickGate(pick, name, depths, used) {
  const sources = Object.keys(depths).filter((source) => depths[source] < MAX_DEPTH);
  const unused = sources.filter((source) => !used.has(source));
  // Starting from something unused leaves fewer loose ends, so the search is much shorter.
  const first = unused.length ? unused[pick(unused.length)] : sources[pick(sources.length)];
  const others = sources.filter((source) => source !== first);
  const type = TYPES[pick(TYPES.length)];
  return { name, type, from: type === 'NOT' ? [first] : [first, others[pick(others.length)]].sort() };
}

// The settings that no other setting shares its lights with, leaving out all off and all on.
function uniqueSettings(tables) {
  const unique = [];
  for (let n = 1; n < SETTINGS - 1; n++) {
    const same = tables.reduce((all, table) => all & ((table >>> n) & 1 ? table : ~table), -1);
    if ((same & (same - 1)) === 0) unique.push(n);
  }
  return unique;
}

function tryCircuit(pick) {
  const gates = [];
  const used = new Set();
  const tables = { ...SWITCH_TABLES };
  const depths = Object.fromEntries(SWITCHES.map((name) => [name, 0]));
  let lastDepth = 1;
  for (let count = 5 + pick(3); gates.length < count;) {
    const gate = pickGate(pick, `G${gates.length + 1}`, depths, used);
    const depth = 1 + Math.max(...gate.from.map((name) => depths[name]));
    // Gates are numbered from the switches down.
    if (depth < lastDepth) return null;
    const table = output(gate, tables);
    // A gate that never changes, or only repeats or reverses another signal, would just be there to confuse.
    const same = Object.values(tables);
    if (table === 0 || table === -1 || same.includes(table) || (gate.type !== 'NOT' && same.includes(~table))) return null;
    gates.push(gate);
    gate.from.forEach((name) => used.add(name));
    tables[gate.name] = table;
    depths[gate.name] = depth;
    lastDepth = depth;
  }

  const lights = gates.map(({ name }) => name).filter((name) => !used.has(name));
  if (!SWITCHES.every((name) => used.has(name))) return null;
  if (lights.length < 2 || lights.length > 3 || lights.some((name) => depths[name] < 2)) return null;
  if (new Set(gates.map(({ type }) => type)).size < 3) return null;

  const settings = uniqueSettings(lights.map((name) => tables[name]));
  if (settings.length === 0) return null;
  const chosen = settings[pick(settings.length)];
  return { gates, lights, answer: SWITCHES.map((_, i) => (chosen >> i) & 1).join('') };
}

// Every signal's value, 0 or 1, by name. `switches` is one digit for each of A to E, such as '01101'.
export function evaluate({ gates }, switches) {
  const values = Object.fromEntries(SWITCHES.map((name, i) => [name, Number(switches[i])]));
  for (const gate of gates) values[gate.name] = output(gate, values) & 1;
  return values;
}

// How many gates deep each signal is: 0 for the switches.
export function depthsOf({ gates }) {
  const depths = Object.fromEntries(SWITCHES.map((name) => [name, 0]));
  gates.forEach(({ name, from }) => { depths[name] = 1 + Math.max(...from.map((source) => depths[source])); });
  return depths;
}

// { gates: [{ name, type, from }], lights: [gate name], answer: '01101', target: [0 or 1 for each light] }
export function circuitFor(day) {
  // The tests run this for years of days, so the search is known to end.
  for (let attempt = 0; ; attempt++) {
    const circuit = tryCircuit(seededPick(`${VERSION} ${day} ${attempt}`));
    if (circuit) {
      const values = evaluate(circuit, circuit.answer);
      return { ...circuit, target: circuit.lights.map((name) => values[name]) };
    }
  }
}

// The circuit in words, one line for each gate and light. With `values`, each line says if it is on.
export function describe({ gates, lights }, values) {
  const state = (name) => (values ? ` (${values[name] ? 'on' : 'off'})` : '');
  return [
    ...gates.map(({ name, type, from }) => `${name} = ${type === 'NOT' ? `NOT ${from[0]}` : from.join(` ${type} `)}${state(name)}`),
    ...lights.map((name, i) => `Light ${i + 1} = ${name}${state(name)}`),
  ];
}
