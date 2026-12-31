'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../src/model.js');
const { refs } = require('../refs/refs.json');

const each = f => { for (const t in M.TASKS) for (const s in M.TASKS[t].stimuli) f(t, s, M.timeline(t, s)); };
const out = (task, stim, lesion) => { const tl = M.timeline(task, stim); return M.relativeGains(tl, lesion)[M.TASKS[task].output]; };
const L = id => M.PRESETS[id].lesion;
const parts = [...Object.keys(M.NODES), ...Object.keys(M.TRACTS)];

test('every task and stimulus runs, with no NaN, intact and under every lesion', () => {
  const lesions = [{}, ...parts.map(p => ({ [p]: 1 })), ...parts.map(p => ({ [p]: .5 })), ...Object.values(M.PRESETS).map(p => p.lesion), Object.fromEntries(parts.map(p => [p, 1]))];
  each((task, stim, tl) => {
    for (const l of lesions) {
      const g = M.relativeGains(tl, l);
      for (const k in g) assert.ok(g[k] >= 0 && g[k] <= 1 + 1e-9, `${task}/${stim} ${k} = ${g[k]}`);
      for (let t = 0; t <= tl.T; t += 100) {
        for (const n in M.NODES) { const a = M.activity(tl, g, n, t); assert.ok(a >= 0 && a <= 1, `${n} at ${t}`); }
        for (const f of Object.values(M.flows(tl, g, l, t))) assert.ok(f.level > 0 && f.level <= 1);
      }
    }
  });
});
test('timelines are well formed', () => each((task, stim, tl) => {
  const seen = new Set();
  for (const e of tl.events) {
    assert.ok(e.on < e.pk && e.pk < e.off, `${task}/${stim}/${e.id} order`);
    assert.ok(M.NODES[e.node], e.node);
    assert.ok(['reported', 'derived', 'assumed'].includes(e.basis));
    if (e.basis !== 'reported') assert.ok(e.how, `${task}/${e.id} must say how its time was set`);
    if (e.basis !== 'assumed') assert.ok(e.src, `${task}/${e.id} needs a source`);
    for (const group of e.deps) for (const a of group) if ('from' in a) {
      assert.ok(seen.has(a.from), `${task}/${e.id} uses ${a.from} before it is computed`);
      for (const t of a.via) assert.ok(M.TRACTS[t], t);
    }
    seen.add(e.id);
  }
  tl.stages.forEach((s, i) => { assert.ok(s.t1 > s.t0); if (i) assert.equal(s.t0, tl.stages[i - 1].t1); });
  assert.ok(seen.has(M.TASKS[task].output));
}));
test('every preset is classified as its syndrome', () => {
  for (const id in M.PRESETS) { const c = M.classify(L(id)); assert.equal(c.id, M.PRESETS[id].expect, `${id}: ${c.name} ${JSON.stringify(c.scores)}`); }
  assert.equal(M.classify({}).name, 'Intact');
  assert.equal(M.classify(L('broca')).aos, true);
});
test('the classifier always returns a label', () => {
  // Scan a coarse grid of lesions; the classifier must always return a label.
  for (const a of parts) for (const b of parts) { const c = M.classify({ [a]: 1, [b]: 1 }); assert.ok(c.name && Object.values(c.scores).every(Number.isFinite)); }
});
test('lesions lower activity only downstream', () => each((task, stim, tl) => {
  for (const p of parts) {
    const g = M.relativeGains(tl, { [p]: 1 }), hit = new Set();
    for (const e of tl.events) {
      const reach = e.node === p || e.deps.some(gr => gr.some(a => a.from && (hit.has(a.from) || a.via.includes(p))));
      if (reach) hit.add(e.id); else assert.ok(Math.abs(g[e.id] - 1) < 1e-12, `${task}/${stim}: ${p} changed ${e.id}`);
    }
  }
}));
test('more damage never raises activity', () => each((task, stim, tl) => {
  for (const p of parts) { const h = M.gains(tl, { [p]: .5 }), f = M.gains(tl, { [p]: 1 }), o = M.gains(tl); for (const k in o) assert.ok(f[k] <= h[k] + 1e-12 && h[k] <= o[k] + 1e-12); }
}));
test('alternative routes are preserved', () => {
  assert.ok(out('naming', 'short', { afl: 1 }) >= .8, 'naming survives loss of the long arcuate segment');
  assert.ok(out('naming', 'short', { afa: 1 }) >= .99);
  assert.ok(out('naming', 'short', { afl: 1, afa: 1 }) <= .21, 'but not of both dorsal routes');
  assert.ok(out('sentence', 'semantic', { ifof: 1 }) > .7 && out('sentence', 'semantic', { uf: 1 }) > .99);
  assert.equal(out('sentence', 'semantic', { ifof: 1, uf: 1 }), 0);
  assert.equal(out('repetition', 'word', { hg: 1 }), 1, 'Heschl ablation spares repetition (Hamilton 2021)');
});
test('clinical dissociations follow from the graph', () => {
  // Reading dissociations: lexical route for exception words, sublexical for pseudowords.
  assert.ok(out('reading', 'exception', { ifof: 1 }) <= .21); assert.equal(out('reading', 'pseudo', { ifof: 1 }), 1);
  assert.ok(out('reading', 'pseudo', { ips: 1 }) <= .21); assert.equal(out('reading', 'exception', { ips: 1 }), 1);
  assert.equal(out('reading', 'regular', { ips: 1 }), 1);
  // Pure alexia: reading fails, everything else is spared; either lesion alone is not enough.
  assert.ok(out('reading', 'regular', L('alexia')) <= .21); assert.equal(out('naming', 'short', L('alexia')), 1); assert.equal(out('repetition', 'word', L('alexia')), 1);
  assert.ok(out('reading', 'regular', { spl: 1 }) === 1 && out('reading', 'regular', { occ: 1 }) === 1);
  // Transcortical syndromes spare repetition.
  assert.equal(out('repetition', 'word', L('tcm')), 1); assert.ok(out('naming', 'short', L('tcm')) < .6);
  assert.equal(out('repetition', 'word', L('tcs')), 1); assert.ok(out('sentence', 'semantic', L('tcs')) < .1);
  // Conduction: repetition down, comprehension spared.
  assert.ok(out('repetition', 'pseudo', L('conduction')) < .7); assert.equal(out('sentence', 'semantic', L('conduction')), 1);
});
test('profile follows 1 - product(1 - w x lesion)', () => {
  assert.ok(Math.abs(M.profile({ spt: 1, smg: .5 }).repetition - (1 - (1 - .55) * (1 - .35 * .5))) < 1e-12);
  for (const p of parts) { assert.ok(M.WEIGHTS[p], `weights for ${p}`); for (const d in M.WEIGHTS[p]) assert.ok(d in M.DOMAINS); }
});
test('every part has a card with 2-4 evidence lines, and every claim id exists', () => {
  const used = new Set(), claim = (c, where) => { const [k, i] = c.split('.'); assert.ok(refs[k]?.claims[i], `${where}: ${c}`); used.add(k); };
  for (const [id, n] of Object.entries({ ...M.NODES, ...M.TRACTS })) {
    for (const f of ['name', 'short', 'role', 'damage']) assert.ok(n[f], `${id}.${f}`);
    assert.ok(n.ev.length >= 2 && n.ev.length <= 4, id); n.ev.forEach(c => claim(c, id));
  }
  each((t, s, tl) => { for (const x of [...tl.stages, ...tl.marks, ...tl.events]) if (x.src) claim(x.src, `${t}/${s}`); });
  for (const p of Object.values(M.PRESETS)) p.src.forEach(c => claim(c, p.name));
  for (const p of Object.values(M.DIVA_PRESETS)) claim(p.src, p.name);
  for (const k in M.EXTRA_EV) M.EXTRA_EV[k].forEach(c => claim(c, k));
  assert.deepEqual(Object.keys(refs).filter(k => !used.has(k)), [], 'references that the page never uses');
});
test('references are complete', () => {
  for (const [k, x] of Object.entries(refs)) {
    for (const f of ['first', 'authors', 'year', 'title', 'journal', 'doi']) assert.ok(x[f], `${k}.${f}`);
    assert.ok(['full text', 'abstract', 'not read'].includes(x.depth), k);
  }
});
test('simulators stay finite across the slider ranges', () => {
  for (const aA of [0, .5, 1]) for (const aS of [0, .5, 1]) for (const lambda of [0, .5, 1])
    assert.ok(M.simpleDiva({ aA, aS, lambda, pert: M.schedule([30, 0, 90, 50], -300) }).produced.every(Number.isFinite));
  for (const f of [1, 9]) for (const tau of [30, 90]) for (const k of [0, 2]) assert.ok(Number.isFinite(M.responseAmplitude(f, { tau, k })));
});
