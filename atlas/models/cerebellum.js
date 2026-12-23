import { makeRng } from './rng.js';
// Marr-Albus learning in a prism-throwing task. Mossy fibres are tuned to target direction, each granule cell mixes four of them,
// Golgi inhibition lets only the most excited fraction fire, and climbing fibres report the error that changes the synapses.
const PRISM_ON = 20, PRISM_OFF = 80, THROWS = 120, KEEP = 0.99; // KEEP: share of learning retained from one throw to the next
export const adaptationExact = ({ rate = 0.12, climbing = 0, purkinje = 0, shift = 20 } = {}) => { // error on every throw, without motor noise
  const b = rate * (1 - climbing) * (1 - purkinje), out = []; let x = 0;
  for (let n = 0; n < THROWS; n++) { const e = (n >= PRISM_ON && n < PRISM_OFF ? shift : 0) - x; out.push(e); x = KEEP * x + b * e; } return out;
};
export function simCerebellum({ rate = 0.12, climbing = 0, purkinje = 0, sparse = 0.05, noise = 1.5, shift = 20, cells = 4000, seed = 2 } = {}) {
  const rng = makeRng(seed), F = 25, from = new Int32Array(cells * 4), mix = new Float64Array(cells * 4), k = Math.max(1, Math.round(sparse * cells)), w = new Float64Array(cells);
  for (let i = 0; i < cells * 4; i++) { from[i] = Math.floor(rng.u() * F); mix[i] = 0.5 + rng.u(); }
  const code = deg => { // indices of the active granule cells
    const m = Array.from({ length: F }, (_, j) => Math.exp(-((deg - (j * 10 - 120)) ** 2) / (2 * 25 ** 2))), s = new Float64Array(cells);
    for (let i = 0; i < cells * 4; i++) s[i >> 2] += mix[i] * m[from[i]];
    const cut = Float64Array.from(s).sort()[cells - k], out = []; for (let i = 0; i < cells && out.length < k; i++) if (s[i] >= cut) out.push(i); return out;
  };
  const read = set => { let x = 0; for (const i of set) x += w[i]; return (1 - purkinje) * x / Math.sqrt(k); };
  const target = code(0), errors = [], turn = []; let learned = 0;
  const dirs = Array.from({ length: 37 }, (_, i) => i * 5 - 90);
  for (let n = 0; n < THROWS; n++) {
    if (n === PRISM_OFF) { learned = read(target); for (const d of dirs) turn.push(read(code(d))); }
    const e = (n >= PRISM_ON && n < PRISM_OFF ? shift : 0) - read(target) + noise * rng.n(); errors.push(e);
    for (let i = 0; i < cells; i++) w[i] *= KEEP; const step = rate * (1 - climbing) * e / Math.sqrt(k); for (const i of target) w[i] += step;
  }
  const mean = (a, b) => errors.slice(a, b).reduce((p, q) => p + q, 0) / (b - a);
  return { errors, dirs, turn, learned, late: mean(70, 80), after: errors[PRISM_OFF], spread: turn[dirs.indexOf(30)] / (learned || 1), on: PRISM_ON, off: PRISM_OFF };
}
