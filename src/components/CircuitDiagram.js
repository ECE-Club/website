import React, { useMemo } from 'react';
import { SWITCHES, depthsOf } from '../lib/circuit';
import { AMBER, CYAN, INK, SOFT, TEXT, body, mono } from '../theme';

// The circuit runs down the page, which leaves room for every wire on a phone.
// Switches are the top row and gates sit in rows by depth. A wire that skips a row goes down a free lane in it.
// Between two rows, every signal has its own horizontal track, so two wires can cross but never share a line.
const WIDTH = 294;
const GATE_ROOM = 27;
const LANE_ROOM = 9;
const PIN = 11;
const TRACK = 10;
const SWITCH_HEIGHT = 28;
const GATE_HEIGHT = 46;
const LIGHT_HEIGHT = 56;

const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
const smallest = (items, costOf) => items.map((item) => [costOf(item), item])
  .reduce((best, next) => (next[0] < best[0] ? next : best))[1];

function makeRows({ gates }) {
  const depths = depthsOf({ gates });
  const lastUse = {};
  gates.forEach(({ name, from }) => {
    from.forEach((source) => { lastUse[source] = depths[name]; });
  });
  const rows = [SWITCHES.map((name) => ({ name }))];
  for (let row = 1; row <= Math.max(...Object.values(depths)); row++) {
    rows.push([
      ...gates.filter(({ name }) => depths[name] === row),
      ...SWITCHES.concat(gates.map(({ name }) => name))
        .filter((name) => depths[name] < row && lastUse[name] > row)
        .map((name) => ({ name })),
    ]);
  }
  return rows;
}

const room = ({ type }) => (type ? GATE_ROOM : LANE_ROOM);

// Where an item would sit if it had the row to itself: midway between what feeds it,
// or leaning so that its left (-1) or right (1) wire comes straight down.
function idealX({ name, from = [name], lean = 0 }, above) {
  const sources = from.map((source) => above[source]);
  if (from.length === 1) return sources[0];
  if (lean) return lean < 0 ? Math.min(...sources) + PIN : Math.max(...sources) - PIN;
  return (sources[0] + sources[1]) / 2;
}

// Gives each item in a row its x, as near to its ideal as its neighbours allow.
function placeRow(items, above) {
  const xs = {};
  let left = 0;
  let roomNeeded = 2 * sum(items.map(room));
  items.forEach((item) => {
    const latest = WIDTH - roomNeeded + room(item);
    xs[item.name] = Math.round(Math.max(left + room(item), Math.min(latest, idealX(item, above))));
    left = xs[item.name] + room(item);
    roomNeeded -= 2 * room(item);
  });
  return xs;
}

// Where each source enters a gate. The leftmost source takes the left side, so a gate's own wires never cross.
function pinsOf({ name, from }, above, xs) {
  if (from.length === 1) return [{ name: from[0], x: xs[name] }];
  return [...from].sort((a, b) => above[a] - above[b])
    .map((source, i) => ({ name: source, x: xs[name] + (i ? PIN : -PIN) }));
}

// The wires between two rows: each leaves `top` and arrives at every x in `ends`.
function makeNets(items, above, xs) {
  const ends = {};
  items.flatMap((item) => (item.type ? pinsOf(item, above, xs) : { name: item.name, x: xs[item.name] }))
    .forEach(({ name, x }) => { ends[name] = [...(ends[name] || []), x]; });
  return Object.keys(ends).map((name) => {
    const all = [above[name], ...ends[name]];
    return { name, top: above[name], ends: ends[name], min: Math.min(...all), max: Math.max(...all) };
  });
}

// What it costs for one net's track to be above another's: crossings, and far more for wires that would overlap.
function costAbove(upper, lower) {
  const crossings = upper.ends.filter((x) => x > lower.min && x < lower.max).length
    + (lower.top > upper.min && lower.top < upper.max ? 1 : 0);
  const overlaps = upper.ends.some((x) => Math.abs(x - lower.top) < 7);
  return crossings + (overlaps ? 1000 : 0);
}

// Long wires, bends, and above all tiny sideways steps make a net harder to follow.
const netCost = ({ top, ends, min, max }) => (max - min) / 100
  + sum(ends.map((x) => (x === top ? 0 : 0.5) + (x !== top && Math.abs(x - top) < 7 ? 2 : 0)));

