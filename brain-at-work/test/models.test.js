// Every model, intact and with every structure it names lesioned, plus the published results each one is meant to reproduce.
// Run: node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NODES } from '../src/nodes.js';
import { runSequence } from '../models/sequence.js';
import { runReach, oneReach } from '../models/reach.js';
import { runRelay, oneTouch } from '../models/relay.js';
import { runPlace } from '../models/place.js';
import { runThreat } from '../models/threat.js';
import { runRule, decide } from '../models/rule.js';
import { runVision } from '../models/vision-task.js';
import { runMeaning } from '../models/meaning.js';
import { makeRng } from '../models/rng.js';
import { TASKS as SHOWN } from '../src/tasks.js';

export const TASKS = { sequence: runSequence, reach: runReach, relay: runRelay, place: runPlace, threat: runThreat, rule: runRule, vision: runVision, meaning: runMeaning };
const finite = v => Number.isFinite(v);

test('every task runs intact and gives activity in 0..1 for every node it records', () => {
  for (const [name, run] of Object.entries(TASKS)) {
    const r = run({});
    assert.ok(r.n > 0 && r.fps > 0 && r.dur > 0, `${name}: no recording`);
    for (const [node, a] of Object.entries(r.act)) {
      assert.ok(NODES[node], `${name}: records unknown node ${node}`);
      assert.equal(a.length, r.n, `${name}/${node}: wrong length`);
      for (let i = 0; i < a.length; i++) assert.ok(finite(a[i]) && a[i] >= 0 && a[i] <= 1, `${name}/${node} at frame ${i}: ${a[i]}`);
    }
    assert.ok(r.phases.length > 0 && r.phases.every(p => finite(p.t) && p.title && p.text), `${name}: bad phases`);
    assert.ok(typeof r.outcome === 'string' && r.outcome.length > 10, `${name}: no outcome`);
    for (const [k, v] of Object.entries(r.metrics)) assert.ok(v === null || typeof v === 'string' || typeof v === 'object' || finite(v), `${name}: metric ${k} is ${v}`);
  }
});

test('lesioning any one structure a task uses, at any severity, never breaks it', () => {
  for (const [name, run] of Object.entries(TASKS)) {
    const nodes = Object.keys(run({}).act);
    for (const node of nodes) for (const severity of [0.35, 0.7, 1]) {
      const r = run({ lesions: { [node]: severity } });
      for (const [other, a] of Object.entries(r.act)) for (let i = 0; i < a.length; i++)
        assert.ok(finite(a[i]) && a[i] >= 0 && a[i] <= 1, `${name}: lesion ${node}@${severity} gave ${other}[${i}] = ${a[i]}`);
      assert.ok(typeof r.outcome === 'string' && r.outcome.length > 5, `${name}: lesion ${node} left no outcome`);
      for (const [k, v] of Object.entries(r.metrics)) assert.ok(v === null || typeof v === 'string' || typeof v === 'object' || finite(v), `${name}: lesion ${node}@${severity} made metric ${k} ${v}`);
    }
  }
});

test('lesioning a structure a task does not use changes nothing in it', () => {
  for (const [name, run] of Object.entries(TASKS)) {
    const used = new Set(Object.keys(run({}).act)), spare = Object.keys(NODES).filter(k => !used.has(k));
    if (!spare.length) continue;
    const base = run({}), off = run({ lesions: Object.fromEntries(spare.map(k => [k, 1])) });
    assert.deepEqual(off.metrics, base.metrics, `${name}: structures it does not use changed its result`);
  }
});

test('dopamine between 0 and 1.5 never breaks a task', () => {
  for (const [name, run] of Object.entries(TASKS)) for (const dopamine of [0, 0.3, 0.6, 1, 1.5]) {
    const r = run({ dopamine });
    for (const [node, a] of Object.entries(r.act)) for (let i = 0; i < a.length; i++)
      assert.ok(finite(a[i]) && a[i] >= 0 && a[i] <= 1, `${name}: dopamine ${dopamine} gave ${node}[${i}] = ${a[i]}`);
  }
});

