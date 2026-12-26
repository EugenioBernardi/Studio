import { makeRng } from './rng.js';
import { spared, clamp, recorder } from './common.js';
// Task 2. Reach for a target; get knocked off course; then reach while a prism shifts the view.
// Feeling where the arm is takes 100 ms. The cerebellum runs a copy of the arm from the same motor command and so predicts it
// without that delay (a Smith predictor, after Miall et al. 1993). The delayed feeling only corrects what the copy did not foresee.
// Without the prediction the cortex steers on old news and overshoots again and again.
// Between reaches the climbing fibres carry the miss, which shifts the aim (the adaptation law of the atlas's Marr-Albus page).
export const DELAY = 0.1, REACHES = 40, PRISM_ON = 10, PRISM_OFF = 30, SHIFT = 15, TARGET = 20, KNOCK = 5, DUR = 1.4, RATE = 0.2, KEEP = 0.99, PUSH = 1600;
const KP = 50, KD = 14, LIMIT = 1500, B = 4; // pull and damping of the controller (1/s2, 1/s), the most the muscles give (degrees/s2), and the limb's own viscosity (1/s)
export function oneReach({ goal = TARGET, predict = 1, drive = 1, sense = 1, push = 0, dt = 0.002, dur = DUR } = {}) {
  const n = Math.round(dur / dt), lag = Math.round(DELAY / dt), x = new Float64Array(n + 1), v = new Float64Array(n + 1), cx = new Float64Array(n + 1), cv = new Float64Array(n + 1), force = new Float64Array(n + 1), surprise = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) {
    const o = k - lag, fx = o >= 0 ? sense * x[o] : 0, fv = o >= 0 ? sense * v[o] : 0, ex = o >= 0 ? sense * cx[o] : 0, ev = o >= 0 ? sense * cv[o] : 0;
    surprise[k] = fx - ex;
    const px = predict * (cx[k] + fx - ex + DELAY * (fv - ev)) + (1 - predict) * fx, pv = predict * (cv[k] + fv - ev) + (1 - predict) * fv;
    const f = force[k] = drive * clamp(KP * (goal - px) - KD * pv, -LIMIT, LIMIT), t = k * dt, jolt = t >= 0.45 && t < 0.51 ? push : 0;
    v[k + 1] = v[k] + dt * (f + jolt - B * v[k]); x[k + 1] = x[k] + dt * v[k + 1]; cv[k + 1] = cv[k] + dt * (f - B * cv[k]); cx[k + 1] = cx[k] + dt * cv[k + 1];
  }
  // tremor: size and rate of the swings in the last 0.6 s
  const from = n - Math.round(0.35 / dt), tail = x.slice(from), mean = tail.reduce((a, b) => a + b, 0) / tail.length, swing = Math.max(...tail) - Math.min(...tail);
  const turns = []; for (let k = lag; k < n; k++) if (v[k] * v[k + 1] < 0) turns.push(k * dt);
  return { x, v, force, surprise, dt, n, end: x[n], mean, swing, hz: turns.length > 2 ? (turns.length - 1) / 2 / (turns.at(-1) - turns[0]) : 0 };
}
export function runReach(brain = {}, { seed = 3, noise = 1 } = {}) {
  const s = k => spared(brain, k), rng = makeRng(seed);
  const nuclei = s('dcn') * s('vlp'), predict = s('cbx') * s('pn') * nuclei, drive = s('m1'), sense = s('vpl') * s('s1') * s('spl'), learn = RATE * s('io') * s('cbx') * s('pn');
  const reaches = [], errors = [], aims = []; let aim = 0;
  for (let n = 0; n < REACHES; n++) { const shift = n >= PRISM_ON && n < PRISM_OFF ? SHIFT : 0;
    const r = oneReach({ goal: TARGET + aim * nuclei + noise * rng.n(), predict, drive, sense, push: n === KNOCK ? PUSH : 0 }), miss = r.mean + shift - TARGET; // the prism moves the seen hand, not the hand
    reaches.push(r); errors.push(miss); aims.push(aim * nuclei); if (n !== KNOCK) aim = KEEP * aim - learn * miss; }
  const show = [0, KNOCK, PRISM_ON, PRISM_ON + 1, PRISM_ON + 3, PRISM_OFF - 1, PRISM_OFF, REACHES - 1], R = recorder(show.length * DUR, 50, ['m1', 'pn', 'cbx', 'dcn', 'vlp', 'io', 'vpl', 's1', 'spl']);
  const hand = new Float32Array(R.n), seen = new Float32Array(R.n), which = new Int16Array(R.n), per = Math.round(DUR * R.fps);
  for (let i = 0; i < R.n; i++) { const j = Math.min(show.length - 1, Math.floor(i / per)), idx = show[j], r = reaches[idx], t = (i - j * per) / R.fps, k = Math.min(r.n - 1, Math.round(t / r.dt)), o = Math.max(0, k - 50);
    const shift = idx >= PRISM_ON && idx < PRISM_OFF ? SHIFT : 0, f = Math.min(1, Math.abs(r.force[k]) / 900), move = Math.min(1, Math.abs(r.v[k]) / 90), felt = Math.min(1, Math.abs(r.v[o]) / 90), late = t > DUR - 0.35 ? Math.min(1, Math.abs(errors[idx]) / 12) : 0;
    hand[i] = r.x[k]; seen[i] = r.x[k] + shift; which[i] = idx;
    R.put(i, { m1: (0.12 + 0.88 * f) * drive, pn: (0.12 + 0.88 * f) * drive * s('pn'), cbx: (0.2 + 0.8 * move) * s('cbx') * s('pn'), dcn: (0.2 + 0.8 * f) * s('dcn') * s('cbx'), vlp: (0.15 + 0.85 * f) * nuclei * s('cbx'),
      io: (0.06 + 0.94 * Math.max(late, Math.min(1, Math.abs(r.surprise[k]) / 8))) * s('io'), vpl: (0.1 + 0.9 * felt) * s('vpl'), s1: (0.1 + 0.9 * felt) * s('vpl') * s('s1'), spl: (0.15 + 0.7 * felt) * sense }); }
  const avg = (a, b) => errors.slice(a, b).reduce((p, q) => p + q, 0) / (b - a), first = reaches[0], knocked = reaches[KNOCK];
  const metrics = { swing: first.swing, hz: first.swing > 1 ? first.hz : 0, before: avg(0, KNOCK), knocked: knocked.end - avg(0, KNOCK) - TARGET, prism: errors[PRISM_ON], late: avg(PRISM_OFF - 5, PRISM_OFF), after: errors[PRISM_OFF] };
  const TEXT = { 0: ['A straight reach', 'Motor cortex sends the command; the pons passes a copy to the cerebellum, which predicts the arm before it can be felt.'], [KNOCK]: ['A knock on the arm', 'Nothing could foresee this. The feeling of the arm arrives 100 ms late, disagrees with the prediction, and corrects it.'],
    [PRISM_ON]: ['A prism shifts the view', 'The hand is seen beside the target. The olive signals the miss.'], [PRISM_ON + 1]: ['Second reach with the prism', 'Each miss moves the next aim by a fraction of the error.'], [PRISM_ON + 3]: ['Fourth reach with the prism', 'Same process, smaller misses if learning works.'],
    [PRISM_OFF - 1]: ['Twentieth reach with the prism', 'What has been learned by now is the shift in aim.'], [PRISM_OFF]: ['The prism comes off', 'Any learned shift is still in place and now shows as a miss to the other side.'], [REACHES - 1]: ['Ten reaches later', 'The same rule unlearns the shift.'] };
  return { ...R, view: { hand, seen, which, errors, show, target: TARGET, prism: [PRISM_ON, PRISM_OFF], shift: SHIFT, per },
    plot: { title: 'Miss at the end of each reach', unit: 'degrees', trials: errors, band: [PRISM_ON, PRISM_OFF], bandLabel: 'prism on', at: show.map((idx, j) => [j * DUR, idx]) }, metrics,
    phases: show.map((idx, j) => ({ t: j * DUR, title: TEXT[idx][0], text: TEXT[idx][1] })),
    outcome: `${drive < 0.05 ? 'No movement' : metrics.swing > 2.5 ? `Hand swings ${metrics.swing.toFixed(0)}° around the target at ${metrics.hz.toFixed(1)} Hz` : 'Hand settles on the target'}. Prism miss ${metrics.prism.toFixed(0)}° at first, ${metrics.late.toFixed(0)}° after 20 reaches` };
}
