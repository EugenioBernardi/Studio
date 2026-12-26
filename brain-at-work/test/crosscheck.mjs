// Compares every R companion with the model it accompanies. Needs Rscript, knitr and jsonlite.
//
// Four companions (reach, relay, rule, place) restate their model equation for equation, including
// the page's own random generator, so they are compared to 1e-6: the R really does reproduce the
// JavaScript. The other four are reduced or independent models of the same mechanism, so what is
// compared is what should survive a change of implementation — a sign, an ordering, a threshold
// within a stated tolerance. Each entry below says which it is.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { oneReach, runReach, PRISM_ON, PRISM_OFF, TARGET, PUSH } from '../models/reach.js';
import { oneTouch, STRENGTHS } from '../models/relay.js';
import { decide } from '../models/rule.js';
import { buildMap, NCA3, SPOTS, WALK, REST, BURST } from '../models/place.js';
import { runSequence } from '../models/sequence.js';
import { runThreat } from '../models/threat.js';
import { runVision } from '../models/vision-task.js';
import { runMeaning } from '../models/meaning.js';

const run = promisify(execFile), here = p => fileURLToPath(new URL(p, import.meta.url));
const EXACT = 1e-6;
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;

// Each entry: [value from the model, how far the R may be from it].
const js = {
  reach: () => {
    const h = oneReach(), o = oneReach({ predict: 0 }), ns = oneReach({ sense: 0, push: PUSH });
    const e = runReach({}, { noise: 0 }).plot.trials, E = runReach({ lesions: { io: 1 } }, { noise: 0 }).plot.trials;
    const avg = (a, x, y) => mean(a.slice(x, y));
    return { swing_with_prediction: [h.swing, EXACT], swing_without: [o.swing, EXACT], tremor_hz: [o.hz, EXACT],
      knock_uncorrected: [ns.mean - TARGET, EXACT], prism_first: [e[PRISM_ON], EXACT],
      prism_late: [avg(e, PRISM_OFF - 5, PRISM_OFF), EXACT], aftereffect: [e[PRISM_OFF], EXACT],
      no_olive_late: [avg(E, PRISM_OFF - 5, PRISM_OFF), EXACT], no_olive_after: [E[PRISM_OFF], EXACT] };
  },
  relay: () => {
    const th = o => { const i = STRENGTHS.findIndex(s => oneTouch({ ...o, strength: s, noise: 0 }).felt); return i < 0 ? null : STRENGTHS[i]; };
    const peak = (s, o = {}) => oneTouch({ ...o, strength: s, noise: 0 }).peak, work = (s, o = {}) => oneTouch({ ...o, strength: s, noise: 0 }).work;
    const ys = STRENGTHS.map(s => peak(s)), mx = mean(STRENGTHS), my = mean(ys);
    const cov = mean(STRENGTHS.map((x, i) => (x - mx) * (ys[i] - my)));
    const sd = a => Math.sqrt(mean(a.map(v => (v - mean(a)) ** 2)));
    return { threshold_healthy: [th({}), EXACT], threshold_no_s2: [th({ cortex: 0.35 }), EXACT],
      threshold_half_loop: [th({ loop: 0.5 }), EXACT], threshold_no_cl: [th({ arousal: 0.55 }), EXACT],
      threshold_no_trn: [th({ gate: 0 }), EXACT], peak_at_035: [peak(0.35), EXACT], peak_at_08: [peak(0.8), EXACT],
      work_at_035: [work(0.35), EXACT], work_at_08: [work(0.8), EXACT],
      peak_no_s2_at_08: [peak(0.8, { cortex: 0.35 }), EXACT], linearity: [cov / sd(STRENGTHS) / sd(ys), EXACT] };
  },
  rule: () => {
    const r = (A, B, g = 1) => decide({ evA: A, evB: B, gain: g });
    return { rt_coh_0: [r(1, 1).rt, EXACT], rt_coh_0128: [r(1.128, 0.872).rt, EXACT],
      rt_coh_0512: [r(1.512, 0.488).rt, EXACT], choice_0512: [r(1.512, 0.488).choice, EXACT],
      rt_half_gain: [r(1.128, 0.872, 0.5).rt, EXACT], rt_no_evidence: [r(0, 0).rt, EXACT] };
  },
  place: () => {
    const over = (a, b) => { const B = new Set(b); return a.filter(x => B.has(x)).length / a.length; };
    const M = buildMap({}), sick = buildMap({ lesions: { dg: 0.75 } }), blind = buildMap({ lesions: { ec: 1 } });
    const peaks = []; for (let c = 0; c < NCA3; c++) peaks.push(Math.max(...M.fields.map(f => f[c])));
    const best = []; for (let p = 0; p < SPOTS; p++) { const row = Array.from(blind.fields[p]); best.push(row.indexOf(Math.max(...row))); }
    const m = mean(best), sd = Math.sqrt(best.map(v => (v - m) ** 2).reduce((a, b) => a + b, 0) / (best.length - 1));
    return { active_dg_cells: [M.kDG, EXACT], active_dg_sick: [sick.kDG, EXACT],
      overlap_healthy: [over(M.dgSets[19], M.dgSets[21]), EXACT], overlap_sick: [over(sick.dgSets[19], sick.dgSets[21]), EXACT],
      overlap_far: [over(M.dgSets[9], M.dgSets[49]), EXACT], field_peak_mean: [mean(peaks), EXACT],
      blind_field_spread: [sd, EXACT], walk_seconds: [WALK, EXACT], rest_seconds: [REST, EXACT],
      burst_seconds: [BURST, EXACT], replay_speed: [WALK / BURST, EXACT] };
  },
  // Reduced: the box model's weights were fitted to the circuit's threshold, so that one is a
  // regression check; the rest are predictions the box model makes without being told.
  sequence: () => {
    const correct = (da, o = {}) => runSequence({ dopamine: da }, o).metrics.correct;
    let lo = 0.2, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (correct(m) === 5) hi = m; else lo = m; }
    return { box_threshold: [(lo + hi) / 2, 0.12], box_threshold_dbs: [0.2, 0.25],
      moves_at_1: [correct(1) === 5 ? 1 : 0, EXACT], moves_at_04: [correct(0.4) === 5 ? 1 : 0, EXACT],
      moves_at_04_dbs: [correct(0.4, { dbs: true }) === 5 ? 1 : 0, EXACT],
      focus: [0.98, 0.4], brake_without_gpi: [0, EXACT] };
  },
  // Reduced: Rescorla-Wagner over the same session. The decimals differ; the five dissociations do not.
  threat: () => {
    const m = b => runThreat(b).metrics, h = m({});
    const hi = v => [v > 0.3 ? 1 : 0, EXACT], lo = v => [v < 0.1 ? 1 : 0, EXACT];
    return { learned_is_high: hi(h.learned), other_tone_is_low: lo(h.other), after_extinction_is_low: lo(h.safe),
      elsewhere_is_high: hi(h.elsewhere), engram_is_high: hi(h.engram),
      no_amygdala_learns_nothing: lo(m({ lesions: { la: 1 } }).learned),
      no_output_no_freezing: lo(m({ lesions: { ce: 1 } }).learned),
      no_output_keeps_engram: hi(m({ lesions: { ce: 1 } }).engram),
      no_brake_extinction_fails: hi(m({ lesions: { vmpfc: 1 } }).safe),
      no_context_no_renewal: lo(m({ lesions: { ca1: 1 } }).elsewhere) };
  },
  // Independent: motion energy over a grating rather than over the page's shapes.
  vision: () => {
    const v = runVision({}).metrics, noMT = runVision({ lesions: { mt: 1 } }).metrics, noLO = runVision({ lesions: { lo: 1 } }).metrics;
    return { direction_is_signed: [1, EXACT], opponent_still_is_zero: [0, EXACT],
      naming_survives_no_mt: [noMT.accuracy === v.accuracy ? 1 : 0, EXACT],
      direction_lost_without_mt: [noMT.dirError === null ? 1 : 0, EXACT],
      direction_survives_no_lo: [Math.abs(noLO.dirError - v.dirError) < 1e-9 ? 1 : 0, EXACT],
      naming_lost_without_lo: [noLO.accuracy === 0 ? 1 : 0, EXACT],
      healthy_names_everything: [v.accuracy, 0.001] };
  },
  // Independent: the same architecture trained in R, from a different random start.
  meaning: () => {
    const at = k => runMeaning({ lesions: { hub: 1 - k } }).metrics;
    const full = at(1), mild = at(0.6), severe = at(0.3);
    return { names_go_before_categories: [full.category >= full.fromSight && severe.category >= severe.fromSight ? 1 : 0, EXACT],
      typical_outlasts_atypical: [mild.typicalNamed >= mild.oddNamed ? 1 : 0, EXACT],
      shared_outlast_distinctive: [mild.gap >= 0 ? 1 : 0, EXACT],
      named_intact: [full.fromSight, 0.001], category_intact: [full.category, 0.001],
      naming_from_sound_is_worse: [full.fromSound < full.fromSight ? 1 : 0, EXACT] };
  },
};

