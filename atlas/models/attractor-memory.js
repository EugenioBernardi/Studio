import { makeRng } from './rng.js';
// Hopfield (1982): Hebbian storage, asynchronous recall, optional loss of synapses.
export const SIDE = 20;
export function basePatterns() { // four balanced, nearly orthogonal pictures
  const make = f => Int8Array.from({ length: SIDE * SIDE }, (_, i) => f(i % SIDE, Math.floor(i / SIDE)) ? 1 : -1);
  return [
    make((x, y) => (x - 9.5) ** 2 + (y - 9.5) ** 2 < 64),
    make(x => x % 10 < 5),
    make((x, y) => (x < 10) !== (y < 10)),
    make((x, y) => (x + y) % 10 < 5),
  ];
}

export function simHopfield({ P = 8, noise = 0.25, loss = 0, target = 0, seed = 7, sweeps = 8 } = {}) {
  const N = SIDE * SIDE, rng = makeRng(seed), pats = basePatterns().slice(0, P);
  while (pats.length < P) pats.push(Int8Array.from({ length: N }, () => rng.u() < 0.5 ? 1 : -1));
  const W = new Float32Array(N * N);
  for (const p of pats) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) W[i * N + j] += p[i] * p[j] / N;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i === j || rng.u() < loss) W[i * N + j] = 0;
  const goal = pats[Math.min(target, P - 1)], order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rng.u() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const s = Int8Array.from(goal); const flips = Math.round(noise * N);
  for (let i = 0; i < flips; i++) s[order[i]] *= -1;
  const cue = Array.from(s);
  const overlaps = () => pats.map(p => { let m = 0; for (let i = 0; i < N; i++) m += p[i] * s[i]; return m / N; });
  const time = [0], trace = [overlaps()];
  for (let k = 0; k < sweeps * N; k++) {
    const i = Math.floor(rng.u() * N); let h = 0;
    for (let j = 0; j < N; j++) h += W[i * N + j] * s[j];
    if (h !== 0) s[i] = h > 0 ? 1 : -1;
    if ((k + 1) % 40 === 0) { time.push((k + 1) / N); trace.push(overlaps()); }
  }
  const last = trace[trace.length - 1], idx = Math.min(target, P - 1);
  return { goal: Array.from(goal), cue, state: Array.from(s), time, trace, overlap: last[idx], startOverlap: trace[0][idx],
    otherBest: P > 1 ? Math.max(...last.filter((_, i) => i !== idx).map(Math.abs)) : 0, load: P / N };
}
