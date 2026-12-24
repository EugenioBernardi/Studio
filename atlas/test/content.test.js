// Checks every page's text and runs every preset and slider limit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { MODELS, REFS, ROWS, ROUTES, THUMBS } from '../src/content.js';
import { LEVELS } from '../src/levels.js';
const ids = Object.keys(MODELS), known = new Set(ids), used = new Set();
test('Map, routes, links, references, levels and companions are complete', () => {
  assert.deepEqual(ROWS.flatMap(r => r.slice(1)).filter(c => typeof c === 'string').sort(), [...ids].sort());
  for (const r of ROWS) assert.equal(r.length, 5, r[0]);
  for (const r of ROUTES) for (const id of r[2]) assert.ok(known.has(id), id);
  for (const id of ids) { const m = MODELS[id];
    assert.equal(LEVELS[id]?.length, 3, id + ' levels'); assert.ok(THUMBS[id], id + ' preview'); assert.ok(existsSync(new URL(`../companions/${id}.Rmd`, import.meta.url)), id + ' companion');
    for (const [to] of m.links) assert.ok(known.has(to) && to !== id, `${id} links to ${to}`);
    for (const k of [...m.refs, ...m.clinic.flatMap(c => c[2])]) { assert.ok(REFS[k], `${id} cites ${k}`); used.add(k); }
    for (const [lv, , r] of m.clinic) { assert.ok(['Established', 'Plausible', 'Speculative'].includes(lv)); assert.ok(r.length, id + ' claim without a source'); } }
  assert.deepEqual(Object.keys(REFS).filter(k => !used.has(k)), [], 'unused references');
});
for (const id of ids) test(`${id}: every preset and slider limit gives finite charts and clean text`, () => {
  const m = MODELS[id], d = Object.fromEntries(m.sliders.map(s => [s.id, s.value])), cases = [d, ...m.presets.map(q => ({ ...d, ...q[1] }))];
  for (const s of m.sliders) for (const v of [s.min, s.max]) for (const q of [d, { ...d, ...m.presets.at(-1)[1] }]) cases.push({ ...q, [s.id]: v });
  for (const [name, q] of m.presets) for (const k in q) { const s = m.sliders.find(x => x.id === k); assert.ok(s && q[k] >= s.min && q[k] <= s.max, `${name}: ${k}`); }
  for (const p of cases) { const r = m.run({ ...p }), at = JSON.stringify(p); assert.doesNotMatch(JSON.stringify([r.say, r.read]), /NaN|undefined|Infinity/, at);
    for (const c of r.charts) { if (c.grids) continue; assert.ok([...c.xr, ...c.yr].every(Number.isFinite), at + c.title); for (const s of c.series) assert.ok((s.lines ? s.lines.flat(2) : [...s.x, ...s.y]).every(Number.isFinite), `${at} ${c.title} ${s.name}`);
      assert.ok(!('bars' in c), c.title + ': bars belongs to a series, not a chart');
      for (const s of c.series) if (s.bars) assert.equal(typeof s.bars, 'number', c.title + ': bars is a width'); } }
});