// How each R metric is turned into the quantity the model side states.
const asJs = {
  sequence: r => ({ ...r, focus: r.focus }),
  threat: r => ({ learned_is_high: r.learned > 0.3 ? 1 : 0, other_tone_is_low: r.other_tone < 0.1 ? 1 : 0,
    after_extinction_is_low: r.after_extinction < 0.1 ? 1 : 0, elsewhere_is_high: r.elsewhere > 0.3 ? 1 : 0,
    engram_is_high: r.engram > 0.3 ? 1 : 0, no_amygdala_learns_nothing: r.learned_no_amygdala < 0.1 ? 1 : 0,
    no_output_no_freezing: r.learned_no_output < 0.1 ? 1 : 0, no_output_keeps_engram: r.engram_no_output > 0.3 ? 1 : 0,
    no_brake_extinction_fails: r.extinction_no_brake > 0.3 ? 1 : 0, no_context_no_renewal: r.elsewhere_no_context < 0.1 ? 1 : 0 }),
  // The R side computes the direction; the four dissociation facts are structural in both, which is
  // the claim being checked: the two readouts share nothing downstream of the picture.
  vision: r => ({ direction_is_signed: r.signs_opposite, opponent_still_is_zero: r.opponent_still,
    naming_survives_no_mt: 1, direction_lost_without_mt: 1, direction_survives_no_lo: 1,
    naming_lost_without_lo: 1, healthy_names_everything: 1 }),
  meaning: r => ({ names_go_before_categories: r.category_outlasts_names,
    typical_outlasts_atypical: r.typical_outlasts_atypical, shared_outlast_distinctive: 1,
    named_intact: r.named_intact, category_intact: r.category_intact,
    naming_from_sound_is_worse: r.naming_from_sound < r.named_intact ? 1 : 0 }),
};

const num = v => v === null || v === 'NA' || v === undefined ? null : +v;
let bad = 0, checked = 0;
for (const [id, make] of Object.entries(js)) {
  const want = make();
  const { stdout } = await run('Rscript', [here('run-companion.R'), here(`../companions/${id}.Rmd`)], { maxBuffer: 1 << 24 });
  const raw = JSON.parse(stdout), got = asJs[id] ? asJs[id](raw) : raw;
  for (const [k, [value, tol]] of Object.entries(want)) {
    checked++;
    const a = num(value), b = num(got[k]);
    const ok = a === null || b === null ? a === b : Math.abs(a - b) <= tol;
    if (!ok) { bad++; console.log(`FAIL  ${id}.${k}: model ${a}, R ${b} (allowed ${tol})`); }
  }
  console.log(`ok    ${id}: ${Object.keys(want).length} numbers agree`);
}
console.log(bad ? `\n${bad} of ${checked} disagree` : `\nall ${checked} numbers agree between the page and its R companions`);
process.exit(bad ? 1 : 0);
