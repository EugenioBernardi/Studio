// Compares every R companion with the JavaScript model it mirrors. Needs Rscript, knitr and jsonlite.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { simHH } from '../models/hodgkin-huxley.js';
import { simFHN } from '../models/fitzhugh-nagumo.js';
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

const run = promisify(execFile), here = p => fileURLToPath(new URL(p, import.meta.url));
// Each entry: [JavaScript value, absolute tolerance]. Tight where the model is deterministic, wider where noise differs.
const js = {
  'hodgkin-huxley': () => { const r = simHH(); return { spikes: [r.spikes.length, 0], rate: [r.rate, 0.1], peak: [r.peak, 0.1] }; },
  'fitzhugh-nagumo': () => { const r = simFHN(); return { amplitude: [r.amplitude, 0.01], fixed_v: [r.fixed.v, 1e-6], trace: [r.fixed.trace, 1e-6] }; },
  'integrate-and-fire': () => { const r = simLIF({ T: 5000 }), q = simLIF({ I: 0.14, sigma: 4, T: 20000 });
    return { rate: [r.rate, 0.2], exact: [lifRate({ I: 0.2 }), 1e-9], noisy_rate: [q.rate, 2.5], noisy_cv: [q.cv, 0.08] }; },
  'stdp': () => { const r = simSTDP(); return { correlated: [r.finalCorrelated, 0.05], independent: [r.finalIndependent, 0.08],
    window_plus10: [stdpWindow(10, { ratio: 1.15 }), 1e-9], window_minus10: [stdpWindow(-10, { ratio: 1.15 }), 1e-9] }; },
  'ei-balance': () => { const r = simEI(), q = simEI({ g: 3 }); return { rate: [r.rate, 4], cv: [r.cv, 0.12], rate_g3: [q.rate, 12], cv_g3: [q.cv, 0.08] }; },
  'attractor-memory': () => { const r = simHopfield(), o = []; for (let s = 1; s <= 10; s++) o.push(simHopfield({ P: 100, seed: s }).overlap);
    return { overlap: [r.overlap, 0.02], start: [r.startOverlap, 1e-9], overloaded: [o.reduce((a, b) => a + b) / 10, 0.12] }; },
  'drift-diffusion': () => { const r = simDDM({ n: 10000 }), e = ddmExact({}); return { p_upper: [r.pUpper, 0.02], mean_rt: [r.meanRT, 0.02], exact_p: [e.pUpper, 1e-9], exact_dt: [e.meanDT, 1e-9] }; },
  'epileptor': () => { const r = simEpileptor({ noise: 0 }); return { onset_1: [r.onsets[0], 1], offset_1: [r.offsets[0], 1], onset_3: [r.onsets[2], 1],
    seizures_clean: [r.seizures, 0], noisy_fraction: [simEpileptor().ictalFraction, 0.04], seizures_quiet: [simEpileptor({ x0: -2.3 }).seizures, 0] }; },
  'parkinson-beta': () => { const r = simBeta(), q = simBeta({ K: 0 }); return { peak_hz: [r.peak, 0], swing: [r.swing, 0.1], mean_stn: [r.meanSTN, 0.05], mean_gpe: [r.meanGPe, 0.05], healthy_stn: [q.meanSTN, 0.01],
    swing_k02: [simBeta({ K: 0.2 }).swing, 0.01], swing_k04: [simBeta({ K: 0.4 }).swing, 0.1], envelope_off: [simBeta({ noise: 20 }).meanEnvelope, 2],
    envelope_dbs: [simBeta({ noise: 20, stim: 0.6 }).meanEnvelope, 2], adaptive_on: [simBeta({ K: 0.6, noise: 20, stim: 0.5, trigger: 12 }).onFraction, 0.12] }; },
  'coherence': () => { const r = simCoherence(), q = simCoherence({ gate: 0, wA: 1.5, wB: 0.2 }); return { exact_a: [cohGain({ phase: 90 }), 1e-9], exact_b: [cohGain({ phase: 270 }), 1e-9],
    gain_a: [r.gainA, 0.1], gain_b: [r.gainB, 0.1], coh_a: [r.cohA, 0.1], coh_b: [r.cohB, 0.15], wired_gain_a: [q.gainA, 0.06], wired_gain_b: [q.gainB, 0.2], wired_coh_a: [q.cohA, 0.03], wired_coh_b: [q.cohB, 0.15] }; },
  'syntax': () => { const r = simSyntax({ noise: 0 }), l = simSyntax({ noise: 0, build: 0, lexical: 1 }); return { build_sentence: [r.sentence.amp, 1e-6], build_phrase: [r.phrase.amp, 1e-6], build_word: [r.word.amp, 1e-6],
    lexical_sentence: [l.sentence.amp, 1e-6], lexical_phrase: [l.phrase.amp, 1e-6], lexical_word: [l.word.amp, 1e-6],
    build_mixed_phrase: [simSyntax({ mixed: 1 }).phrase.amp, 0.05], lexical_mixed_phrase: [simSyntax({ build: 0, lexical: 1, mixed: 1 }).phrase.amp, 0.07] }; },
  'gamma': () => { const r = simGamma(), one = simGamma({ gEI: 0, gIE: 0, noise: 0, spread: 0 }), slow = simGamma({ tauI: 20 }), off = simGamma({ gEI: 0 }), hard = simGamma({ driveI: 0.1 }), alone = simGamma({ gEI: 0, driveI: 0.2, gII: 0.8, noise: 0.02 });
    return { exact_rate: [qifRate(0.15), 1e-9], one_rate: [one.rateE, 1.1], peak: [r.peak, 1], strength: [r.strength, 0.08], rate_e: [r.rateE, 2], rate_i: [r.rateI, 2], slow_peak: [slow.peak, 1], off_strength: [off.strength, 0.12], hard_rate_e: [hard.rateE, 1.5], alone_peak: [alone.peak, 2] }; },
  'kuramoto': () => { const m = { spread: 0.02, lag: 84 * Math.PI / 180, noise: 0.05, T: 240 }, f = modular => simKuramoto({ ...m, modular }); return { exact: [kuramotoExact({ K: 4, spread: 1 }), 1e-9], exact_lag: [kuramotoExact({ K: 4, spread: 0.02, lag: m.lag }), 1e-9],
    order: [simKuramoto().order, 0.02], weak: [simKuramoto({ K: 1 }).order, 0.03], meta_mixed: [f(0).metastability, 0.02], meta_middle: [f(0.5).metastability, 0.04], meta_cut: [f(0.8).metastability, 0.02] }; },
  'cerebellum': () => { const r = simCerebellum({ noise: 0 }), l = simCerebellum({ noise: 0, climbing: 0.8 }), many = sparse => { let s = 0; for (let k = 1; k <= 10; k++) s += simCerebellum({ noise: 0, sparse, seed: k * 31 }).spread / 10; return s; };
    return { exact_late: [adaptationExact()[79], 1e-9], learned: [r.learned, 1e-9], late: [r.late, 1e-9], after: [r.after, 1e-9], lesion_late: [l.late, 1e-9], spread_sparse: [many(0.05), 0.05], spread_dense: [many(0.5), 0.03] }; },
  'edge-detection': () => { const c = simEdges({ noise: 0 }), many = q => { let s = 0; for (let k = 1; k <= 8; k++) s += simEdges({ ...q, seed: k * 17 }).falseShare / 8; return s; }, t = { noise: 0.05, texture: 0.5, sigma: 1 };
    return { clean_count: [c.count, 2], clean_found: [c.found, 0.01], response: [c.response[30 * VIEW + 11], 1e-9], texture_false: [many(t), 0.02], agree_false: [many({ ...t, agree: 1 }), 0.02], noise_fine: [many({ noise: 0.25, sigma: 1 }), 0.02], noise_coarse: [many({ noise: 0.25, sigma: 4 }), 0.08] }; },
  'dopamine': () => { const f = simDopamine(), d = simDopamine({ surge: 0.1 }), settled = q => { const l = simDopamine({ trials: 20000, rate: 0.02, delay: 0.3, ...q }).last.slice(2000); return l.reduce((a, b) => a + b, 0) / l.length; };
    return { cue_30: [simDopamine({ trials: 30 }).atCue[29], 1e-9], cue_150: [f.atCue[149], 1e-9], dip: [f.omitted[20], 1e-9], drug_value: [d.V[9], 1e-9], fair: [settled({ prob: .5 }), 0.02], weak_gains: [settled({ prob: .5, gains: .25 }), 0.02], weak_losses: [settled({ prob: .5, losses: .25 }), 0.02] }; },
  'predictive-coding': () => { const c = simPredictive({ noise: 0, stimulus: .5, prior: 2 }), f = simPredictive({ stimulus: .4, prior: 2, trials: 40000 });
    return { percept: [c.percept[30], 1e-9], error_end: [c.sensory[400], 1e-9], error_50: [c.sensory[50], 1e-9], balance: [c.sensory[400] - c.top[400], 1e-9], exact_blank: [chanceSeen(0, { prior: 3 }), 1e-6], exact_faint: [chanceSeen(.4, { prior: 2 }), 1e-6], seen_faint: [f.seen, 0.012], blank_faint: [f.blank, 0.012] }; },
  'neural-mass': () => { const a = simMass(), s = simMass({ drive: 120 }), n = simMass({ noise: 100 }); let fold = 0; for (let v = 0, q = -1e9; ; v += 0.001) { const w = massInput(v); if (w < q) { fold = q; break; } q = w; }
    return { alpha_peak: [a.peak, 0.01], alpha_sd: [a.sd, 1e-6], spike_sd: [s.sd, 1e-6], spike_max: [Math.max(...s.eeg), 1e-6], threshold: [fold, 1e-6], noisy_sd: [n.sd, 0.35], noisy_peak: [n.peak, 1] }; },
  'nmda': () => { const g = q => simNmda({ noise: 0, trials: 1, ...q }).width; return { exact: [bumpWidth(), 0.051], exact_loss_i: [bumpWidth({ lossI: .4 }), 0.051], exact_loss_e: [bumpWidth({ lossE: .1 }), 0.051], width: [g(), 1e-3], width_loss_i: [g({ lossI: .4 }), 1e-3], held_loss_e: [simNmda({ lossE: .2, trials: 100 }).held, 0.05], bias_healthy: [simNmda({ distractor: 1, trials: 300 }).bias, 1.8], bias_loss_i: [simNmda({ distractor: 1, lossI: .4, trials: 300 }).bias, 2.6] }; },
  'receptors': () => { const a = simReceptors(), low = simReceptors({ transmitter: .05 }); return { ampa_peak: [a.peak.ampa, 1e-6], nmda_peak: [a.peak.nmda, 1e-6], gaba_peak: [a.peak.gaba, 1e-6], nmda_burst: [simReceptors({ pulses: 5 }).peak.nmda, 1e-6], nmda_charge: [simReceptors({ voltage: -20 }).charge.nmda, 1e-6], mg_rest: [mgFree(-60), 1e-9], gaba_low: [low.peak.gaba, 1e-6], gaba_low_benzo: [simReceptors({ transmitter: .05, benzo: 3 }).peak.gaba, 1e-6], gaba_full_benzo: [simReceptors({ benzo: 3 }).peak.gaba, 1e-6] }; },
  'short-term': () => { const m = o => simShortTerm({ recover: 1000, facil: 150, ...o }), mem = simShortTerm({ U: .2, recover: 200, facil: 1500, rate: 50 }), l = m({ rate: 3, U: .03 }); return { depressing_steady: [steadyRelease(20, .5, 800, 0), 1e-9], memory_last: [mem.release[9], 1e-9], memory_probe: [mem.probe, 1e-9], healthy_decrement: [m({ rate: 3, U: .2 }).decrement, 1e-5], mg_decrement: [m({ rate: 3, U: .2, receptors: .4 }).decrement, 1e-5], lems_first: [l.muscle[0], 1e-5], lems_decrement: [l.decrement, 1e-5], lems_increment: [m({ rate: 50, U: .03 }).increment, 1e-4] }; },
  'channelopathy': () => { const h = simFibre(), m = simFibre({ late: .01, potassium: 5 }), s = simFibre({ late: .01, potassium: 5, tubule: 0 }), p = simFibre({ late: .04, potassium: 5 }); return { healthy_during: [h.during, 0], healthy_end: [h.endV, .05], myotonia_after: [m.after, 0], myotonia_peakK: [m.peakK, 1e-3], sealed_after: [s.after, 0], palsy_end: [p.endV, .05], palsy_during: [p.during, 0], rest_k5: [potassiumRest(5) + 10, 1e-9], treated_after: [simFibre({ late: .04, potassium: 5, block: .7 }).after, 0] }; },
  'delays': () => { const near = simDelayed({ distance: 20 }), far = simDelayed({ distance: 150, diameter: 1 }), g = simDelayed({ distance: 150, diameter: 5.45, f1: 100, f2: 100, K: 30 }); return { delay_hemispheres: [conductionDelay(150, 10, 1), 1e-9], delay_demyelinated: [conductionDelay(150, 10, .35), 1e-9], near_sync: [near.meanSync, 1e-6], near_freq: [near.freq, 1e-6], far_sync: [far.meanSync, 1e-6], far_lag: [far.meanLag, 1e-6], gamma_sync: [g.meanSync, 1e-6], gamma_freq: [g.freq, 1e-6], locked_in_phase: [lockedState(10, 8, 2.7).find(q => q.mode === 'in phase').freq, 1e-9] }; },
  'hippocampus': () => { const w = restingPoints({ semantic: 0 }), q = recallOnce({ cue: 0, inject: 0 }, { n: () => 0, u: () => .5 }); return { well_x: [w[0][0], 1e-3], well_y: [w[1][1], 1e-3], pull_at_well: [Math.hypot(...pull(w[0], { semantic: 0 })), 1e-6], quiet_fidelity: [q.fidelity, 1e-6], blurred: [recallOnce({ cue: 0, inject: 0, sharp: .35 }, { n: () => 0, u: () => .5 }).fidelity, 1e-6], lagged: [recallOnce({ cue: 0, inject: 0, lag: 8 }, { n: () => 0, u: () => .5 }).fidelity, 1e-6], picture_sum: [pictureOf([1.5, 0], 1).reduce((a, b) => a + b, 0), 1e-6], narrow_wrong: [recallOnce({ cue: 4, inject: 0, reach: 3 }, { n: () => 0, u: () => .5 }).recalled === 4 ? 1 : 0, 0] }; },
};
let bad = 0;
const only = process.argv.slice(2); // optional: names of the models to compare
await Promise.all(Object.keys(js).filter(id => !only.length || only.includes(id)).map(async id => {
  const { stdout } = await run('Rscript', [here('./run-companion.R'), here(`../companions/${id}.Rmd`)]);
  const r = JSON.parse(stdout), mine = js[id]();
  for (const k of new Set([...Object.keys(r), ...Object.keys(mine)])) {
    const ok = k in r && k in mine && Math.abs(r[k] - mine[k][0]) <= mine[k][1] + 1e-12;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(20)} ${k.padEnd(15)} R ${r[k]}  JS ${mine[k]?.[0]}  tolerance ${mine[k]?.[1]}`);
  }
}));
console.log(bad ? `${bad} mismatches` : 'All companions agree with the site.');
process.exit(bad ? 1 : 0);
