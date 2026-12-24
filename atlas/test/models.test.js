import test from 'node:test';
import assert from 'node:assert/strict';
import { simHH, hhRates } from '../models/hodgkin-huxley.js';
import { simFHN, fhnFixedPoint } from '../models/fitzhugh-nagumo.js';
import { simLIF, lifRate } from '../models/integrate-and-fire.js';
import { simSTDP, stdpWindow } from '../models/stdp.js';
import { simEI } from '../models/ei-balance.js';
import { simHopfield } from '../models/attractor-memory.js';
import { simDDM, ddmExact } from '../models/drift-diffusion.js';
import { simEpileptor } from '../models/epileptor.js';
import { simBeta } from '../models/parkinson-beta.js';
import { simCoherence, cohGain } from '../models/coherence.js';
import { simSyntax } from '../models/syntax.js';
import { simGamma, qifRate } from '../models/gamma.js';
import { simKuramoto, kuramotoExact } from '../models/kuramoto.js';
import { simCerebellum, adaptationExact } from '../models/cerebellum.js';
import { simEdges, logGain, bestGrating, VIEW } from '../models/edge-detection.js';
import { simDopamine, longRunValue } from '../models/dopamine.js';
import { simPredictive, chanceSeen, expectationShare, PLACES } from '../models/predictive-coding.js';
import { simMass, massInput } from '../models/neural-mass.js';
import { simNmda, bumpWidth } from '../models/nmda.js';
import { simReceptors, mgFree, RECEPTORS } from '../models/receptors.js';
import { simShortTerm, steadyRelease } from '../models/short-term.js';
import { simFibre, steadyCurrent, potassiumRest, fibreRates } from '../models/channelopathy.js';
import { simDelayed, lockedState, conductionDelay } from '../models/delays.js';
import { simRecall, recallOnce, pull, pictureOf, restingPoints, SCENES, HIP_SIDE } from '../models/hippocampus.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('Hodgkin-Huxley: silent, repetitive, and blocked regimes', () => {
  assert.equal(simHH({ I: 2 }).spikes.length, 0);
  near(simHH({ I: 10 }).rate, 68, 1.5);
  assert.ok(simHH({ I: 160 }).spikes.length <= 2);
  assert.ok(simHH({ gNa: 60 }).spikes.length < simHH().spikes.length);
});
test('Hodgkin-Huxley: rate functions are smooth at -40 and -55 mV', () => {
  near(hhRates(-40).am, 1, 1e-9); near(hhRates(-55).an, 0.1, 1e-9);
  near(hhRates(-40 + 1e-5).am, 1, 1e-5);
});
test('FitzHugh-Nagumo: oscillates only between the two Hopf points', () => {
  for (const [I, stable] of [[0.32, true], [0.34, false], [1.41, false], [1.43, true]]) assert.equal(fhnFixedPoint({ I }).stable, stable);
  assert.ok(simFHN({ I: 0.5 }).amplitude > 3); assert.ok(simFHN({ I: 0, T: 400 }).amplitude < 0.01);
});
test('Integrate-and-fire: matches the exact rate; zero at or below rheobase', () => {
  for (const I of [0.16, 0.2, 0.4]) near(simLIF({ I, T: 10000 }).rate, lifRate({ I }), 0.6);
  assert.equal(lifRate({ I: 0.15 }), 0); assert.equal(lifRate({ I: 0 }), 0);
  const noisy = simLIF({ I: 0.14, sigma: 4, T: 10000 }); assert.ok(noisy.rate > 1 && noisy.cv > 0.3);
});
test('Integrate-and-fire: free membrane noise has the stated size', () => {
  const V = simLIF({ I: -0.3, sigma: 4, T: 60000 }).V, m = V.reduce((a, b) => a + b) / V.length;
  near(Math.sqrt(V.reduce((a, b) => a + (b - m) ** 2, 0) / V.length), 4, 0.2);
});
test('STDP: sign follows order; correlated inputs win', () => {
  assert.ok(stdpWindow(10) > 0 && stdpWindow(-10) < 0 && stdpWindow(0) === 0);
  const r = simSTDP(); assert.ok(r.finalCorrelated > 0.9 && r.finalIndependent < 0.5);
  assert.ok(r.weights.every(w => w >= 0 && w <= 1));
});
test('E/I network: inhibition slows firing and makes it irregular', () => {
  const exc = simEI({ g: 3 }), inh = simEI({ g: 5 });
  assert.ok(exc.rate > 3 * inh.rate); assert.ok(exc.cv < 0.4 && inh.cv > 0.7);
});
test('Attractor memory: completes, tolerates damage, fails when overloaded', () => {
  assert.ok(simHopfield().overlap > 0.98); assert.ok(simHopfield({ loss: 0.5 }).overlap > 0.95);
  let s = 0; for (let k = 1; k <= 5; k++) s += simHopfield({ P: 100, seed: k }).overlap / 5; assert.ok(s < 0.6);
});
test('Drift-diffusion: simulation matches the exact solution, including zero drift', () => {
  for (const q of [{ v: 0 }, { v: 1 }, { v: 2, a: 1, z: 0.3 }, { v: -1 }]) {
    const r = simDDM({ ...q, n: 20000 }), e = ddmExact(q); near(r.pUpper, e.pUpper, 0.015); near(r.meanRT - 0.3, e.meanDT, 0.015);
  }
});
test('Epileptor: spontaneous seizures only above the critical excitability', () => {
  assert.ok(simEpileptor({ x0: -1.6 }).seizures >= 2); assert.equal(simEpileptor({ x0: -2.2 }).seizures, 0);
});
test('Parkinson beta: starts near K = 0.3, slows with progression, matches published firing rates', () => {
  assert.ok(simBeta({ K: 0.25 }).swing < 1 && simBeta({ K: 0.35 }).swing > 5);
  const a = simBeta({ K: 0.4 }), b = simBeta({ K: 1 }); assert.ok(a.peak > b.peak && b.peak >= 13 && a.peak <= 30);
  near(simBeta({ K: 0 }).meanSTN, 19, 10); near(b.meanSTN, 25.8, 5); near(b.meanGPe, 44.8, 4.6); // recordings listed in the paper
  near(simBeta({ K: 1, dt: 0.05 }).peak, b.peak, 0.5);
});
test('Parkinson beta: stimulation lowers beta, adaptive stimulation is on for less time', () => {
  const off = simBeta({ noise: 20 }), on = simBeta({ noise: 20, stim: 0.6 }); assert.ok(on.beta < off.beta / 3); assert.equal(on.onFraction, 1);
  const q = { K: 0.6, noise: 20 }, ad = simBeta({ ...q, stim: 0.5, trigger: 12 }); assert.ok(ad.onFraction < 0.5 && ad.beta < 0.8 * simBeta(q).beta);
});
test('Coherence: gain matches the exact value; without a gate coherence selects nothing', () => {
  for (const q of [{}, { delay: 15 }, { f: 30, jitter: 0.3 }, { phaseA: 200, gate: 0.4 }]) { // one run varies by about 0.03, so average 24
    const d = { phaseA: 90, phaseB: 270, ...q }; let a = 0, b = 0; for (let seed = 1; seed <= 24; seed++) { const r = simCoherence({ ...q, seed: seed * 7919 }); a += r.gainA / 24; b += r.gainB / 24; }
    near(a, cohGain({ ...d, phase: d.phaseA }), 0.025); near(b, cohGain({ ...d, phase: d.phaseB }), 0.025);
  }
  const w = simCoherence({ gate: 0, wA: 1.5, wB: 0.2 }); assert.ok(w.cohA > 0.9 && w.cohA > w.cohB + 0.2); near(w.gainA, 1, 0.05); near(w.gainB, 1, 0.12);
});
test('Syntax: both listeners make slow peaks; only structure survives varied word order; scrambling removes both', () => {
  const L = { build: 0, lexical: 1 }, slow = r => r.phrase.ratio > 2.5;
  assert.ok(slow(simSyntax()) && slow(simSyntax(L))); assert.ok(slow(simSyntax({ mixed: 1 })) && !slow(simSyntax({ ...L, mixed: 1 })));
  assert.ok(!slow(simSyntax({ scrambled: 1 })) && !slow(simSyntax({ ...L, scrambled: 1 })) && !slow(simSyntax({ build: 0 })));
  assert.ok(simSyntax({ build: 0 }).word.ratio > 10);
});
test('Gamma: isolated cells match the exact rate; the rhythm needs both links and slows with inhibition', () => {
  for (const driveE of [0.05, 0.15, 0.3]) near(simGamma({ driveE, gEI: 0, gIE: 0, noise: 0, spread: 0 }).rateE, qifRate(driveE), 1.1);
  const r = simGamma(); assert.ok(r.peak >= 30 && r.peak <= 80 && r.strength > 0.8); near(simGamma({ dt: 0.025 }).peak, r.peak, 1);
  assert.ok(simGamma({ gEI: 0 }).strength < 0.35 && simGamma({ gIE: 0 }).strength < 0.4 * r.strength + 0.1);
  assert.ok(simGamma({ tauI: 20 }).peak < 0.6 * r.peak); assert.ok(simGamma({ driveI: 0.1 }).rateE < 3);
});
test('Kuramoto: order matches the exact solution, with and without lag', () => {
  for (const q of [{ K: 2.4 }, { K: 3 }, { K: 4 }, { K: 8 }, { K: 4, lag: 0.8 }]) near(simKuramoto({ ...q, T: 120 }).order, kuramotoExact({ spread: 1, ...q }), 0.015);
  assert.ok(simKuramoto({ K: 1.5 }).order < 0.12);
});
test('Kuramoto: metastability lasts, and peaks between mixed and separate communities', () => {
  const f = (modular, T, seed) => simKuramoto({ spread: 0.02, lag: 84 * Math.PI / 180, noise: 0.05, modular, T, seed }).metastability;
  for (const seed of [1, 2, 3]) { const mid = f(0.5, 240, seed); assert.ok(mid > 0.12 && mid > 2 * f(0, 240, seed) && mid > 2 * f(0.8, 240, seed)); }
  assert.ok(f(0.5, 600, 6) > 0.12);
});
test('Cerebellum: learning follows the exact curve; sparse codes keep it local', () => {
  for (const q of [{}, { climbing: 0.6 }, { purkinje: 0.6 }, { rate: 0.3, sparse: 0.4 }]) { const a = simCerebellum({ ...q, noise: 0 }).errors, b = adaptationExact(q); a.forEach((v, i) => near(v, b[i], 1e-9)); }
  near(20 * 0.01 / (0.01 + 0.12), adaptationExact()[79], 0.01); // steady error in closed form
  for (const seed of [1, 2, 3]) assert.ok(simCerebellum({ noise: 0, seed }).spread < 0.35 && simCerebellum({ noise: 0, sparse: 0.7, seed }).spread > 0.7);
});
test('Edge detection: a step gives the exact profile and crosses zero at the edge', () => {
  for (const sigma of [2, 3, 5]) { const r = simEdges({ scene: 1, noise: 0, contrast: 1, sigma });
    for (let x = 20; x < 52; x++) { const d = x - 35.5; near(r.response[36 * VIEW + x], -d / sigma * Math.exp(-d * d / (2 * sigma ** 2)) / Math.sqrt(2 * Math.PI), 0.03 / sigma ** 2); } // pixel sampling error shrinks with filter size
    assert.equal(r.found, 1); assert.equal(r.falseShare, 0); }
  near(logGain(bestGrating(2), 2), 1, 1e-12);
});
test('Edge detection: coarse filters resist noise, and agreement across sizes removes texture', () => {
  assert.ok(simEdges({ noise: 0.25, sigma: 4 }).falseShare < 0.5 * simEdges({ noise: 0.25, sigma: 1 }).falseShare);
  const t = { texture: 0.5, sigma: 1 }; assert.ok(simEdges({ ...t, agree: 1 }).falseShare < 0.3 * simEdges(t).falseShare);
});
test('Dopamine: signal moves to the cue, dips at omission, and settles at the exact value', () => {
  const naive = simDopamine({ rate: 0 }); near(naive.cue, 0, 1e-12); near(naive.given[20], 1, 1e-12);
  const r = simDopamine({ trials: 400 }); near(r.cue, 0.98 ** 10, 1e-6); near(r.given[20], 0, 1e-6); near(r.omitted[20], -1, 1e-6);
  for (const q of [{ prob: .5 }, { prob: .5, gains: .25 }, { prob: .75, losses: .5 }]) { const l = simDopamine({ ...q, rate: .01, trials: 60000, delay: .3 }).last.slice(5000); near(l.reduce((a, b) => a + b, 0) / l.length, longRunValue(q), 0.01); }
});
test('Dopamine: a drug surge raises value by rate times surge on every trial, for ever', () => {
  const l = simDopamine({ surge: .1, trials: 400 }).last; near(l[399] - l[299], 100 * .3 * .1, 1e-9);
});
test('Predictive coding: settles at the precision-weighted mean with balanced errors', () => {
  for (const q of [{}, { prior: 3, stimulus: 0 }, { shift: 12, senses: 2 }]) { const r = simPredictive(q); r.percept.forEach((v, i) => near(v, r.exact[i], 0.01)); near(r.sensory.at(-1), r.top.at(-1), 0.02); }
  for (const q of [{ stimulus: .4, prior: 2 }, { prior: 3 }, { noise: .6 }]) { const r = simPredictive({ ...q, trials: 40000 }); near(r.seen, chanceSeen(q.stimulus ?? 1, q), 0.01); near(r.blank, chanceSeen(0, q), 0.01); }
  near(expectationShare({ prior: 1, senses: 3 }), 0.25, 1e-12);
});
test('Neural mass: rests on the closed-form steady state, and alpha exists only within its limits', () => {
  for (const drive of [40, 80, 105]) { const r = simMass({ drive, warm: 4, seconds: 1 }); near(massInput(r.eeg.at(-1)), drive, 0.01); }
  const at = drive => simMass({ drive, warm: 25, seconds: 2 }).sd; assert.ok(at(310) > 0.2 && at(322) < 0.05); // rhythm ends near 316
  const r = simMass(); assert.ok(r.peak >= 10 && r.peak <= 12); assert.ok(simMass({ drive: 116 }).peak < 4);
});
test('NMDA: bump width matches the exact solution, and memory fails where no solution exists', () => {
  for (const q of [{}, { lossI: .2 }, { lossI: .6 }, { lossE: .1 }, { lossE: .2, lossI: .4 }]) near(simNmda({ ...q, noise: 0, trials: 1 }).width, bumpWidth(q), 0.6);
  assert.equal(bumpWidth({ lossE: .2 }), null); assert.equal(simNmda({ lossE: .2, noise: 0, trials: 1 }).held, 0);
});
test('NMDA: a distractor pulls the memory only when interneurons lose drive', () => {
  const pull = q => simNmda({ distractor: 1.2, trials: 100, ...q }).bias; assert.ok(Math.abs(pull({})) < 2 && pull({ lossI: .5 }) > 4);
});
test('Receptors: peaks match the closed form, and decay follows the closing rate', () => {
  const r = simReceptors(); for (const k of ['ampa', 'nmda', 'gaba']) { const q = RECEPTORS[k], s = q.on + q.off; near(r.peak[k], q.on / s * (1 - Math.exp(-s)), 1e-12); near(Math.log(r.open[k][200] / r.open[k][300]) / 10, q.off, 1e-9); }
  near(mgFree(0, 0), 1, 1e-12); assert.ok(mgFree(-60) < 0.1 && mgFree(-20) > 0.4);
  const gain = t => simReceptors({ transmitter: t, benzo: 3 }).peak.gaba / simReceptors({ transmitter: t }).peak.gaba; assert.ok(gain(0.05) > 1.8 && gain(1) < 1.05);
});
test('Short-term plasticity: long trains settle at the exact value, and the two muscle patterns differ', () => {
  for (const o of [{ rate: 20, U: 0.5, recover: 800, facil: 0 }, { rate: 35, U: 0.05, recover: 100, facil: 1000 }, { rate: 3, U: 0.2, recover: 1000, facil: 150 }]) near(simShortTerm({ ...o, pulses: 600 }).release[599], steadyRelease(o.rate, o.U, o.recover, o.facil), 1e-10);
  const m = o => simShortTerm({ recover: 1000, facil: 150, ...o }); assert.ok(m({ rate: 3, U: 0.2 }).decrement < 0.05);
  assert.ok(m({ rate: 3, U: 0.2, receptors: 0.4 }).decrement > 0.2); const l = m({ rate: 50, U: 0.03 }); assert.ok(l.muscle[0] < 0.2 && l.increment > 0.6);
});
test('Channelopathy: the resting potential is the published one, and leak decides stiffness or paralysis', () => {
  near(potassiumRest(4), -95, 1e-12); let rest = -90; for (let v = -90; v < -70; v += 0.01) if (steadyCurrent(v - 0.005) < 0 && steadyCurrent(v + 0.005) >= 0) rest = v;
  assert.ok(Math.abs(rest + 85) < 0.5, `rest ${rest}`); // the published resting potential is -85 mV
  const r = fibreRates(-45); near(r.ah / (r.ah + r.bh), 0.0081 / (0.0081 + 4.38 / 2), 1e-12);
  assert.ok(simFibre().after === 0 && simFibre({ late: 0.01, potassium: 5 }).after > 5);
  assert.ok(simFibre({ late: 0.01, potassium: 5, tubule: 0 }).after === 0); // myotonia needs the tubules
  const p = simFibre({ late: 0.04, potassium: 5 }); assert.ok(p.endV > -40 && p.during < 3);
  assert.ok(simFibre({ late: 0.04, potassium: 5, block: 0.7 }).after > 5); // a blocker brings paralysis back to myotonia
});
test('Delays: the simulation settles on an exactly solvable locked state', () => {
  for (const o of [{ distance: 20 }, { distance: 150 }, { distance: 150, diameter: 1 }, { distance: 150, diameter: 5.45, f1: 100, f2: 100, K: 30 }]) {
    const r = simDelayed(o), match = lockedState(o.f1 ?? 10, o.K ?? 8, r.delay).filter(q => q.stable).map(q => Math.abs(q.freq - r.freq));
    assert.ok(Math.min(...match) < 0.02, `${JSON.stringify(o)}: ${r.freq} not among ${match}`);
  }
  near(conductionDelay(150, 10, 1), 150 / 55, 1e-12); // distance in mm over velocity in m/s
  assert.ok(simDelayed({ distance: 20 }).meanSync > 0.99 && simDelayed({ distance: 150, diameter: 1 }).meanSync < 0.05);
  const half = lockedState(100, 30, 5), full = lockedState(100, 30, 10); // half a cycle at 100 Hz opposes, a full cycle agrees
  assert.ok(!half.find(q => q.mode === 'in phase').stable && full.find(q => q.mode === 'in phase').stable);
});
test('Hippocampus: the wells are where the pull vanishes, and each stage fails in its own way', () => {
  const quiet = { n: () => 0, u: () => 0.5 }, wells = restingPoints({ semantic: 0 });
  wells.forEach((w, i) => { assert.ok(Math.hypot(...pull(w, { semantic: 0 })) < 1e-6); assert.ok(Math.hypot(w[0] - SCENES[i].at[0], w[1] - SCENES[i].at[1]) < 0.01); });
  near(recallOnce({ cue: 0, inject: 0 }, quiet).fidelity, 1, 1e-5); // noiseless recall returns the stored picture, bar the shift the prior gives the well
  assert.ok(recallOnce({ cue: 0, inject: 0, lag: 8 }, quiet).fidelity < 0.4);  // streams that miss each other
  assert.ok(recallOnce({ cue: 4, inject: 0, reach: 3 }, quiet).recalled !== 4); // a memory off the narrowed manifold
  const ok = simRecall({ cue: 0 }), ad = simRecall({ cue: 0, compress: 0.8 }), sd = simRecall({ cue: 0, compress: 0.8, semantic: 0 });
  assert.ok(ok.right > 0.95 && ad.right < 0.9 && sd.inKind < ad.inKind); // priors keep the errors within the category
  assert.ok(simRecall({ cue: 0, jitter: 0.45, inject: 0.7 }).swing > 0.15);
});
