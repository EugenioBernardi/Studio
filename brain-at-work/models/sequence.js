import BG from './from-simulators/basal-ganglia.js';
import { spared, dopamineOf, recorder } from './common.js';
// Task 1. Press five keys in a learned order.
// The basal ganglia circuit is the earlier simulator, unchanged: competing motor plans, direct, indirect and hyperdirect paths, thalamic loop.
// Added here: a sequencing layer in the supplementary motor areas. It holds the order, sets one goal at a time,
// and moves on only when it senses that a movement was released. Nothing else tells the circuit when to move.
export const ORDER = [2, 0, 3, 1, 2], HOLD = 0.08, PRESS = 0.45, HEALTHY_DA = 0.6;
export function runSequence(brain = {}, { dbs = false, cued = false, dur = 8, seed = 7 } = {}) {
  const s = k => spared(brain, k), d = BG.defaults(), memory = cued ? 1 : s('sma');
  const S = BG.create({ seed, DA: HEALTHY_DA * dopamineOf(brain), dbs: dbs ? 1 : 0,
    wD1Gpi: d.wD1Gpi * s('put'), wD2Gpe: d.wD2Gpe * s('put'), wGpeStn: d.wGpeStn * s('gpe'), wGpeGpi: d.wGpeGpi * s('gpe'),
    wStnGpi: d.wStnGpi * s('stn'), wStnGpe: d.wStnGpe * s('stn'), wGpiTh: d.wGpiTh * s('gpi'), wThCtx: d.wThCtx * s('vla'), ctxKloop: d.ctxKloop * s('vla'),
    restFluct: d.restFluct * s('m1'), goalCtx: d.goalCtx * s('m1'), goalSpec: d.goalSpec * s('m1'), extCtx: d.extCtx * s('m1') });
  if (s('m1') < 1) { S.P.wThCtx *= s('m1'); S.P.ctxKloop *= s('m1'); }
  for (let p = 0; p < S.nCh; p++) for (let g = 0; g < S.P.nGoal; g++) S.W[p][g] = p === g ? 1.3 : 0.08; // each key already learned
  const R = recorder(dur, 50, ['sma', 'm1', 'put', 'gpe', 'gpi', 'stn', 'vla', 'snc']), every = Math.round(1 / R.fps / S.P.dt), rest = 0.6;
  const plans = [0, 1, 2, 3].map(() => new Float32Array(R.n)), gates = [0, 1, 2, 3].map(() => new Float32Array(R.n)), beta = new Float32Array(R.n), wanted = new Int8Array(R.n).fill(-1);
  const presses = []; let step = -1, phase = 'rest', since = 0, held = [0, 0, 0, 0], down = -1;
  const mean = nm => { let a = 0; for (let c = 0; c < S.nCh; c++) a += S.pops[nm + c].act; return a / S.nCh; };
  const top = nm => { let a = 0; for (let c = 0; c < S.nCh; c++) a = Math.max(a, S.pops[nm + c].act); return a; };
  const steps = Math.round(dur / S.P.dt);
  for (let k = 0; k <= steps; k++) {
    if (k % every === 0) { const i = k / every; if (i < R.n) {
      R.put(i, { sma: phase === 'go' ? 0.85 * s('sma') : 0.12 * s('sma'), m1: 1.1 * top('ctx') * s('m1'), put: top('d1') * s('put'), gpe: mean('gpe') * s('gpe'), gpi: mean('gpi') * s('gpi'),
        stn: 1.2 * mean('stn') * s('stn') * (dbs ? 0.4 : 1), vla: 1.2 * top('thal') * s('vla'), snc: 0.6 * dopamineOf(brain) });
      for (let c = 0; c < 4; c++) { plans[c][i] = S.pops['ctx' + c].mf; gates[c][i] = S.pops['gpi' + c].act; } beta[i] = S.betaSm; wanted[i] = phase === 'go' ? ORDER[step] : -1; } }
    const t = k * S.P.dt;
    if (phase === 'rest' && t >= rest && step < 0) { step = 0; phase = 'go'; since = t; BG.setGoal(S, ORDER[0], memory > 0.5); }
    BG.step(S);
    for (let c = 0; c < 4; c++) { held[c] = S.pops['ctx' + c].mf > PRESS ? held[c] + S.P.dt : 0;
      if (held[c] >= HOLD && down !== c) { down = c; presses.push({ t, key: c, goal: phase === 'go' ? ORDER[step] : -1, wait: phase === 'go' ? t - since : null });
        if (phase === 'go') { BG.clearGoals(S); phase = 'let go'; } } }
    if (down >= 0 && S.pops['ctx' + down].mf < 0.25) { down = -1; if (phase === 'let go') { step++; if (step < ORDER.length) { phase = 'go'; since = t; BG.setGoal(S, ORDER[step], memory > 0.5); } else phase = 'done'; } }
  }
  const correct = presses.filter(p => p.key === p.goal).length, stray = presses.length - correct, waits = presses.filter(p => p.wait !== null).map(p => p.wait);
  const metrics = { correct, stray, finish: phase === 'done' || step >= ORDER.length ? presses.at(-1).t - rest : null, wait: waits.length ? waits.reduce((a, b) => a + b) / waits.length : null, beta: beta.slice(R.n >> 1).reduce((a, b) => a + b, 0) / (R.n - (R.n >> 1)) };
  return { ...R, view: { plans, gates, presses, wanted, order: ORDER }, plot: { unit: 'pallidal firing, relative', title: 'Pallidal brake on each key', series: gates.map((g, c) => ({ name: `Key ${c + 1}`, y: g })), marks: presses.map(p => p.t) }, metrics,
    phases: [{ t: 0, title: 'Rest', text: 'All four plans idle. The internal pallidum fires steadily and holds the motor thalamus down.' }, { t: rest, title: 'Sequence', text: 'The supplementary motor areas set one goal at a time. Watch the brake on that key drop, then the plan take hold.' }],
    outcome: `${correct} of ${ORDER.length} keys pressed in order${stray ? `, ${stray} unwanted` : ''}` };
}
