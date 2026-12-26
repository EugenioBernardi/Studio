import { makeRng } from './rng.js';
import { spared, recorder } from './common.js';
// Task 4. Walk a corridor once, then rest.
// Grid cells in the entorhinal cortex fire in a repeating pattern along the corridor: alone, each one is ambiguous.
// The dentate gyrus makes the combination sparse, so that nearby places get separate sets of cells (pattern separation),
// and CA3 cells inherit single place fields. Walking lays down forward links between the CA3 cells that follow one another, through
// a learning rule that is sensitive to their order. At rest a cue at one end sets that chain running by itself: a replay,
// faster than the walk, that CA1 passes to the subiculum and the anterior thalamus.
export const SPOTS = 60, LEN = 180, NGRID = 60, NDG = 400, NCA3 = 80, WALK = 6, REST = 3.2, QUIET = 1.4, BURST = 0.28; // the replay is one short burst inside the rest
const MODULES = [28, 40, 58, 84], ACTIVE_DG = 0.03, ACTIVE_CA3 = 0.08;
const kbest = (v, k) => { const o = [...v.keys()].sort((a, b) => v[b] - v[a]).slice(0, k); return o; };
export function buildMap(brain = {}, seed = 5) {
  const s = k => spared(brain, k), rng = makeRng(seed);
  const grid = [], phase = [], mod = [];
  for (let i = 0; i < NGRID; i++) { mod.push(MODULES[i % MODULES.length]); phase.push(rng.u()); }
  const gridAt = x => { const v = new Float64Array(NGRID); for (let i = 0; i < NGRID; i++) v[i] = s('ec') * (0.5 + 0.5 * Math.cos(2 * Math.PI * (x / mod[i] - phase[i]))) ** 3; return v; };
  for (let p = 0; p < SPOTS; p++) grid.push(gridAt(p * LEN / (SPOTS - 1)));
  // dentate and CA3 take random mixtures of their input; how many may fire at once is set by inhibition, and that is what separates places
  const wDG = Array.from({ length: NDG }, () => Float64Array.from({ length: NGRID }, () => rng.u()));
  const wCA = Array.from({ length: NCA3 }, () => Float64Array.from({ length: NDG }, () => rng.u() < 0.08 ? rng.u() : 0));
  const sparse = ACTIVE_DG / Math.max(0.08, s('dg')), kDG = Math.min(NDG, Math.max(1, Math.round(sparse * NDG))), kCA = Math.max(1, Math.round(ACTIVE_CA3 * NCA3));
  const dgOf = g => { const v = new Float64Array(NDG); for (let i = 0; i < NDG; i++) { let a = 0; for (let j = 0; j < NGRID; j++) a += wDG[i][j] * g[j]; v[i] = a; } return kbest(v, kDG); };
  const fields = [], dgSets = [];
  for (let p = 0; p < SPOTS; p++) { const on = dgOf(grid[p]); dgSets.push(on);
    const v = new Float64Array(NCA3); for (let i = 0; i < NCA3; i++) { let a = 0; for (const j of on) a += wCA[i][j]; v[i] = a * s('ca3'); }
    const m = Math.max(...v) || 1; fields.push(Float64Array.from(v, q => q / m)); }
  return { grid, fields, dgSets, kDG, s };
}
// how much the set of active cells at two places overlaps: 1 = the same cells, 0 = none shared
const share = (a, b) => { const B = new Set(b); let n = 0; for (const x of a) if (B.has(x)) n++; return n / a.length; };
export function runPlace(brain = {}, { seed = 5 } = {}) {
  const s = k => spared(brain, k), M = buildMap(brain, seed), rng = makeRng(seed + 1);
  const cells = Array.from({ length: NCA3 }, (_, i) => M.fields.map(f => f[i]));
  const peak = cells.map(c => c.indexOf(Math.max(...c))), width = cells.map(c => { const m = Math.max(...c); return m < 0.2 ? 0 : c.filter(v => v > 0.5 * m).length * LEN / SPOTS; });
  const place = cells.map((c, i) => Math.max(...c) > 0.45 && width[i] > 0 && width[i] < 70).map((ok, i) => ok ? i : -1).filter(i => i >= 0);
  // walking writes forward links between CA3 cells, strongest between cells whose places follow one another
  const W = Array.from({ length: NCA3 }, () => new Float64Array(NCA3)), learn = s('ca3') * s('ec');
  for (let p = 1; p < SPOTS; p++) for (let lag = 1; lag <= 3; lag++) { const q = p - lag; if (q < 0) continue;
    for (let i = 0; i < NCA3; i++) for (let j = 0; j < NCA3; j++) W[i][j] += learn * 0.1 * Math.exp(-lag / 1.5) * M.fields[p][i] * M.fields[q][j]; }
  for (let i = 0; i < NCA3; i++) { let m = 0; for (let j = 0; j < NCA3; j++) m = Math.max(m, W[i][j]); if (m > 0) for (let j = 0; j < NCA3; j++) W[i][j] /= m; }
  // at rest: a cue at the start, then the chain runs on its own under fast inhibition that keeps only a few cells active
  const steps = 90, dt = 0.01, act = new Float64Array(NCA3), seq = [];
  for (let k = 0; k < steps; k++) {
    const nxt = new Float64Array(NCA3);
    for (let i = 0; i < NCA3; i++) { let a = k < 3 ? 1.6 * M.fields[1][i] : 0; for (let j = 0; j < NCA3; j++) a += W[i][j] * act[j]; nxt[i] = a + 0.02 * rng.u(); }
    const top = kbest(nxt, 6), out = new Float64Array(NCA3); let best = -1, bv = 0;
    for (const i of top) { out[i] = Math.min(1, nxt[i] / (Math.max(...nxt) || 1)); if (out[i] > bv) { bv = out[i]; best = i; } }
    for (let i = 0; i < NCA3; i++) act[i] = 0.35 * act[i] + 0.65 * out[i];
    seq.push({ at: Array.from(act), where: bv > 0.3 && place.includes(best) ? peak[best] * LEN / (SPOTS - 1) : null });
  }
  const walked = seq.map(q => q.where).filter(q => q !== null), rho = spearman(walked.map((_, i) => i), walked);
  const swept = walked.length > 2 ? Math.max(...walked) - Math.min(...walked) : 0, dur = WALK + REST;
  const R = recorder(dur, 50, ['ec', 'dg', 'ca3', 'ca1', 'atn', 'ipl', 'cl']), walkN = Math.round(WALK * R.fps);
  const pos = new Float32Array(R.n), live = [], read = new Float32Array(R.n), theta = new Float32Array(R.n);
  for (let i = 0; i < R.n; i++) { const t = i / R.fps;
    if (t < WALK) { const x = t / WALK * (SPOTS - 1), p = Math.min(SPOTS - 1, Math.round(x)); pos[i] = x * LEN / (SPOTS - 1); live.push(M.fields[p]); theta[i] = 0.5 + 0.5 * Math.sin(2 * Math.PI * 8 * t);
      const busy = M.fields[p].reduce((a, b) => a + b, 0) / NCA3 * 6; read[i] = busy;
      R.put(i, { ec: (0.35 + 0.45 * theta[i]) * s('ec'), dg: 0.75 * s('dg') * s('ec'), ca3: Math.min(1, busy * 1.5) * s('ca3'), ca1: Math.min(1, busy * 1.3) * s('ca1'), atn: 0.55 * s('atn') * s('ca1'), ipl: 0.3 * s('ipl'), cl: 0.3 * s('cl') });
    } else { const into = t - WALK - QUIET, k = into < 0 || into > BURST ? -1 : Math.min(steps - 1, Math.floor(into / BURST * steps)), q = k < 0 ? { at: new Array(NCA3).fill(0), where: NaN } : seq[k], busy = q.at.reduce((a, b) => a + b, 0) / 6;
      pos[i] = q.where ?? NaN; live.push(q.at); read[i] = busy; theta[i] = 0;
      const ripple = 0.5 + 0.5 * Math.sin(2 * Math.PI * 180 * into);
      R.put(i, { ec: 0.25 * busy * s('ec'), dg: 0.1 * s('dg'), ca3: Math.min(1, busy * (0.6 + 0.4 * ripple)) * s('ca3'), ca1: Math.min(1, busy * 1.1) * s('ca1') * s('ca3'), atn: 0.8 * busy * s('atn') * s('ca1'), ipl: 0.45 * busy * s('ipl') * s('ca1'), cl: 0.2 * s('cl') }); } }
  const sep = M.dgSets.length > 3 ? share(M.dgSets[10], M.dgSets[13]) : 1, grid10 = M.grid[10], far = M.grid[10 + Math.round(SPOTS * 0.45)];
  const metrics = { fields: place.length, width: place.length ? place.map(i => width[i]).reduce((a, b) => a + b, 0) / place.length : 0, overlap: sep, replayed: walked.length,
    order: walked.length > 2 ? rho : null, swept: swept / LEN, speed: walked.length > 2 ? swept / (BURST * walked.length / steps) : 0, gridSelf: cos(grid10, far), readout: s('ca1'), relayed: s('ca1') * s('atn'), active: place.length / NCA3 };
  const compress = metrics.order !== null && metrics.swept > 0.4 ? (WALK * metrics.swept) / (BURST * walked.length / steps) : null;
  return { ...R, view: { pos, live, read, theta, peak, place, width, fields: M.fields, walkN, len: LEN, spots: SPOTS, seqFrom: walkN },
    plot: { title: 'Where the active cells say the animal is', unit: 'cm along the corridor', max: LEN, series: [{ name: 'Position the active cells report', y: pos }], band: [WALK, WALK + QUIET + BURST] }, metrics: { ...metrics, compress },
    phases: [{ t: 0, title: 'Walking the corridor', text: 'Grid cells repeat along the way. After the dentate gyrus sparsens them, each CA3 cell fires in one place only.' },
      { t: WALK + QUIET - 0.35, title: 'Rest', text: 'A cue at the start end. The links written during the walk carry activity along the corridor by themselves, inside a sharp-wave ripple.' }],
    outcome: metrics.fields < 4 ? `Only ${metrics.fields} place cells: the map did not form` : metrics.order === null || metrics.swept < 0.4 ? `${metrics.fields} place cells, but no replay` :
      `${metrics.fields} place cells (${metrics.width.toFixed(0)} cm wide); replay follows the walk (rho ${rho.toFixed(2)})${compress ? ` at ${compress.toFixed(0)}x the speed of walking` : ''}${metrics.readout < 0.5 ? ', but CA1 cannot pass it on' : ''}` };
}
function spearman(a, b) { const rank = v => { const o = [...v.keys()].sort((x, y) => v[x] - v[y]), r = new Array(v.length); o.forEach((i, k) => r[i] = k); return r; };
  const ra = rank(a), rb = rank(b), n = a.length, m = x => x.reduce((p, q) => p + q, 0) / n, ma = m(ra), mb = m(rb);
  let c = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { c += (ra[i] - ma) * (rb[i] - mb); da += (ra[i] - ma) ** 2; db += (rb[i] - mb) ** 2; }
  return c / Math.sqrt(da * db || 1); }
function cos(a, b) { let n = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { n += a[i] * b[i]; x += a[i] ** 2; y += b[i] ** 2; } return n / Math.sqrt(x * y || 1); }
