import { makeRng } from './rng.js';
// Working memory as a bump of activity on a ring of 120 directions (3 degrees apart). Excitation reaches neighbours, inhibition reaches everyone.
// NMDA receptors on pyramidal cells carry the excitation, those on interneurons recruit the inhibition.
const DIRS = 120, STEP = 3, REACH = 18, EXC = 0.06, INH = 0.0175, LEVEL = 0.5, SLOW = 0.1;
const cdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? 1 - q : q; };
const support = (width, lossE, lossI) => EXC * (1 - lossE) * REACH * Math.sqrt(2 * Math.PI) * (cdf(width / REACH) - 0.5) - INH * (1 - lossI) * width; // drive at the edge of a bump of this width
export const bumpWidth = ({ lossE = 0, lossI = 0 } = {}) => { // the stable width solves support = LEVEL (Amari 1977); null if no memory can be held
  for (let w = 360; w > 1; w -= 0.05) if (support(w, lossE, lossI) >= LEVEL) return w; return null; };
export function simNmda({ lossE = 0, lossI = 0, noise = 0.1, distractor = 0, delay = 3, trials = 20, seed = 4 } = {}) {
  const rng = makeRng(seed), dt = 0.01, steps = Math.round((0.75 + delay) / dt), gap = (i, j) => { const d = Math.abs(i - j) * STEP; return Math.min(d, 360 - d); };
  const W = new Float64Array(DIRS), K = new Float64Array(DIRS); let ks = 0;
  for (let d = 0; d < DIRS; d++) { W[d] = STEP * (EXC * (1 - lossE) * Math.exp(-(gap(0, d) ** 2) / (2 * REACH ** 2)) - INH * (1 - lossI)); K[d] = Math.exp(-(gap(0, d) ** 2) / (2 * 12 ** 2)); ks += K[d] ** 2; }
  const cueAt = 60, otherAt = 85, recall = []; let map = null, last = null;
  for (let k = 0; k < trials; k++) {
    const u = new Float64Array(DIRS).fill(-1), f = new Float64Array(DIRS), rows = [];
    for (let s = 0; s < steps; s++) {
      const t = s * dt, cue = t >= 0.25 && t < 0.75, other = distractor && t >= 0.75 + delay / 2 && t < 1.05 + delay / 2, white = Array.from({ length: DIRS }, () => rng.n());
      let total = 0; const on = []; // cells firing below 1e-4 are skipped for speed
      for (let i = 0; i < DIRS; i++) { f[i] = 1 / (1 + Math.exp(-(u[i] - LEVEL) / 0.05)); if (f[i] > 1e-4) on.push(i); total += f[i]; }
      if (!k && s % 5 === 0) rows.push(Array.from(f));
      for (let i = 0; i < DIRS; i++) { let r = 0; for (const j of on) r += W[Math.abs(i - j)] * f[j]; let z = 0; for (let d = -8; d <= 8; d++) z += K[Math.abs(d)] * white[(i + d + DIRS) % DIRS];
        const inp = (cue ? 2 * K[Math.abs(i - cueAt)] : 0) + (other ? distractor * K[Math.abs(i - otherAt)] : 0); u[i] += dt / SLOW * (-u[i] + r + inp) + noise * Math.sqrt(dt / SLOW) * z / Math.sqrt(ks); }
    }
    let c = 0, q = 0, n = 0; for (let i = 0; i < DIRS; i++) { const v = f[i], a = (i - cueAt) * STEP * Math.PI / 180; c += v * Math.cos(a); q += v * Math.sin(a); n += v; }
    recall.push(n < 2 ? null : Math.atan2(q, c) * 180 / Math.PI); if (!k) { map = rows; last = { f: Array.from(f), width: n * STEP }; }
  }
  const ok = recall.filter(v => v !== null && Number.isFinite(v)), rms = Math.sqrt(ok.reduce((a, b) => a + b * b, 0) / (ok.length || 1));
  return { map, final: last.f, width: last.width, recall, held: ok.length / trials, rms, bias: ok.reduce((a, b) => a + b, 0) / (ok.length || 1) };
}
