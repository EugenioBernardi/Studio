import AM from './from-simulators/amygdala.js';
import { spared, recorder } from './common.js';
// Task 5. A tone predicts a shock, then stops predicting it.
// The circuit is the earlier amygdala simulator, unchanged. Lesions silence its populations after every step.
// The simulator reaches its validated freezing after 14 paired trials and loses it over 24 unpaired ones, so the plan uses those numbers.
const T = (cue, paired, here, tag) => ({ cue, paired, here, tag });
export const PLAN = [T('tone', 0, 1, 'before'), T('other', 0, 1),
  ...Array.from({ length: 14 }, (_, i) => [T('tone', 1, 1), T('other', 0, 1, i === 13 ? 'other' : null)]).flat(),
  T('tone', 0, 1, 'learned'), ...Array.from({ length: 23 }, () => T('tone', 0, 1)), T('tone', 0, 1, 'safe'), T('tone', 0, 0, 'elsewhere')];
const CS = 2, SHOCK = 0.3, GAP = 1.2, TRIAL = CS + GAP;
export function runThreat(brain = {}, { seed = 7 } = {}) {
  const s = k => spared(brain, k), d = AM.defaults(), dur = PLAN.length * TRIAL;
  const S = AM.create({ seed, wUS: d.wUS * s('la'), lrLA: d.lrLA * s('la'), cemTonic: d.cemTonic * s('ce') });
  const R = recorder(dur, 25, ['mgb', 'la', 'ce', 'itc', 'vmpfc', 'dacc', 'ca1', 'pag', 'pb']), every = Math.round(1 / R.fps / S.P.dt);
  const freeze = new Float32Array(R.n), engram = new Float32Array(R.n), safety = new Float32Array(R.n), tone = new Int8Array(R.n), shock = new Int8Array(R.n), place = new Int8Array(R.n), peaks = [], pe = [];
  const heard = s('mgb'), hush = (name, share) => { if (share < 1) { S.pops[name].act *= share; S[name] = S.pops[name].act; } };
  let k = 0;
  PLAN.forEach(({ cue, paired, here }, n) => { let peak = 0, err = 0;
    const cs = cue === 'tone' ? 0 : 1; S.P.ctx = here || s('ca1') < 0.5 ? 1 : 0.2; // without the hippocampus every place counts as the same place
    for (let j = 0; j < Math.round(TRIAL / S.P.dt); j++, k++) { const t = j * S.P.dt, on = t < CS, zap = paired && t >= CS - SHOCK && on;
      AM.setCS(S, on ? cs : -1, heard); S.us = zap ? s('pb') : 0; AM.step(S); // the shock reaches the amygdala only through the parabrachial nucleus
      hush('la', s('la')); hush('pl', s('dacc')); hush('il', s('vmpfc')); hush('itc', s('itc')); hush('con', s('ce')); hush('cem', s('ce'));
      S.freeze *= s('ce') * s('pag') === 0 ? 0 : 1; const show = S.freeze * s('pag'); peak = Math.max(peak, show); err = Math.max(err, S.usErr);
      if (k % every === 0) { const i = k / every; if (i < R.n) { freeze[i] = show; engram[i] = S.wLA[0]; safety[i] = S.wExt[0]; tone[i] = on ? cs + 1 : 0; shock[i] = zap ? 1 : 0; place[i] = here;
        R.put(i, { mgb: (on ? 0.8 : 0.05) * heard, la: S.la, ce: 1.2 * S.cem, itc: S.itc, vmpfc: S.il, dacc: S.pl, ca1: (here ? 0.35 : 0.8) * s('ca1'), pag: 1.2 * show, pb: (zap ? 1 : 0.03) * s('pb') }); } } }
    peaks.push(peak); pe.push(err); });
  const idx = tag => PLAN.findIndex(p => p.tag === tag), at = tag => peaks[idx(tag)], start = i => i * TRIAL, first = PLAN.findIndex(p => p.paired), test = idx('learned');
  const metrics = { before: peaks[0], learned: at('learned'), other: at('other'), safe: at('safe'), elsewhere: at('elsewhere'), engram: S.wLA[0], firstSurprise: pe[first], lastSurprise: pe[test - 2] };
  return { ...R, view: { freeze, tone, shock, place, engram, safety }, plot: { title: 'Two memories in the circuit', split: true, units: ['synaptic weight', 'synaptic weight', 'share of the time'], series: [{ name: 'Threat memory, lateral amygdala', y: engram }, { name: 'Safety memory, prefrontal', y: safety }, { name: 'Freezing', y: freeze }], marks: PLAN.flatMap((p, i) => p.paired ? [start(i) + CS - SHOCK] : []) }, metrics, speed: 4,
    phases: [{ t: 0, title: 'Before learning', text: 'Two tones, no shock.' }, { t: start(first), title: 'One tone predicts a shock', text: 'The lateral amygdala strengthens its input from that tone, driven by surprise. The other tone is never paired.' },
      { t: start(test), title: 'The shock stops', text: 'The same tone, now alone. The prefrontal cortex and intercalated cells learn safety while the first memory stays.' }, { t: start(PLAN.length - 1), title: 'Another room', text: 'The same tone in a new place. Safety was learned for the first room only.' }],
    outcome: `Freezing to the tone: ${Math.round(100 * at('learned'))}% after shocks, ${Math.round(100 * at('safe'))}% after safety, ${Math.round(100 * at('elsewhere'))}% in another room` };
}