test('the same brain always gives the same run', () => {
  for (const [name, run] of Object.entries(TASKS)) {
    const brain = { lesions: { gpe: 0.5 }, dopamine: 0.8 }, a = run(brain), b = run(brain);
    assert.deepEqual(b.metrics, a.metrics, `${name}: metrics differ between identical runs`);
    for (const node of Object.keys(a.act)) assert.deepEqual(Array.from(b.act[node]), Array.from(a.act[node]), `${name}/${node}: activity differs between identical runs`);
  }
});

// ---- the published results each model has to reproduce ----

test('sequence: dopamine sets whether the sequence is released, and deep brain stimulation restores it', () => {
  assert.equal(runSequence({}).metrics.correct, 5, 'healthy brain should release all five');
  assert.ok(runSequence({ dopamine: 1.5 }).metrics.finish < runSequence({}).metrics.finish, 'more dopamine should be faster');
  assert.ok(runSequence({ dopamine: 0.6 }).metrics.finish > runSequence({}).metrics.finish, 'less dopamine should be slower');
  assert.equal(runSequence({ dopamine: 0.4 }).metrics.correct, 0, 'at 0.4 of normal dopamine nothing should be released');
  assert.equal(runSequence({ dopamine: 0.4 }, { dbs: true }).metrics.correct, 5, 'stimulation of the subthalamic nucleus should restore it');
  assert.equal(runSequence({ lesions: { snc: 1 } }).metrics.correct, 0, 'without the substantia nigra there should be no movement');
  assert.equal(runSequence({ lesions: { sma: 1 } }, { cued: true }).metrics.correct, 5, 'an external cue should bypass the lost internal sequence');
});

test('reach: the cerebellum predicts the arm; the olive teaches it', () => {
  assert.ok(oneReach({ predict: 1 }).swing < 1, 'with prediction the hand should settle');
  assert.ok(oneReach({ predict: 0 }).swing > 3, 'without prediction, feeding back a 100 ms old position should make it swing');
  const ok = runReach({}), cbx = runReach({ lesions: { cbx: 1 } }), io = runReach({ lesions: { io: 1 } }), s1 = runReach({ lesions: { s1: 1 } });
  assert.ok(Math.abs(ok.metrics.late) < 3, 'a healthy brain should adapt to the prism');
  assert.ok(ok.metrics.after < -8, 'and show an aftereffect the other way when it comes off');
  assert.ok(cbx.metrics.swing > 3 && Math.abs(cbx.metrics.late) > 8, 'without cerebellar cortex: tremor and no adaptation');
  assert.ok(io.metrics.swing < 1 && Math.abs(io.metrics.late) > 8 && Math.abs(io.metrics.after) < 3, 'without the olive: steady but unable to learn, and no aftereffect');
  assert.ok(Math.abs(s1.metrics.knocked) > 8 && Math.abs(s1.metrics.late) < 3, 'without sensation: an uncorrected knock but intact adaptation');
});

test('relay: the first cortical response is graded, what is felt is all-or-none', () => {
  const ok = runRelay({});
  assert.ok(ok.metrics.linear > 0.9, 'the first cortical response should grow with the strength of the touch');
  assert.equal(ok.metrics.falseAlarm, 0, 'nothing should be felt when nothing is given');
  assert.equal(ok.metrics.feltAtTop, 1, 'a firm touch should always be felt');
  assert.ok(ok.metrics.weakFelt < 0.3, 'a weak touch should usually not be');
  const s2 = runRelay({ lesions: { s2: 1 } }), pfc = runRelay({ lesions: { dlpfc: 1 } }), cl = runRelay({ lesions: { cl: 1 } });
  assert.ok(s2.metrics.peakAtTop > 0.05 && s2.metrics.feltAtTop === 0, 'the cortex can answer a touch that is never felt');
  assert.ok(pfc.metrics.peakAtTop > 0.5 && pfc.metrics.threshold > ok.metrics.threshold, 'losing the prefrontal end of the loop should raise the threshold, not the first response');
  assert.ok(cl.metrics.threshold > ok.metrics.threshold, 'the intralaminar nuclei should set how excitable the cortex is');
  assert.ok(runRelay({ lesions: { vpl: 1 } }).metrics.peakAtTop < 0.01, 'without the relay nucleus nothing reaches the cortex');
});

