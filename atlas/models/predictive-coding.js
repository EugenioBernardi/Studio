import { makeRng } from './rng.js';
// One level of predictive coding. Each place in a row has an estimate mu, an error unit for the senses and one for the expectation.
// The estimate moves until the two errors, each weighted by its trust (precision), balance.
export const PLACES = 61, CRITERION = 0.5;
const bump = (i, at) => Math.exp(-((i - at) ** 2) / (2 * 4 ** 2));
const upper = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), q = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? q : 1 - q; };
export const expectationShare = ({ prior = 1, senses = 4 }) => prior / (prior + senses); // weight of the expectation in the settled percept
export const chanceSeen = (stimulus, { prior = 1, senses = 4, noise = 0.2 }) => { const w = expectationShare({ prior, senses }); return upper((CRITERION - w - (1 - w) * stimulus) / Math.max(1e-9, (1 - w) * noise)); };
export function simPredictive({ prior = 1, senses = 4, noise = 0.2, stimulus = 1, shift = 0, trials = 2000, seed = 8 } = {}) {
  const rng = makeRng(seed), at = 30, expected = [], input = [], mu = [], dt = 0.005, T = 400, time = [], sensory = [], top = [];
  for (let i = 0; i < PLACES; i++) { expected.push(bump(i, at)); input.push(stimulus * bump(i, at + shift) + noise * rng.n()); mu.push(expected[i]); }
  for (let s = 0; s <= T; s++) {
    let a = 0, b = 0; for (let i = 0; i < PLACES; i++) { const es = senses * (input[i] - mu[i]), ep = prior * (mu[i] - expected[i]); a += Math.abs(es); b += Math.abs(ep); mu[i] += dt * (es - ep); }
    time.push(s * dt); sensory.push(a / PLACES); top.push(b / PLACES);
  }
  const w = expectationShare({ prior, senses }); const here = stimulus * bump(at, at + shift); let seen = 0, blank = 0;
  for (let k = 0; k < trials; k++) { if (w + (1 - w) * (here + noise * rng.n()) > CRITERION) seen++; if (w + (1 - w) * noise * rng.n() > CRITERION) blank++; }
  return { expected, input, percept: mu, exact: input.map((v, i) => w * expected[i] + (1 - w) * v), time, sensory, top, share: w, here, seen: seen / trials, blank: blank / trials };
}