// Adds the nets one by one, each at the height where it does least harm.
function orderTracks(nets) {
  let cost = 0;
  const order = [];
  nets.forEach((net) => {
    const costAt = (place) => sum(order.map((other, i) => (i < place ? costAbove(other, net) : costAbove(net, other))));
    const place = smallest([...order.keys(), order.length], costAt);
    cost += costAt(place);
    order.splice(place, 0, net);
  });
  return { order, cost };
}

function arrange(rows) {
  const xs = [Object.fromEntries(SWITCHES.map((name, i) => [name, Math.round(WIDTH * (i + 0.5) / SWITCHES.length)]))];
  const channels = [];
  let cost = 0;
  rows.slice(1).forEach((items, i) => {
    xs.push(placeRow(items, xs[i]));
    const tracks = orderTracks(makeNets(items, xs[i], xs[i + 1]));
    channels.push(tracks.order);
    cost += tracks.cost + sum(tracks.order.map(netCost));
  });
  return { rows, xs, channels, cost };
}

// Every arrangement one step away: two items of a row swapped, or one gate leaning another way.
const variations = (rows) => rows.slice(1).flatMap((items, i) => {
  const withRow = (row) => rows.map((other, j) => (j === i + 1 ? row : other));
  return items.flatMap((item, a) => [
    ...items.slice(a + 1).map((swap) => withRow(items.map((other) => {
      if (other === item) return swap;
      return other === swap ? item : other;
    }))),
    ...(item.from?.length === 2 ? [-1, 0, 1] : [])
      .map((lean) => withRow(items.map((other) => (other === item ? { ...item, lean } : other)))),
  ]);
});

// Takes the best step for as long as one makes the drawing cleaner.
function bestArrangement(rows) {
  let best = arrange(rows);
  for (;;) {
    const next = smallest(variations(best.rows).map(arrange), ({ cost }) => cost);
    if (next.cost >= best.cost) return best;
    best = next;
  }
}

export function layout(circuit) {
  const { rows, xs, channels, cost } = bestArrangement(makeRows(circuit));
  const gates = [];
  const wires = {};
  const dots = [];
  const line = (name, x1, y1, x2, y2) => {
    if (x1 !== x2 || y1 !== y2) wires[name] = [...(wires[name] || []), { x1, y1, x2, y2 }];
  };

  let y = SWITCH_HEIGHT;
  channels.forEach((nets, i) => {
    const bent = nets.filter(({ min, max }) => min !== max);
    const rowTop = y + bent.length * TRACK + 24;
    nets.forEach(({ name, top, ends, min, max }) => {
      const track = min === max ? y : y + 10 + bent.findIndex((net) => net.name === name) * TRACK;
      line(name, top, y, top, track);
      line(name, min, track, max, track);
      ends.forEach((x) => line(name, x, track, x, rowTop));
      [...new Set([top, ...ends])].forEach((x) => {
        const branches = [x > min, x < max, x === top, ends.includes(x)].filter(Boolean).length;
        if (branches > 2) dots.push({ name, x, y: track });
      });
    });

    const items = rows[i + 1];
    const hasLight = items.some(({ name }) => circuit.lights.includes(name));
    const rowEnd = rowTop + GATE_HEIGHT + (hasLight ? LIGHT_HEIGHT : 0);
    items.forEach((item) => {
      const x = xs[i + 1][item.name];
      const light = circuit.lights.indexOf(item.name);
      if (item.type) gates.push({ ...item, x, y: rowTop, light, pins: pinsOf(item, xs[i], xs[i + 1]) });
      if (light < 0) line(item.name, x, item.type ? rowTop + GATE_HEIGHT : rowTop, x, rowEnd);
    });
    y = rowEnd;
  });
  return { switches: xs[0], gates, wires, dots, height: y, cost };
}

const AND_BODY = 'M-20 0H20V16A20 20 0 0 1 -20 16Z';
const OR_BODY = 'M-20 0Q0 10 20 0Q20 22 0 36Q-20 22 -20 0Z';
const SHAPES = {
  AND: { path: AND_BODY, bottom: 36 },
  NAND: { path: AND_BODY, bottom: 44, bubble: true },
  OR: { path: OR_BODY, bottom: 36 },
  XOR: { path: OR_BODY, bottom: 36, secondLine: 'M-20 -5Q0 5 20 -5' },
  NOT: { path: 'M-20 0H20L0 34Z', bottom: 42, bubble: true },
};
const outline = { fill: INK, stroke: TEXT, strokeWidth: 1.5 };

