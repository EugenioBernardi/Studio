import { makeRng } from './rng.js';
// Gamma from excitatory (E) and inhibitory (I) cells. Quadratic integrate-and-fire neurons in their theta form, all-to-all synapses.
// Follows the PING setting of Borgers and Kopell (2003, 2005), with the atlas's own parameters and current-based synapses.
export const qifRate = drive => drive > 0 ? 1000 * Math.sqrt(drive) / Math.PI : 0; // exact rate of one isolated cell, Hz
export function simGamma({ driveE = 0.15, driveI = 0, gEI = 0.5, gIE = 0.8, gII = 0.3, tauI = 6, spread = 0.1, noise = 0.05, T = 1200, dt = 0.05, seed = 4 } = {}) {
  const rng = makeRng(seed), nE = 160, nI = 40, n = nE + nI, tauE = 2, warm = 200, th = new Float64Array(n), drive = new Float64Array(n), counts = new Float64Array(n);
  for (let i = 0; i < n; i++) { const e = i < nE, x = e ? 2 * (i + 0.5) / nE - 1 : 2 * (i - nE + 0.5) / nI - 1; drive[i] = (e ? driveE * (1 + spread * x) : driveI + 0.1 * spread * x); th[i] = Math.PI * (2 * rng.u() - 1); }
  let sE = 0, sI = 0; const dE = Math.exp(-dt / tauE), dI = Math.exp(-dt / tauI), steps = Math.round(T / dt), keep = Math.round(1 / dt), sq = noise * Math.sqrt(dt);
  const t = [], excite = [], inhibit = [], times = [], ids = []; let firstE = 0, firstI = 0;
  for (let k = 0; k < steps; k++) {
    const now = k * dt - warm; if (now >= 0 && k % keep === 0) { t.push(now); excite.push(sE); inhibit.push(sI); }
    let kE = 0, kI = 0; const toE = -gIE * sI, toI = gEI * sE - gII * sI;
    for (let i = 0; i < n; i++) {
      const c = Math.cos(th[i]), J = drive[i] + (i < nE ? toE : toI);
      th[i] += dt * (1 - c + (1 + c) * J) + (noise ? sq * (1 + c) * rng.n() : 0);
      if (th[i] > Math.PI) { th[i] -= 2 * Math.PI; if (i < nE) kE++; else kI++; if (now >= 0) { counts[i]++; times.push(now); ids.push(i); } }
    }
    sE = sE * dE + kE / nE; sI = sI * dI + kI / nI;
  }
  const m = inhibit.length, mean = x => x.reduce((a, b) => a + b, 0) / x.length;
  const spectrum = x => { const u = mean(x), out = []; for (let f = 10; f <= 120; f++) { let c = 0, s = 0; for (let i = 0; i < m; i++) { const h = (x[i] - u) * (1 - Math.cos(2 * Math.PI * i / (m - 1))), q = 2 * Math.PI * f * i / 1000; c += h * Math.cos(q); s += h * Math.sin(q); } out.push(2 * Math.hypot(c, s) / m); } return out; };
  const power = spectrum(inhibit), top = power.indexOf(Math.max(...power)), rate = (a, b) => counts.slice(a, b).reduce((p, q) => p + q, 0) / (b - a) / (T - warm) * 1000;
  return { t, excite, inhibit, times, ids, nE, nI, freq: power.map((_, i) => 10 + i), power, peak: 10 + top, strength: power[top] / (mean(inhibit) || 1), rateE: rate(0, nE), rateI: rate(nE, n) };
}