test('place: the dentate gyrus separates places, CA3 replays them in order', () => {
  const ok = runPlace({});
  assert.ok(ok.metrics.fields > 20, 'a healthy hippocampus should hold place cells');
  assert.ok(ok.metrics.order > 0.8, 'replay should follow the order of the walk');
  assert.ok(ok.metrics.compress > 8 && ok.metrics.compress < 40, 'and run roughly ten to twenty times faster than walking');
  const dg = runPlace({ lesions: { dg: 1 } });
  assert.ok(dg.metrics.overlap > ok.metrics.overlap * 1.8, 'without the dentate gyrus, nearby places should share far more cells');
  assert.ok(runPlace({ lesions: { ca3: 1 } }).metrics.order === null, 'without CA3 there should be no replay');
  assert.ok(runPlace({ lesions: { ec: 1 } }).metrics.fields < 4, 'without entorhinal input there should be no map');
  assert.ok(runPlace({ lesions: { ca1: 1 } }).metrics.relayed < 0.5, 'without CA1 the replay cannot leave the hippocampus');
});

test('threat: learning needs the lateral nucleus, freezing needs the central nucleus, safety needs prefrontal cortex', () => {
  const ok = runThreat({});
  assert.ok(ok.metrics.engram > 0.6, 'a tone paired with shock should come to drive freezing');
  assert.ok(ok.metrics.other < 0.2, 'another tone should not');
  assert.ok(ok.metrics.safe < 0.25, 'extinction in the training room should work');
  assert.ok(ok.metrics.elsewhere > ok.metrics.safe * 2, 'and the fear should return in another room');
  assert.ok(runThreat({ lesions: { la: 1 } }).metrics.engram < 0.2, 'without the lateral nucleus nothing is learned');
  assert.ok(runThreat({ lesions: { pb: 1 } }).metrics.engram < 0.3, 'without the shock pathway there is nothing to learn from');
  const ce = runThreat({ lesions: { ce: 1 } });
  assert.ok(ce.metrics.learned === 0 && ce.metrics.engram > 0.6, 'without the central nucleus the memory is still written but nothing freezes');
  assert.ok(runThreat({ lesions: { pag: 1 } }).metrics.learned === 0 && runThreat({ lesions: { pag: 1 } }).metrics.engram > 0.6, 'the same for the periaqueductal grey, one step further out');
  assert.ok(runThreat({ lesions: { vmpfc: 1 } }).metrics.safe > ok.metrics.safe * 2, 'without ventromedial prefrontal cortex, extinction does not hold');
  assert.ok(runThreat({ lesions: { ca1: 1 } }).metrics.elsewhere < ok.metrics.elsewhere * 0.5, 'without the hippocampus the fear does not return with the room');
});

test('rule: the decision is Wong and Wang 2006, the rule is prefrontal, the switch is cingulate', () => {
  const rng = makeRng(2), run = c => { let n = 0, rt = 0, right = 0; for (let i = 0; i < 40; i++) { const o = decide({ evA: 1 + c, evB: 1 - c, rng }); if (o.rt !== null) { n++; rt += o.rt; right += o.choice === 0 ? 1 : 0; } } return { n, rt: rt / n, right: right / n }; };
  const easy = run(0.4), hard = run(0.05);
  assert.ok(easy.right > 0.95 && hard.right < 0.95, 'accuracy should rise with the evidence');
  assert.ok(easy.rt < hard.rt, 'and reaction time should fall with it');
  const ok = runRule({}), dacc = runRule({ lesions: { dacc: 1 } }), mt = runRule({ lesions: { mt: 1 } }), low = runRule({ dopamine: 0.3 });
  assert.ok(ok.metrics.before > 0.85, 'once the rule is known, trials where the two cues disagree should be right');
  assert.ok(ok.metrics.toCriterion !== null && ok.metrics.toCriterion <= 6, 'and the new rule should be found within a few trials');
  assert.ok(dacc.metrics.toCriterion === null && dacc.metrics.perseverative > ok.metrics.perseverative, 'without the cingulate cortex the old rule is kept');
  assert.ok(low.metrics.perseverative > ok.metrics.perseverative, 'too little dopamine should do the same');
  assert.ok(mt.metrics.before > 0.85 && mt.metrics.after < 0.5, 'without area MT the direction rule cannot be used, but the colour rule still can');
});

