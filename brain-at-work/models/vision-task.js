import V from './from-simulators/vision.js';
import { spared, recorder } from './common.js';
// Task 7. A shape drifts across the visual field. What is it, and which way is it going?
// This runs the repository's own visual model unchanged: retina with centre-surround, magnocellular and parvocellular relay,
// oriented simple cells, complex cells that pool over phase, second-order cells for corners and curvature, a naming layer,
// and beside them the motion energy filters of Adelson and Bergen (1985) feeding direction-selective MT cells.
// Lesions scale the signal leaving a stage, so a stage lost takes with it everything computed downstream of it and nothing else.
const { pipeline, drawShape, retina, lgn, v1simple, v1complex, v2, features, oriStats, classify, motionSequence, motionEnergy, mt, v3, DEC, NC, NORI } = V;
export const SHAPES = ['square', 'triangle', 'circle'], DIRS = [0, Math.PI / 2];
// Nothing in the retina, V1, V2 or the motion filters depends on where the damage is: a lesion only scales what leaves a stage.
// So the expensive convolutions are run once per picture and kept, and each lesion is then a few multiplications on the result.
const SEEN = new Map();
function sense(kind, dir, opt) {
  const key = `${kind}|${dir}|${JSON.stringify(opt)}`; if (SEEN.has(key)) return SEEN.get(key);
  const o = { size: 0.52, rot: kind === 'triangle' ? 0.2 : 0, ...opt };
  const img = drawShape(kind, o), R = retina(img), L = lgn(R), S = v1simple(L), C = v1complex(S, { pw: 2 });
  const Vm = v2(C), raw = { ...features(Vm), ...pick(oriStats(C)) };
  const { E, Emap } = motionEnergy(motionSequence(kind, o, { type: 'translate', dir, speed: 0.5 }));
  const got = { img, C, Vm, raw, E, Emap }; SEEN.set(key, got); return got;
}
const scale = (f, k) => ({ corner60: f.corner60 * k, corner90: f.corner90 * k, curv: f.curv * k, edge: f.edge, entropy: 1 - (1 - f.entropy) * k, peaks: f.peaks });
export function oneSight(kind, dir, brain = {}, opt = {}) {
  const s = k => spared(brain, k), relay = s('lgn'), early = relay * s('v1'), ventral = early * s('v2') * s('v4'), name = ventral * s('lo'), dorsal = early * s('mt');
  const { img, C, Vm, raw, E, Emap } = sense(kind, dir, opt), seen = scale(raw, ventral);
  const out = name > 0.25 ? classify(scale(raw, name)) : { label: null, state: [0, 0, 0], drives: [0, 0, 0], margin: 0 };
  const Edim = E.map(e => [e[0] * dorsal, e[1] * dorsal]), M = mt(Edim), third = v3(Edim, M);
  const err = dorsal > 0.25 && M.total > 1e-6 ? angle(M.dir - norm(dir)) : null;
  return { img, C, Vm, Emap, label: out.label, margin: out.margin, state: out.state, raw, seen, dir: M.dir, coherence: M.coherence, total: M.total, err, consistency: third.consistency,
    stage: { relay, early, ventral, name, dorsal } };
}
export function runVision(brain = {}, { seed = 17 } = {}) {
  const s = k => spared(brain, k), trials = [];
  SHAPES.forEach(kind => DIRS.forEach(dir => trials.push({ kind, dir, ...oneSight(kind, dir, brain) })));
  const named = trials.filter(t => t.label !== null), right = named.filter(t => t.label === t.kind);
  const moving = trials.filter(t => t.err !== null);
  const show = [0, 2, 4], DUR = 1.9, R = recorder(show.length * DUR, 50, ['lgn', 'v1', 'v2', 'v4', 'lo', 'mt', 'ips', 'pul']);
  const panel = [], mark = new Int16Array(R.n);
  for (let i = 0; i < R.n; i++) { const j = Math.min(show.length - 1, Math.floor(i / (DUR * R.fps))), tr = trials[show[j]], t = i / R.fps - j * DUR, step = Math.min(1, t / 1.3);
    const on = t > 0.12, ramp = on ? Math.min(1, (t - 0.12) / 0.18) : 0, late = Math.min(1, Math.max(0, (t - 0.45) / 0.3));
    panel.push({ trial: show[j], step, label: t > 0.75 ? tr.label : null });
    mark[i] = show[j];
    R.put(i, { lgn: ramp * 0.9 * tr.stage.relay, v1: ramp * 0.85 * tr.stage.early, v2: ramp * (0.3 + 0.55 * late) * tr.stage.ventral, v4: ramp * (0.25 + 0.6 * late) * tr.stage.ventral,
      lo: ramp * late * (tr.label ? 0.35 + 0.6 * Math.min(1, tr.margin * 3) : 0.1) * tr.stage.name, mt: ramp * (0.3 + 0.6 * Math.min(1, tr.coherence * 1.6)) * tr.stage.dorsal,
      ips: ramp * late * 0.5 * tr.stage.dorsal * s('ips'), pul: ramp * 0.35 * s('pul') }); }
  const metrics = { named: named.length, correct: right.length, accuracy: trials.length ? right.length / trials.length : 0,
    margin: named.length ? mean(named.map(t => t.margin)) : 0, dirError: moving.length ? mean(moving.map(t => Math.abs(t.err) * 180 / Math.PI)) : null,
    coherence: moving.length ? mean(moving.map(t => t.coherence)) : 0, byShape: Object.fromEntries(SHAPES.map(k => [k, trials.filter(t => t.kind === k && t.label === k).length / DIRS.length])) };
  return { ...R, view: { trials, show, panel, mark, dur: DUR, shapes: SHAPES, dirs: DIRS }, speed: 0.6,
    plot: { title: 'How far off the direction was, picture by picture', unit: 'degrees', trials: trials.map(t => t.err === null ? null : Math.abs(t.err) * 180 / Math.PI), mark: trials.map(t => ({ right: t.label === t.kind, label: t.label, kind: t.kind })) }, metrics,
    phases: show.map((idx, j) => ({ t: j * DUR, title: `A ${trials[idx].kind} moving ${compass(trials[idx].dir)}`,
      text: j === 0 ? 'The same image goes two ways at once: along the ventral stream, where corners and curvature are measured and the shape is named, and along the dorsal stream, where motion energy filters recover the direction.'
        : j === 1 ? 'Corner energy at 60 degrees now dominates. The naming layer settles on the answer by mutual inhibition, not by a lookup.'
        : 'No corners at all, and orientation energy spread evenly around the clock: that is what the naming layer reads as a circle.' })),
    outcome: metrics.named === 0 ? `Nothing can be named${metrics.dirError === null ? ' and no motion is seen' : `, but direction is still read to ${metrics.dirError.toFixed(0)}°`}`
      : `${metrics.correct} of ${trials.length} shapes named correctly; direction ${metrics.dirError === null ? 'not seen at all' : `off by ${metrics.dirError.toFixed(0)}° on average`}` };
}
const pick = st => ({ entropy: st.entropy, peaks: st.peaks });
const norm = a => (a + 2 * Math.PI) % (2 * Math.PI);
const angle = a => { let x = (a + Math.PI) % (2 * Math.PI); if (x < 0) x += 2 * Math.PI; return x - Math.PI; };
const mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
const compass = d => ['to the right', 'upward'][DIRS.indexOf(d)] ?? 'across';
