import { makeRng } from './rng.js';
// Two oscillating regions coupled through axons that take time to carry a signal. Kuramoto's phases with a delay.
// Phases in radians, rates in Hz, delay in ms. The locked state solves the exact equation below.
export const conductionDelay = (distance, diameter, myelin) => distance / (myelin * 5.5 * diameter); // mm / (m/s) = ms. 5.5 x diameter is Hursh's rule for myelinated axons
export function simDelayed({ distance = 100, diameter = 10, myelin = 1, K = 8, f1 = 10, f2 = 10, noise = 0, seed = 1, T = 4000 } = {}) {
  const delay = conductionDelay(distance, diameter, myelin), dt = 0.05, steps = Math.round(T / dt), back = Math.max(1, Math.round(delay / dt));
  const rng = makeRng(seed), w = [2 * Math.PI * f1 / 1000, 2 * Math.PI * f2 / 1000], p = [[], []], time = [], sync = [], lag = [];
  const hist = [new Float64Array(steps + back + 1), new Float64Array(steps + back + 1)];
  for (let i = 0; i <= back; i++) { hist[0][i] = 0; hist[1][i] = Math.PI / 2; } // the first `delay` worth of history
  for (let i = 0; i < steps; i++) {
    const j = i + back, a = hist[0][j], b = hist[1][j], ad = hist[0][j - back], bd = hist[1][j - back];
    hist[0][j + 1] = a + dt * (w[0] + K / 1000 * Math.sin(bd - a)) + noise * Math.sqrt(dt) * rng.n();
    hist[1][j + 1] = b + dt * (w[1] + K / 1000 * Math.sin(ad - b)) + noise * Math.sqrt(dt) * rng.n();
    if (i % 40 === 0) { const t = i * dt, d = hist[1][j] - hist[0][j]; time.push(t); p[0].push(Math.sin(hist[0][j])); p[1].push(Math.sin(hist[1][j])); sync.push(Math.abs(Math.cos(d / 2))); lag.push(wrap(d)); }
  }
  const tail = Math.floor(sync.length / 2), settled = sync.slice(tail), phase = lag.slice(tail);
  const j0 = back + Math.round(steps / 2), unwound = (hist[0][back + steps] - hist[0][j0] + hist[1][back + steps] - hist[1][j0]) / 2;
  const freq = unwound / (2 * Math.PI) / ((steps - Math.round(steps / 2)) * dt / 1000);
  return { delay, time, p, sync, lag, meanSync: settled.reduce((a, b) => a + b, 0) / settled.length, meanLag: circMean(phase), freq, cycles: delay * (f1 + f2) / 2 / 1000 };
}
const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
const circMean = a => Math.atan2(a.reduce((s, q) => s + Math.sin(q), 0) / a.length, a.reduce((s, q) => s + Math.cos(q), 0) / a.length);
// Exact locked states of two identical oscillators at frequency W (Hz), with tau the delay in seconds.
// In phase: W = f - (K/2pi) sin(2pi W tau), stable while cos(2pi W tau) > 0. Antiphase: W = f + (K/2pi) sin(2pi W tau), stable while cos < 0.
// Both can be stable at once, and then the starting state decides which one is reached.
export function lockedState(f, K, delay) {
  const tau = delay / 1000, out = [];
  for (const mode of ['in phase', 'antiphase']) { const sign = mode === 'in phase' ? -1 : 1, h = q => q - f - sign * K / (2 * Math.PI) * Math.sin(2 * Math.PI * q * tau);
    for (let g = Math.max(0.01, f - K / 2); g <= f + K / 2 + 1e-9; g += 0.002) if (h(g) * h(g + 0.002) <= 0) {
      let lo = g, hi = g + 0.002; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (h(lo) * h(m) <= 0) hi = m; else lo = m; }
      const freq = (lo + hi) / 2, c = Math.cos(2 * Math.PI * freq * tau); out.push({ mode, freq, stable: sign < 0 ? c > 0 : c < 0 }); } }
  return out;
}
