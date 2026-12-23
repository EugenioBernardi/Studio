import { makeRng } from './rng.js';
// Temporal-difference learning on a chain of 0.1 s states that runs from cue to reward. The cue itself always comes as a surprise.
// gains and losses scale learning from better- and worse-than-expected outcomes; surge is a drug-driven signal that no prediction can cancel (Redish 2004).
export const TD_STEP = 0.1, CUE_AT = 1;
export const longRunValue = ({ prob = 1, gains = 1, losses = 1 }) => prob * gains / (prob * gains + (1 - prob) * losses || 1);
export function simDopamine({ trials = 150, rate = 0.3, prob = 1, gains = 1, losses = 1, surge = 0, delay = 1, discount = 0.98, seed = 6 } = {}) {
  const rng = makeRng(seed), n = Math.round(delay / TD_STEP), V = new Float64Array(n), atCue = [], atReward = [], last = [];
  const error = (k, r) => { const d = (k < n - 1 ? discount * V[k + 1] : r) - V[k]; return k === n - 1 && surge && r ? Math.max(d + surge, surge) : d; };
  for (let i = 0; i < trials; i++) {
    const r = rng.u() < prob ? 1 : 0; atCue.push(discount * V[0]);
    for (let k = 0; k < n; k++) { const d = error(k, r); if (k === n - 1) atReward.push(d); V[k] += rate * (d > 0 ? gains : losses) * d; }
    last.push(V[n - 1]);
  }
  const time = Array.from({ length: n + 21 }, (_, i) => i * TD_STEP), start = Math.round(CUE_AT / TD_STEP);
  const trace = r => { const y = time.map(() => 0); y[start] = discount * V[0]; for (let k = 0; k < n; k++) y[start + k + 1] = error(k, r); return y; };
  return { V: Array.from(V), time, given: trace(1), omitted: trace(0), atCue, atReward, last, cue: discount * V[0], steps: n };
}
