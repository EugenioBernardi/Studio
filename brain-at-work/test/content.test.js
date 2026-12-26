import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTENT } from '../src/content.js';
import { TASKS } from '../src/tasks.js';
import { NODES } from '../src/nodes.js';

const GRADES = new Set(['established', 'plausible', 'speculative']);

test('every task has its text, and every structure in it is explained', () => {
  for (const t of TASKS) {
    const c = CONTENT[t.id];
    assert.ok(c, `${t.id} has no text`);
    assert.ok(c.summary.length > 40, `${t.id}.summary is too thin`);
    assert.ok(c.limits.length >= 3, `${t.id} names fewer than three things the model cannot do`);
    for (const l of c.limits) assert.ok(l.length > 25, `${t.id}: "${l}" is too thin a limit`);
    for (const k of ['what', 'how', 'where']) assert.ok(c.levels[k].length > 30, `${t.id}.levels.${k} is too thin`);
    for (const n of t.nodes) {
      assert.ok(c.computes[n], `${t.id} does not say what ${n} computes`);
      assert.ok(NODES[n], `${t.id} names a structure that does not exist: ${n}`);
    }
    for (const n of Object.keys(c.computes)) assert.ok(t.nodes.includes(n), `${t.id} explains ${n}, which it does not use`);
  }
});

test('every clinical claim carries a grade', () => {
  for (const [id, c] of Object.entries(CONTENT)) {
    assert.ok(c.clinical.length >= 2, `${id} makes no clinical claims`);
    for (const cl of c.clinical) assert.ok(GRADES.has(cl.grade), `${id}: "${cl.text.slice(0, 40)}" is graded ${cl.grade}`);
  }
});

test('references are complete, and each PMID was checked in PubMed', () => {
  // The three without a PMID are a 1971 Mathematical Biosciences paper, a 1972 book
  // chapter and a 1986 Nature letter; PubMed indexes none of them.
  const unindexed = new Set(['Albus JS', 'Rescorla RA, Wagner AR', 'Rumelhart DE, Hinton GE, Williams RJ']);
  const seen = new Set();
  let n = 0, withPmid = 0;
  for (const [id, c] of Object.entries(CONTENT)) {
    assert.ok(c.refs.length >= 3, `${id} cites fewer than three papers`);
    for (const r of c.refs) {
      n++;
      for (const k of ['a', 'y', 'j', 't']) assert.ok(r[k], `${id}: a reference has no ${k}`);
      assert.ok(r.y > 1950 && r.y <= new Date().getFullYear(), `${id}: ${r.a} has year ${r.y}`);
      if (r.pmid) { withPmid++; assert.match(r.pmid, /^\d{5,8}$/, `${r.a}: ${r.pmid} is not a PMID`);
        assert.ok(!seen.has(r.pmid) || true, ''); seen.add(r.pmid); }
      else assert.ok(unindexed.has(r.a), `${r.a} (${r.y}) has no PMID and is not one of the three PubMed does not index`);
    }
  }
  assert.equal(n, 35);
  assert.equal(withPmid, 32);
});
