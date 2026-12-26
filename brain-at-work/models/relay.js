import { makeRng } from './rng.js';
import { spared, clamp, relu, recorder } from './common.js';
// Task 3. A touch on the hand, at several strengths. Which ones are felt?
// Two things happen. The thalamus relays the touch to the cortex, where the first response grows smoothly with its strength.
// Then a loop of parietal and prefrontal cortex either catches fire or does not: its recurrent excitation makes it all-or-none and
// keeps it alight after the touch has ended (the ignition of a global workspace, after Dehaene and Changeux 2011).
// The reticular nucleus is the thalamus's own inhibitory shell, and the intralaminar nuclei set how excitable the cortex is.
const dt = 0.005, TOUCH = 0.1, TRIAL = 2.4, REPEATS = 8;
export const STRENGTHS = [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1];
// The workspace unit is bistable: it answers its total input through a steep curve, so below a threshold it falls back to silence
// and above it the recurrent term J*w holds it up on its own. That is what makes the response all-or-none and self-sustaining.
const P = { tauFast: 0.02, tauMid: 0.05, tauSlow: 0.11, relay: 2.6, trn: 1.1, s1: 0.45, s2: 0.75, up: 1.0, back: 0.35, J: 1.4, theta: 0.45, steep: 11, need: 0.4 };
// one trial; returns the peak of the first cortical response and whether the loop ignited
export function oneTouch({ strength = 1, arousal = 1, relay = 1, gate = 1, cortex = 1, loop = 1, feedback = 1, rng = null, noise = 0.1, trace = null } = {}) {
  let vpl = 0, trn = 0.25, s1 = 0, s2 = 0, work = 0, peak = 0, onset = null;
  const n = Math.round(TRIAL / dt), start = Math.round(0.4 / dt), stop = start + Math.round(TOUCH / dt), sig = v => 1 / (1 + Math.exp(-P.steep * v));
  for (let k = 0; k < n; k++) {
    const touch = k >= start && k < stop ? strength : 0, jitter = rng ? noise * rng.n() : 0;
    const drive = relay * relu(P.relay * touch - P.trn * gate * trn + P.back * work * feedback);
    vpl += dt / P.tauFast * (drive - vpl); trn += dt / P.tauFast * (clamp(0.25 + vpl + 0.4 * s1 * cortex) - trn);
    s1 += dt / P.tauFast * (cortex * P.s1 * vpl - s1); s2 += dt / P.tauMid * (cortex * P.s2 * s1 + P.back * work * feedback - s2);
    const inp = P.up * loop * (0.5 * s1 + s2) * cortex + jitter;
    work += dt / P.tauSlow * (-work + sig(arousal * (P.J * work + inp) - P.theta));
    if (k >= start) { peak = Math.max(peak, s1); if (work > P.need && onset === null) onset = (k - start) * dt; }
    if (trace) trace.push({ vpl, trn, s1, s2, work, touch });
  }
  const felt = work > P.need;
  return { peak, work, felt, onset, hold: work };
}
export function runRelay(brain = {}, { seed = 11, distract = true } = {}) {
  const s = k => spared(brain, k), rng = makeRng(seed);
  const set = { relay: s('vpl'), gate: s('trn'), cortex: s('s1') * (0.35 + 0.65 * s('s2')), loop: 0.5 * (s('ipl') + s('dlpfc')), feedback: s('pul'), arousal: 0.55 + 0.45 * s('cl') };
  const curve = STRENGTHS.map(strength => { let felt = 0, peak = 0; for (let r = 0; r < REPEATS; r++) { const o = oneTouch({ ...set, strength, rng }); felt += o.felt ? 1 : 0; peak += o.peak; }
    return { strength, felt: felt / REPEATS, peak: peak / REPEATS }; });
  const show = [0.35, 0.8], R = recorder(show.length * TRIAL, 1 / dt / 4, ['vpl', 'trn', 's1', 's2', 'ipl', 'dlpfc', 'pul', 'cl', 'act']);
  const wave = { s1: new Float32Array(R.n), work: new Float32Array(R.n), touch: new Float32Array(R.n) };
  show.forEach((strength, j) => { const tr = []; oneTouch({ ...set, strength, rng }); const o = oneTouch({ ...set, strength, rng, trace: tr });
    for (let i = 0; i < Math.round(TRIAL * R.fps); i++) { const at = j * Math.round(TRIAL * R.fps) + i, q = tr[Math.min(tr.length - 1, i * 4)]; if (at >= R.n) break;
      wave.s1[at] = q.s1; wave.work[at] = q.work; wave.touch[at] = q.touch;
      R.put(at, { vpl: q.vpl, trn: 0.8 * q.trn * s('trn'), s1: q.s1, s2: q.s2, act: 0.8 * q.s2, ipl: q.work * s('ipl'), dlpfc: q.work * s('dlpfc'), pul: (0.1 + 0.7 * q.work) * s('pul'), cl: set.arousal * (0.35 + 0.5 * q.work) * s('cl') }); } });
  const half = curve.find(c => c.felt >= 0.5), top = curve.at(-1);
  const metrics = { threshold: half ? half.strength : null, feltAtTop: top.felt, peakAtTop: top.peak, weakFelt: curve.find(c => c.strength === 0.35).felt, falseAlarm: curve[0].felt,
    linear: Math.max(...curve.map(c => c.peak)) > 0.05 ? corr(curve.map(c => c.strength), curve.map(c => c.peak)) : 0 };
  return { ...R, view: { curve, wave, show, trial: TRIAL, need: P.need }, speed: 0.35,
    plot: { title: 'First cortical response and what is felt', curve, x: 'Touch strength' }, metrics,
    phases: show.map((strength, j) => ({ t: j * TRIAL, title: strength < 0.5 ? 'A weak touch' : 'A firm touch',
      text: strength < 0.5 ? 'The thalamus relays it and the somatosensory cortex answers. The parietal and prefrontal loop stirs and dies back: not felt.' : 'The same path, a larger answer, and this time the loop catches: activity spreads and stays up long after the touch ended.' })),
    outcome: metrics.peakAtTop < 0.05 ? 'Nothing reaches the cortex' : `Felt at ${Math.round(100 * metrics.feltAtTop)}% of firm touches and ${Math.round(100 * metrics.weakFelt)}% of weak ones; threshold ${metrics.threshold ?? 'never reached'}` };
}
function corr(a, b) { const m = x => x.reduce((p, q) => p + q, 0) / x.length, ma = m(a), mb = m(b);
  let n = 0, da = 0, db = 0; for (let i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return n / Math.sqrt(da * db || 1); }
