import { makeRng } from './rng.js';
// Kuramoto oscillators in eight communities. K: coupling, spread: width of the natural frequencies (Lorentzian half-width, rad/s),
// lag: phase lag of the coupling, modular: 0 = everyone alike, 1 = communities cut off from each other.
const M = 8, SIZE = 32, N = M * SIZE;
export const kuramotoExact = ({ K, spread, lag = 0 }) => { const k = K * Math.cos(lag); return k > 2 * spread ? Math.sqrt(1 - 2 * spread / k) : 0; }; // order in an infinite, uniform network without noise
export function simKuramoto({ K = 4, spread = 1, lag = 0, modular = 0, noise = 0, T = 60, dt = 0.01, seed = 6 } = {}) {
  const rng = makeRng(seed), th = new Float64Array(N), w = new Float64Array(N), own = 1 / M + modular * (1 - 1 / M), other = (1 - own) / (M - 1);
  const order = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rng.u() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  for (let i = 0; i < N; i++) { w[i] = spread * Math.tan(Math.PI * ((order[i] + 0.5) / N - 0.5)); th[i] = 2 * Math.PI * rng.u(); } // evenly spaced quantiles
  const steps = Math.round(T / dt), warm = steps / 3, sq = noise * Math.sqrt(dt), cx = new Float64Array(M), cy = new Float64Array(M), t = [], global = [], local = Array.from({ length: M }, () => []);
  for (let k = 0; k <= steps; k++) {
    cx.fill(0); cy.fill(0); for (let i = 0; i < N; i++) { const c = i / SIZE | 0; cx[c] += Math.cos(th[i]) / SIZE; cy[c] += Math.sin(th[i]) / SIZE; }
    let X = 0, Y = 0; for (let c = 0; c < M; c++) { X += cx[c]; Y += cy[c]; }
    if (k % 10 === 0 && k >= warm) { t.push((k - warm) * dt); global.push(Math.hypot(X, Y) / M); for (let c = 0; c < M; c++) local[c].push(Math.hypot(cx[c], cy[c])); }
    for (let i = 0; i < N; i++) { const c = i / SIZE | 0, hx = own * cx[c] + other * (X - cx[c]), hy = own * cy[c] + other * (Y - cy[c]), a = th[i] + lag; th[i] += dt * (w[i] + K * (hy * Math.cos(a) - hx * Math.sin(a))) + (noise ? sq * rng.n() : 0); }
  }
  const mean = x => x.reduce((a, b) => a + b, 0) / x.length, sd = x => { const u = mean(x); return Math.sqrt(mean(x.map(v => (v - u) ** 2))); };
  let X = 0, Y = 0; for (const a of th) { X += Math.cos(a); Y += Math.sin(a); }
  const mid = Math.atan2(Y, X), phases = Array.from(th, a => { const d = a - mid; return Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI; });
  return { t, global, local, phases, order: mean(global), localOrder: mean(local.map(mean)), metastability: mean(local.map(sd)), globalSwing: sd(global) };
}
