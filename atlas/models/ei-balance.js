import { makeRng } from './rng.js';
// Sparse excitatory-inhibitory integrate-and-fire network after Brunel (2000), scaled down.
// Each cell receives CE excitatory and CI inhibitory inputs; an inhibitory input is g times stronger.
export function simEI({ g = 5, eta = 1.5, NE = 800, NI = 200, CE = 80, CI = 20, J = 0.7, T = 600, dt = 0.1, seed = 5 } = {}) {
  const N = NE + NI, tau = 20, theta = 20, reset = 10, D = Math.round(1.5 / dt), refSteps = Math.round(2 / dt), warm = 200;
  const rng = makeRng(seed), out = Array.from({ length: N }, () => []);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < CE; k++) out[Math.floor(rng.u() * NE)].push(i);
    for (let k = 0; k < CI; k++) out[NE + Math.floor(rng.u() * NI)].push(i);
  }
  const V = Float64Array.from({ length: N }, () => rng.u() * theta), ref = new Int32Array(N);
  const buf = Array.from({ length: D }, () => new Float64Array(N));
  const decay = Math.exp(-dt / tau), lim = Math.exp(-eta * theta / (J * tau) * dt); // external Poisson input per step
  const times = [], ids = [], perCell = Array.from({ length: N }, () => []);
  const bins = new Float64Array(T); let count = 0;
  for (let k = 0; k < Math.round(T / dt); k++) {
    const inp = buf[k % D], t = k * dt, fired = [];
    for (let i = 0; i < N; i++) {
      let n = 0, p = rng.u(); while (p > lim) { n++; p *= rng.u(); }
      if (ref[i] > 0) { ref[i]--; inp[i] = 0; continue; }
      V[i] = V[i] * decay + inp[i] + J * n; inp[i] = 0;
      if (V[i] >= theta) { V[i] = reset; ref[i] = refSteps; fired.push(i); }
    }
    for (const i of fired) { // arrives after the 1.5 ms delay
      const w = i < NE ? J : -g * J; for (const j of out[i]) inp[j] += w;
      bins[Math.floor(t)]++;
      if (t >= warm) { count++; perCell[i].push(t); }
      if (i % 10 === 0) { times.push(t); ids.push(i / 10); }
    }
  }
  const cvs = [];
  for (const s of perCell) if (s.length > 3) {
    const d = s.slice(1).map((x, i) => x - s[i]), m = d.reduce((a, b) => a + b) / d.length;
    cvs.push(Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length) / m);
  }
  const rateTrace = Array.from(bins, x => x / N * 1000);
  return { times, ids, nShown: N / 10, nExc: NE / 10, rateTrace, rate: count / N / (T - warm) * 1000,
    cv: cvs.length ? cvs.reduce((a, b) => a + b) / cvs.length : NaN };
}
