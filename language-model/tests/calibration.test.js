'use strict';
// Every model output with a published counterpart. `npm test` prints the table.
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');

const rows = [];
const check = (what, model, published, tol, source) => {
  rows.push({ what, model: Math.round(model * 100) / 100, published, tol, source });
  assert.ok(Math.abs(model - published) <= tol, `${what}: model ${model}, published ${published} +/- ${tol} (${source})`);
};
const at = (task, stim, id) => M.timeline(task, stim).events.find(e => e.id === id);
/** Time at which the node's simulated trace is highest within [a, b]. */
const peak = (task, stim, node, a, b) => {
  const tl = M.timeline(task, stim), g = M.relativeGains(tl); let best = [0, 0];
  for (let t = a; t <= b; t++) { const v = M.activity(tl, g, node, t); if (v > best[0]) best = [v, t]; }
  return best[1];
};

test('stage times: naming (Indefrey 2011)', () => {
  const s = 'Indefrey 2011', tl = M.timeline('naming', 'short');
  check('lemma retrieval starts (ms)', tl.stages[1].t0, 200, 0, s);
  check('lemma retrieval lasts (ms)', tl.stages[1].t1 - tl.stages[1].t0, 75, 0, s);
  check('word-form retrieval starts (ms)', tl.stages[2].t0, 275, 0, s);
  check('syllabification starts (ms)', tl.stages[3].t0, 355, 0, s);
  check('pSTG peak (ms)', peak('naming', 'short', 'stg', 0, 550), 320, 10, s);
  check('posterior IFG peak (ms)', peak('naming', 'short', 'ifgop', 0, 900), 500, 10, s);
  check('ventral precentral peak (ms)', peak('naming', 'short', 'vsmc', 0, 900), 600, 10, s);
  const add = M.timeline('naming', 'long').stages[3].t1 - tl.stages[3].t1;
  check('added syllabification per phoneme (ms)', add / 3, 20, 0, s);
});
test('stage times: repetition (Flinker 2015)', () => {
  const s = 'Flinker 2015', b = peak('repetition', 'word', 'ifgop', 0, 900);
  check('temporal onset (ms)', at('repetition', 'word', 'stg').on, 39, 0, s);
  check('Broca onset (ms)', at('repetition', 'word', 'ifgop').on, 240, 0, s);
  check('Broca peak (ms)', b, 340, 10, s);
  check('Broca lag behind STG (ms)', b - peak('repetition', 'word', 'stg', 0, 800), 160, 15, s);
  check('motor lag behind Broca (ms)', peak('repetition', 'word', 'prcg', 0, 1400) - b, 241, 15, s);
  check('response time, words (ms)', peak('repetition', 'word', 'vsmc', 0, 1500), 953, 10, s);
  check('response time, pseudowords (ms)', peak('repetition', 'pseudo', 'vsmc', 0, 1500), 1054, 10, s);
  const tl = M.timeline('repetition', 'word'), a = M.activity(tl, M.relativeGains(tl), 'ifgop', 953);
  check('Broca activity at speech onset', a, 0, .05, s);
});
test('stage times: reading', () => {
  for (const [k, v] of [['regular', 734], ['exception', 738], ['pseudo', 911]]) check(`response time, ${k} (ms)`, peak('reading', k, 'vsmc', 0, 1300), v, 10, 'Woolnough 2022');
  check('word response, fusiform (ms)', peak('reading', 'regular', 'vot', 0, 600), 225, 5, 'Thesen 2012');
  check('letter response, fusiform (ms)', peak('reading', 'pseudo', 'vot', 0, 600), 160, 5, 'Thesen 2012');
  check('early visual response (ms)', peak('reading', 'regular', 'occ', 0, 600), 100, 5, 'Tarkiainen 1999');
});
test('stage times: sentence', () => {
  for (const [id, v] of [['stgN', 250], ['atl', 270], ['ifgop', 300], ['ifgtri', 370]]) check(`N400 onset, ${id} (ms)`, at('sentence', 'semantic', id).on, v, 0, 'Halgren 2002');
  check('N400m peak, ventral frontal (ms)', peak('sentence', 'semantic', 'ifgtri', 0, 1000), 450, 10, 'Halgren 2002');
  const p = at('sentence', 'syntactic', 'stgP').pk; assert.ok(p >= 500 && p <= 800, 'P600 inside the 500-800 ms window');
});

test('adaptation: healthy controls and cerebellar degeneration (Parrell 2017)', () => {
  const s = 'Parrell 2017', c = M.adaptationProbes(M.DIVA_PRESETS.control), p = M.adaptationProbes(M.DIVA_PRESETS.ataxia);
  check('controls, late adaptation (Hz)', c.late, 34.7, 1.5, s);
  check('controls, washout (Hz)', c.washout, 22.9, 1.5, s);
  check('controls, within-trial compensation (Hz, from figure)', c.single, 4, 1, s);
  check('cerebellar, late adaptation (Hz)', p.late, 13.9, 1.5, s);
  check('cerebellar, washout (Hz)', p.washout, 2.8, 1.5, s);
  check('cerebellar, within-trial compensation (Hz, from figure)', p.single, 12, 1, s);
});
test('adaptation: published SimpleDIVA fits (Kearney 2020)', () => {
  for (const k of M.KEARNEY_SIMS) check(`${k.name}: compensation (%)`, M.holdCompensation(k), k.published, k.tol, 'Kearney 2020');
  check('maximum compensation = aA/(aA+aS)', -M.simpleDiva({ aA: .18, aS: .29, lambda: .14, pert: Array(2000).fill(100) }).produced.at(-1) / 100, .18 / .47, .001, 'Kearney 2020, equation');
});
test('oscillator: resonance (Assaneo & Poeppel 2018)', () => {
  const amp = M.RATES.map(f => M.responseAmplitude(f)), best = M.RATES[amp.indexOf(Math.max(...amp))];
  check('best of the five rates (syllables/s)', best, 4.5, 0, 'Assaneo & Poeppel 2018');
  const curve = M.resonance(), top = curve.reduce((a, b) => b[1] > a[1] ? b : a)[0];
  check('resonance peak (Hz)', top, 4.5, .3, 'Assaneo & Poeppel 2018');
  assert.ok(amp[3] < amp[2] && amp[4] < amp[3]);
  const own = M.oscillator(4.5, { k: 0 }).motor.slice(-500);
  assert.ok(Math.max(...own) - Math.min(...own) < 1e-3, 'no self-sustained oscillation without input');
});
test('calibration table', () => {
  if (process.env.TABLE) for (const x of rows) console.log(`| ${x.what} | ${x.model} | ${x.published} | ±${x.tol} | ${x.source} |`);
  assert.ok(rows.length > 35);
});
