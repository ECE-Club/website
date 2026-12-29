import { LINE, NAVY } from '../theme';

// One large circuit behind the whole page: a resistor and a capacitor side by side, driven by a current source.
// The source is an NMOS current mirror. M1 and its resistor set the current, and M2 copies it.
// It is drawn from ground up and then turned over, which puts the transistors at the lower right, clear of the title.
// The lines are fainter than the page's own trace, and fainter still on phones, where text covers all of them.
const FAINT = '#1e3866';
const FAINTEST = '#1a315d';
const [GROUND, BUS, POWER] = [30, 170, 370];

// An NMOS with its source on ground. Its gate faces one way (1) or the other (-1).
const nmos = (x, side) => `M${x} ${GROUND}V74H${x + 18 * side}V102H${x}M${x + 26 * side} 72V104`;
const resistor = (x, top) => `M${x} ${top}V244l7 4-14 7 14 7-14 7 14 7-7 4V${POWER}`;
const capacitor = (x, top) => `M${x} ${top}V265M${x - 14} 265h28M${x - 14} 273h28M${x} 273V${POWER}`;

const wires = [
  `M0 ${POWER}H600M0 ${GROUND}H600`,
  nmos(110, 1), nmos(250, -1), 'M136 88H224M180 88V130H110',
  resistor(110, 102), `M250 102V${BUS}H500`, resistor(370, BUS), capacitor(500, BUS),
].join('');
const joints = [
  [110, GROUND], [250, GROUND], [180, 88], [110, 130], [370, BUS], [110, POWER], [370, POWER], [500, POWER],
];

const tile = (colour) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'><g transform='rotate(180 300 200)'>
<g fill='none' stroke='${colour}' stroke-width='1.4' stroke-linejoin='round'><path d='${wires}'/></g>
<g fill='${colour}'>${joints.map(([x, y]) => `<circle cx='${x}' cy='${y}' r='3.5'/>`).join('')}</g></g></svg>`)}")`;

const circuitBackground = {
  backgroundImage: { xs: tile(FAINTEST), md: tile(FAINT) },
  backgroundPosition: 'center top',
  backgroundSize: { xs: '780px 520px', md: '1290px 860px' },
};

// A page's title sits in a solid block, which its trace starts from.
export const chip = { bgcolor: NAVY, border: `2px solid ${LINE}`, borderRadius: '4px', p: { xs: 2.5, md: 4 } };

export default circuitBackground;