test('vision: naming and direction come apart', () => {
  const ok = runVision({});
  assert.equal(ok.metrics.correct, ok.view.trials.length, 'every shape should be named correctly');
  assert.ok(ok.metrics.dirError < 10, 'and the direction read within ten degrees');
  const lo = runVision({ lesions: { lo: 1 } }), mt = runVision({ lesions: { mt: 1 } });
  assert.ok(lo.metrics.named === 0 && lo.metrics.dirError < 10, 'without lateral occipital cortex: no naming, direction intact');
  assert.ok(mt.metrics.correct === ok.metrics.correct && mt.metrics.dirError === null, 'without MT: naming intact, no direction');
  assert.ok(runVision({ lesions: { lgn: 1 } }).metrics.named === 0, 'without the lateral geniculate nothing is seen at all');
});

test('meaning: hub damage is graded and general; spoke damage is specific to one sense', () => {
  const ok = runMeaning({});
  assert.ok(ok.metrics.fromSight === 1, 'a healthy network should name everything it sees');
  const mild = runMeaning({ lesions: { hub: 0.4 } }), bad = runMeaning({ lesions: { hub: 0.7 } });
  assert.ok(mild.metrics.fromSight >= bad.metrics.fromSight, 'naming should fall as the hub is worn down');
  assert.ok(mild.metrics.gap > 0, 'at mild damage the shared features of the category should outlast the distinctive ones');
  assert.ok(mild.metrics.category >= mild.metrics.fromSight, 'and the category should outlast the name');
  assert.ok(mild.metrics.oddNamed <= mild.metrics.typicalNamed, 'atypical members should go first');
  const sight = runMeaning({ lesions: { lo: 1 } }), word = runMeaning({ lesions: { wrd: 1 } });
  assert.ok(sight.metrics.fromSight === 0 && sight.metrics.fromSound > 0.5, 'losing the visual spoke should leave naming from sound');
  assert.ok(word.metrics.fromSight === 0 && word.metrics.shared === 1, 'losing the name spoke should leave the meaning intact');
});

test('the structures a task only watches are named as such, and no others', () => {
  // The page tells the reader which structures it draws but gives no causal role. That claim has to
  // be exactly true: every one of them must leave the behaviour alone, and every other must not.
  for (const t of SHOWN) {
    const base = JSON.stringify(t.run({ lesions: {}, dopamine: 1 }, t.options || {}).metrics);
    const inert = t.nodes.filter(n => JSON.stringify(t.run({ lesions: { [n]: 1 }, dopamine: 1 }, t.options || {}).metrics) === base);
    assert.deepEqual(inert.sort(), [...(t.watching || [])].sort(),
      `${t.id}: lesioning ${inert.join(', ') || 'nothing'} leaves the behaviour unchanged, but the page says ${(t.watching || []).join(', ') || 'none'}`);
  }
});

test('every lesion is visible on the brain', () => {
  // Whatever a lesion does to the behaviour, the structure itself must go dark; otherwise clicking
  // it looks as though nothing happened at all.
  const total = r => Object.entries(r.act).map(([k, v]) => k + ':' + Array.from(v).reduce((a, b) => a + b, 0).toFixed(6)).join('|');
  for (const t of SHOWN) {
    const base = total(t.run({ lesions: {}, dopamine: 1 }, t.options || {}));
    for (const n of t.nodes)
      assert.notEqual(total(t.run({ lesions: { [n]: 1 }, dopamine: 1 }, t.options || {})), base, `${t.id}: lesioning ${n} changes nothing on the brain`);
  }
});
