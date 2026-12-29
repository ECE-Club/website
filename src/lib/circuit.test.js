import { SWITCHES, circuitFor, describe as inWords, evaluate } from './circuit';

const FIRST_DAY = Date.parse('2026-12-29');
const dayAt = (i) => new Date(FIRST_DAY + i * 86400000).toISOString().slice(0, 10);
const circuits = Array.from({ length: 1000 }, (_, i) => circuitFor(dayAt(i)));
const everySetting = Array.from({ length: 32 }, (_, n) => n.toString(2).padStart(5, '0'));

// Worked out apart from the generator, so a mistake there cannot hide here.
const RULES = {
  AND: ([a, b]) => a && b,
  OR: ([a, b]) => a || b,
  XOR: ([a, b]) => a !== b,
  NAND: ([a, b]) => !(a && b),
  NOT: ([a]) => !a,
};

function lightsFor({ gates, lights }, setting) {
  const signal = (name) => {
    const gate = gates.find((other) => other.name === name);
    return gate ? RULES[gate.type](gate.from.map(signal)) : setting[SWITCHES.indexOf(name)] === '1';
  };
  return lights.map((name) => Number(signal(name)));
}

function depthOf({ gates }, name) {
  const gate = gates.find((other) => other.name === name);
  return gate ? 1 + Math.max(...gate.from.map((source) => depthOf({ gates }, source))) : 0;
}

const broken = (rule) => circuits.flatMap((circuit, i) => (rule(circuit) ? [] : [dayAt(i)]));

test('each of 1,000 days has exactly one answer, and it is the one given', () => {
  expect(broken((circuit) => {
    const working = everySetting.filter((setting) => lightsFor(circuit, setting).join() === circuit.target.join());
    return working.length === 1 && working[0] === circuit.answer;
  })).toEqual([]);
});

test('evaluate agrees with the gates worked out by hand', () => {
  expect(broken((circuit) => everySetting.every((setting) => {
    const values = evaluate(circuit, setting);
    return circuit.lights.map((name) => values[name]).join() === lightsFor(circuit, setting).join();
  }))).toEqual([]);
});

test.each([
  ['has 5 to 7 gates', ({ gates }) => gates.length >= 5 && gates.length <= 7],
  ['has at least 3 gate types', ({ gates }) => new Set(gates.map(({ type }) => type)).size >= 3],
  ['has 2 or 3 lights', ({ lights }) => lights.length === 2 || lights.length === 3],
  ['uses every switch', ({ gates }) => SWITCHES.every((name) => gates.some(({ from }) => from.includes(name)))],
  ['is at most 3 gates deep, with no light on a gate fed only by switches', (circuit) => (
    circuit.gates.every(({ name }) => depthOf(circuit, name) <= 3)
    && circuit.lights.every((name) => depthOf(circuit, name) >= 2)
  )],
  ['gives NOT one source and other gates two different ones', ({ gates }) => (
    gates.every(({ type, from }) => new Set(from).size === from.length && from.length === (type === 'NOT' ? 1 : 2))
  )],
  // Sources always come earlier, so a gate that feeds another gate leads to a light in the end.
  ['leads every gate to a light', ({ gates, lights }) => gates.every(({ name }, i) => (
    lights.includes(name) || gates.slice(i + 1).some(({ from }) => from.includes(name))
  ))],
  ['has no two gates the same', ({ gates }) => (
    new Set(gates.map(({ type, from }) => [type, ...[...from].sort()].join())).size === gates.length
  )],
  ['is never answered by all off or all on', ({ answer }) => answer !== '00000' && answer !== '11111'],
])('each of 1,000 days %s', (_, rule) => {
  expect(broken(rule)).toEqual([]);
});

test('the same day always gives the same circuit', () => {
  expect(circuits.slice(0, 50).map((_, i) => circuitFor(dayAt(i)))).toEqual(circuits.slice(0, 50));
});

test('nearly every day differs', () => {
  const different = new Set(circuits.map((circuit) => inWords(circuit).join()));
  expect(different.size).toBeGreaterThan(990);
});

test('the search ends for every day of the next 5 years', () => {
  for (let i = 1000; i < 1826; i++) circuitFor(dayAt(i));
});

test('writes the circuit in words', () => {
  const circuit = {
    gates: [{ name: 'G1', type: 'NAND', from: ['A', 'C'] }, { name: 'G2', type: 'NOT', from: ['G1'] }],
    lights: ['G2'],
  };
  expect(inWords(circuit)).toEqual(['G1 = A NAND C', 'G2 = NOT G1', 'Light 1 = G2']);
  expect(inWords(circuit, { G1: 0, G2: 1 })).toEqual(['G1 = A NAND C (off)', 'G2 = NOT G1 (on)', 'Light 1 = G2 (on)']);
});
