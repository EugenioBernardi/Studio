import { makeRng } from './rng.js';
// Recall as guided noise, after Jones and Breakspear's SLOD proposal (Brain 2026). A toy with their six stages, not their model.
// A scene is a point in a two-dimensional latent space and a 12x12 picture. Recall: encode a cue, spread it with noise,
// bias it with a semantic prior, let it settle in a landscape of wells, compare it with the cortex, then decode by two routes.
export const HIP_SIDE = 12, SCENES = [ // position in the latent space, category, and a shape for the picture
  { name: 'a face', at: [1.5, 0], kind: 'person', shape: [0.5, 0.42, 0.22] }, { name: 'a crowd', at: [0.75, 1.3], kind: 'person', shape: [0.3, 0.3, 0.5] },
  { name: 'a room', at: [-0.75, 1.3], kind: 'place', shape: [0.5, 0.75, 0.1] }, { name: 'a street', at: [-1.5, 0], kind: 'place', shape: [0.7, 0.2, 0.6] },
  { name: 'a dog', at: [-0.75, -1.3], kind: 'animal', shape: [0.25, 0.6, 0.3] }, { name: 'a bird', at: [0.75, -1.3], kind: 'animal', shape: [0.75, 0.55, 0.18] }];
export function pictureOf(at, sharp = 1) { // the decoder: a blob whose place and size come from the latent point
  const [x, y] = at, k = 0.6 + 0.17 * (x + 1.5), cx = 0.5 + 0.19 * x, cy = 0.5 + 0.19 * y, px = [];
  for (let r = 0; r < HIP_SIDE; r++) for (let c = 0; c < HIP_SIDE; c++) { const dx = (c + .5) / HIP_SIDE - cx, dy = (r + .5) / HIP_SIDE - cy, d = Math.sqrt(dx * dx + dy * dy);
    px.push(Math.exp(-((d - 0.18 * k) ** 2) / (2 * (0.07 / Math.max(0.2, sharp)) ** 2))); }
  return px;
}
const same = (a, b) => { let s = 0, qa = 0, qb = 0; for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; qa += a[i] * a[i]; qb += b[i] * b[i]; } return s / Math.sqrt(qa * qb); };
// The landscape: wells at every reachable scene, deepened by the semantic prior and sharpened by the precision gain.
export function pull(at, { cue = 0, semantic = 1, gain = 1, width = 0.4, reach = SCENES.length } = {}) {
  const s2 = width * width; let wsum = 0; const w = [], d = [];
  for (let i = 0; i < reach; i++) { const dx = at[0] - SCENES[i].at[0], dy = at[1] - SCENES[i].at[1], prior = SCENES[i].kind === SCENES[cue].kind ? 1 : 0;
    const q = Math.exp(5 * semantic * prior) * Math.exp(-(dx * dx + dy * dy) / (2 * s2)); w.push(q); wsum += q; d.push([dx, dy]); }
  let fx = 0, fy = 0; for (let i = 0; i < w.length; i++) { const k = w[i] / (wsum || 1) * gain / s2; fx -= k * d[i][0]; fy -= k * d[i][1]; }
  return [fx, fy]; // minus the gradient of -log of the mixture, times the gain
}
export function recallOnce(p, rng) {
  const { cue = 0, compress = 0, inject = 0.35, jitter = 0, cycles = 10, lag = 0, sharp = 1 } = p, steps = 16, dt = 0.12;
  const truth = SCENES[cue], target = pictureOf(truth.at, 1), path = [];
  let at = [truth.at[0] + compress * rng.n(), truth.at[1] + compress * rng.n()]; // compression, with its error
  for (let c = 0; c < cycles; c++) { const slip = jitter * rng.n(); // mistimed scheduling mixes the two phases
    for (let i = 0; i < steps; i++) { const ph = 2 * Math.PI * i / steps, up = Math.max(0, Math.sin(ph + 2 * Math.PI * slip)), down = Math.max(0, -Math.sin(ph)); // slip mistimes the noise against the settling
      const f = pull(at, p), aligned = Math.max(0, Math.cos(2 * Math.PI * slip)); // noise that is not scheduled is never switched off
      const heat = inject * up * (aligned * (1 - c / cycles) + (1 - aligned));
      const hold = Math.max(0.15, aligned); // mistimed gating also shortens the window in which CA3 can settle
      at = [at[0] + dt * down * hold * f[0] + heat * Math.sqrt(dt) * rng.n(), at[1] + dt * down * hold * f[1] + heat * Math.sqrt(dt) * rng.n()];
      path.push([...at]); } }
  let best = 0, near = Infinity; for (let i = 0; i < SCENES.length; i++) { const dx = at[0] - SCENES[i].at[0], dy = at[1] - SCENES[i].at[1], q = dx * dx + dy * dy; if (q < near) { near = q; best = i; } }
  const picture = pictureOf(at, sharp), coherence = Math.exp(-(lag * lag) / (2 * 25)); // the two decoding streams must arrive together
  return { at, path, picture, recalled: best, fidelity: same(picture, target) * coherence, onManifold: Math.sqrt(near) < 0.75, coherence };
}
export function simRecall(p = {}) {
  const trials = p.trials ?? 24, rng = makeRng(p.seed ?? 1), runs = [], counts = new Array(SCENES.length).fill(0);
  for (let t = 0; t < trials; t++) { const r = recallOnce(p, rng); runs.push(r); counts[r.recalled]++; }
  const right = counts[p.cue ?? 0] / trials, kinds = {}; for (let i = 0; i < SCENES.length; i++) if (counts[i]) kinds[SCENES[i].kind] = (kinds[SCENES[i].kind] || 0) + counts[i];
  const fid = runs.reduce((a, r) => a + r.fidelity, 0) / trials, coh = runs[0].coherence;
  const swing = Math.sqrt(runs.reduce((a, r) => a + (r.fidelity - fid) ** 2, 0) / trials);
  return { runs, counts, right, fidelity: fid, distinct: counts.filter(q => q > 0).length, inKind: (kinds[SCENES[p.cue ?? 0].kind] || 0) / trials, swing, coherence: coh, load: (1 - coh) + (1 - fid), first: runs[0] };
}
// With no noise and no conditioning the settling is plain gradient descent, so a well of the landscape is a point where the pull vanishes.
export const restingPoints = (p = {}) => SCENES.slice(0, p.reach ?? SCENES.length).map(s => { let at = [...s.at]; for (let i = 0; i < 4000; i++) { const f = pull(at, p); at = [at[0] + 0.05 * f[0], at[1] + 0.05 * f[1]]; } return at; });