const fade = { style: { transition: 'stroke .25s ease, stroke-width .25s ease, fill .25s ease' } };

// A wire that is on is thick and bright. One the signal has not reached yet is dashed.
const wireStyle = (values, name) => (values[name]
  ? { ...fade, stroke: CYAN, strokeWidth: 3, fill: 'none' }
  : { ...fade, stroke: SOFT, strokeWidth: 1.5, fill: 'none', strokeDasharray: name in values ? undefined : '3 4' });

function Value({ values, name, ...place }) {
  return name in values ? <text {...place} fill={values[name] ? CYAN : TEXT}>{values[name]}</text> : null;
}

function Gate({ gate, values }) {
  const { name, type, pins, x, y } = gate;
  const { path, bottom, bubble, secondLine } = SHAPES[type];
  return (
    <g transform={`translate(${x} ${y})`}>
      {pins.map((pin) => (
        <React.Fragment key={pin.name}>
          <path d={`M${pin.x - x} 0V6`} {...wireStyle(values, pin.name)} />
          <Value values={values} name={pin.name} y="-7"
            x={pin.x - x + (pin.x < x ? -4 : 4)} textAnchor={pin.x < x ? 'end' : 'start'} />
        </React.Fragment>
      ))}
      <path d={`M0 ${bottom}V${GATE_HEIGHT}`} {...wireStyle(values, name)} />
      <path d={path} {...outline} {...fade} stroke={values[name] ? CYAN : TEXT} />
      {secondLine && <path d={secondLine} {...outline} fill="none" />}
      {bubble && <circle cy={bottom - 4} r="4" {...outline} />}
      <text y={type === 'NOT' ? 12 : 20} textAnchor="middle" fill={TEXT}>{type}</text>
      <text x="8" y="46" fill={AMBER}>{name}</text>
      <Value values={values} name={name} x="-7" y="46" textAnchor="end" />
    </g>
  );
}

function Light({ x, y, number, name, target, values }) {
  return (
    <g transform={`translate(${x} ${y + GATE_HEIGHT})`} textAnchor="middle" fontSize="10" style={body}>
      <path d="M0 0V6" {...wireStyle(values, name)} />
      <circle cy="15" r="9" {...outline} {...fade} fill={values[name] ? AMBER : INK} />
      <path d="M-6 9L6 21M6 9L-6 21" stroke={values[name] ? INK : TEXT} strokeWidth="1.5" />
      <text y="37" fill={TEXT}>Light {number}</text>
      <text y="50" fill={SOFT}>Target {target ? 'on' : 'off'}</text>
    </g>
  );
}

// `values` is the 0 or 1 of each signal known so far, by name.
function CircuitDiagram({ circuit, values }) {
  const { switches, gates, wires, dots, height } = useMemo(() => layout(circuit), [circuit]);
  return (
    <svg role="img" aria-label="Circuit diagram. The same circuit is written as text below." fontSize="11"
      viewBox={`0 0 ${WIDTH} ${height}`} style={{ ...mono, display: 'block', width: '100%', maxWidth: 420, margin: '0 auto' }}>
      {Object.keys(wires).map((name) => (
        <path key={name} strokeLinecap="square" {...wireStyle(values, name)}
          d={wires[name].map(({ x1, y1, x2, y2 }) => `M${x1} ${y1}L${x2} ${y2}`).join('')} />
      ))}
      {dots.map(({ name, x, y }) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r="3.5" fill={wireStyle(values, name).stroke} />
      ))}
      {SWITCHES.map((name) => (
        <g key={name} transform={`translate(${switches[name]} 14)`}>
          <circle r="12" {...outline} {...fade} fill={values[name] ? CYAN : INK} />
          <text y="4" fontSize="13" textAnchor="middle" fill={values[name] ? INK : TEXT}>{name}</text>
          <Value values={values} name={name} x="16" y="4" />
        </g>
      ))}
      {gates.map((gate) => <Gate key={gate.name} gate={gate} values={values} />)}
      {gates.filter(({ light }) => light >= 0).map(({ name, light, x, y }) => (
        <Light key={name} name={name} number={light + 1} target={circuit.target[light]} x={x} y={y} values={values} />
      ))}
    </svg>
  );
}

export default CircuitDiagram;
