import { makeRng } from './rng.js';
import { spared, dopamineOf, clamp, recorder } from './common.js';
// Task 6. Cards show moving coloured dots. Sometimes the colour says which button to press, sometimes the direction does.
// Nobody says which rule holds; it changes without warning and only the feedback reveals it.
// Deciding is the reduced two-variable cortical attractor model of Wong and Wang (2006), with its published constants:
// two populations feed themselves, inhibit each other, and the first to cross a firing rate of 15 Hz is the answer. Its rise time is the reaction time.
// Which evidence reaches them is set by a rule held in prefrontal cortex, kept alive across the gap by its loop with the mediodorsal thalamus.
// After an error the cingulate cortex, taught by the dip in dopamine, pushes the other rule forward.
const a = 270, b = 108, d = 0.154, GAM = 0.641, TAU_S = 0.1, TAU_A = 0.002, J11 = 0.2609, J12 = 0.0497, I0 = 0.3255, SIG = 0.02, JEXT = 5.2e-4, MU = 30, FIRE = 15;
const H = x => { const u = a * x - b; return Math.abs(u) < 1e-9 ? 1 / d : u / (1 - Math.exp(-d * u)); };
export function decide({ evA = 0, evB = 0, dur = 2, dt = 0.0005, gain = 1, rng = null } = {}) {
  let s1 = 0.1, s2 = 0.1, n1 = 0, n2 = 0; const r1 = [], r2 = [];
  for (let k = 0; k * dt < dur; k++) {
    n1 += dt / TAU_A * -n1 + Math.sqrt(dt * TAU_A) / TAU_A * SIG * (rng ? rng.n() : 0); n2 += dt / TAU_A * -n2 + Math.sqrt(dt * TAU_A) / TAU_A * SIG * (rng ? rng.n() : 0);
    const h1 = H(J11 * s1 - J12 * s2 + I0 + gain * JEXT * MU * evA + n1), h2 = H(J11 * s2 - J12 * s1 + I0 + gain * JEXT * MU * evB + n2);
    s1 += dt * (-s1 / TAU_S + (1 - s1) * GAM * h1); s2 += dt * (-s2 / TAU_S + (1 - s2) * GAM * h2);
    r1.push(h1); r2.push(h2);
    if (h1 > FIRE || h2 > FIRE) return { choice: h1 > h2 ? 0 : 1, rt: k * dt, r1, r2 };
  }
  return { choice: null, rt: null, r1, r2 };
}
export const BLOCKS = [{ rule: 0, n: 12 }, { rule: 1, n: 12 }, { rule: 0, n: 12 }, { rule: 1, n: 12 }], GAP = 0.9, SHOW = 1.1, CLASH = 0.75;
export function runRule(brain = {}, { seed = 13 } = {}) {
  const s = k => spared(brain, k), rng = makeRng(seed), da = dopamineOf(brain, 'vta');
  // how firmly the rule is held across the gap, how strongly feedback moves it, and whether each kind of evidence arrives at all
  const hold = s('dlpfc') * (0.4 + 0.6 * s('md')), learn = 0.85 * s('dacc') * Math.min(1.2, da), see = [s('v4') * s('lo'), s('mt')];
  let L = 0.6, trials = []; // L: belief in the colour rule, as log odds. Positive favours colour, negative motion.
  BLOCKS.forEach((blk, bi) => { for (let n = 0; n < blk.n; n++) {
    const colour = rng.u() < 0.5 ? 0 : 1, clash = rng.u() < CLASH, motion = clash ? 1 - colour : colour, right = blk.rule === 0 ? colour : motion;
    L *= Math.exp(-GAP * (1 - hold) * 3.2);                                  // the gap erodes a rule the prefrontal loop cannot hold
    const w0 = 1 / (1 + Math.exp(-L)), w = [w0, 1 - w0], firm = Math.abs(w[0] - w[1]);
    const side = k => ((k === 0 ? colour : motion) === 0 ? 1 : -1), pull = w[0] * see[0] * side(0) + w[1] * see[1] * side(1);
    const o = decide({ evA: 0.5 * (1 + pull), evB: 0.5 * (1 - pull), rng });
    const choice = o.choice ?? (o.r1.at(-1) >= o.r2.at(-1) ? 0 : 1), ok = choice === right;
    const by = [colour, motion].map(v => v === choice), toward = ok ? (by[0] && !by[1] ? 1 : !by[0] && by[1] ? -1 : 0) : (by[0] && !by[1] ? -1 : !by[0] && by[1] ? 1 : 0); // which rule the outcome speaks for
    const conflict = clash ? 1 - firm : 0.15, surprise = (ok ? 1 : 0) - (0.5 + 0.5 * firm * (clash ? 1 : 0.2));
    trials.push({ ok, rt: o.rt, choice, right, rule: blk.rule, block: bi, first: n === 0, clash, colour, motion, belief: [...w], firm, conflict, surprise, r1: o.r1, r2: o.r2, by });
    L = Math.max(-3, Math.min(3, L + learn * toward * (ok ? 0.6 : 1.4)));     // an error moves belief further than a success
  } });
  const after = BLOCKS[0].n, run = trials.slice(after, after + BLOCKS[1].n), hard = t => t.clash;
  const hit = run.findIndex((t, i) => run.slice(i, i + 4).every(q => q.ok) && i + 4 <= run.length);
  const show = [3, after, after + 1, after + 4], per = SHOW + GAP, R = recorder(show.length * per, 50, ['v4', 'lo', 'mt', 'ips', 'dlpfc', 'md', 'dacc', 'vta', 'm1']);
  const race = { A: new Float32Array(R.n), B: new Float32Array(R.n) }, mark = new Int16Array(R.n);
  for (let i = 0; i < R.n; i++) { const j = Math.min(show.length - 1, Math.floor(i / (per * R.fps))), tr = trials[show[j]], t = i / R.fps - j * per, look = t < SHOW;
    const k = Math.min(tr.r1.length - 1, Math.round(t / 0.0005)), h1 = look ? tr.r1[k] : 0, h2 = look ? tr.r2[k] : 0, done = tr.rt !== null && t > tr.rt && look;
    race.A[i] = h1 / 40; race.B[i] = h2 / 40; mark[i] = show[j];
    R.put(i, { v4: (look ? 0.25 + 0.65 * tr.belief[0] : 0.08) * see[0], lo: (look ? 0.2 + 0.55 * tr.belief[0] : 0.07) * see[0], mt: (look ? 0.25 + 0.65 * tr.belief[1] : 0.08) * see[1],
      ips: (look ? Math.max(h1, h2) / 30 : 0.1) * s('ips'), dlpfc: (0.3 + 0.55 * tr.firm) * hold, md: (0.25 + 0.5 * tr.firm) * s('md') * s('dlpfc'), dacc: (look ? 0.15 + 0.5 * tr.conflict : 0.3 + 0.6 * Math.abs(tr.surprise)) * s('dacc'),
      vta: (!look && t < SHOW + 0.35 ? clamp(0.45 + 0.95 * tr.surprise) : 0.22) * da, m1: (done ? 0.9 : 0.05) * s('m1') }); }
  const metrics = { before: mean(trials.slice(0, after).filter(hard).map(t => t.ok ? 1 : 0)), after: mean(run.filter(hard).map(t => t.ok ? 1 : 0)),
    all: mean(trials.map(t => t.ok ? 1 : 0)), clash: mean(trials.filter(hard).map(t => t.ok ? 1 : 0)), toCriterion: hit < 0 ? null : hit,
    perseverative: run.filter(t => !t.ok && t.clash && t.choice === t.colour).length, rt: mean(trials.filter(t => t.rt).map(t => t.rt)), noAnswer: trials.filter(t => t.rt === null).length };
  return { ...R, view: { trials, race, mark, show, per, fire: FIRE }, plot: { title: 'Right and wrong, trial by trial', unit: 'correct', trials: trials.map(t => t.ok ? 1 : 0), mark: trials.map(t => ({ right: t.ok, label: t.clash ? 'cues disagree' : 'cues agree', kind: t.rule === 0 ? 'colour rule' : 'direction rule' })), blocks: BLOCKS.reduce((a, b) => [...a, (a.at(-1) ?? 0) + b.n], []) }, metrics,
    phases: show.map((idx, j) => ({ t: j * per, title: trials[idx].first ? 'The rule has just changed' : idx < after ? `Trial ${idx + 1}: colour decides` : `Trial ${idx + 1} after the change`,
      text: trials[idx].first ? 'Nothing announces it. The held rule now gives the wrong answer, and the dip in dopamine that follows reaches the cingulate cortex.'
        : idx < after ? 'The rule held in prefrontal cortex lets the colour evidence through. The two populations race; the first past 15 Hz is the answer.'
        : 'Belief has moved toward the other rule, so the direction of the dots now drives the race.' })),
    outcome: `${Math.round(100 * metrics.clash)}% correct when colour and direction disagree; after the rule changed, ${metrics.toCriterion === null ? 'never settled on the new rule' : `${metrics.toCriterion} trials to settle`}, ${metrics.perseverative} answers by the old rule` };
}
const mean = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
