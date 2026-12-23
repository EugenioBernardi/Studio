import { makeRng } from './rng.js';
// Subthalamic-pallidal loop, Holgado et al. (2010), Tables 1 and 3. K moves every weight from healthy (0) to parkinsonian (1).
// Added for the atlas: noise on the subthalamic input, and stimulation that weakens every synapse into and out of the subthalamic nucleus by the fraction "stim",
// either all the time (trigger = 0) or only while the beta envelope is above "trigger".
const HEALTHY = { SG: 19, GS: 1.12, GG: 6.6, CS: 2.42, XG: 15.1 }, SICK = { SG: 20, GS: 10.7, GG: 12.3, CS: 9.2, XG: 139.4 };
const sig = (x, M, B) => M / (1 + Math.exp(-4 * x / M) * (M - B) / B);
export function simBeta({ K = 1, delay = 6, noise = 0, stim = 0, trigger = 0, T = 4000, dt = 0.1, seed = 5 } = {}) {
  const rng = makeRng(seed), w = {}; for (const k in HEALTHY) w[k] = HEALTHY[k] + K * (SICK[k] - HEALTHY[k]);
  const N = Math.round(T / dt), D = Math.round(delay / dt), DG = Math.round(4 / dt), warm = Math.round(1000 / dt), keep = Math.round(1 / dt);
  const S = new Float64Array(N + 1), G = new Float64Array(N + 1); S[0] = 19; G[0] = 62.6;
  let xi = 0, mean = 19, env = 0, on = 0; const t = [], stn = [], gpe = [], envelope = [], active = [];
  const a = Math.exp(-dt / 5), b = noise * Math.sqrt(1 - a * a);
  for (let k = 0; k <= N; k++) {
    mean += (S[k] - mean) * dt / 200; env += (Math.abs(S[k] - mean) * Math.PI / 2 - env) * dt / 60; // slow mean, then rectified amplitude
    const use = k >= warm && stim > 0 && (trigger === 0 || env > trigger) ? 1 : 0;
    if (k >= warm) { on += use; if ((k - warm) % keep === 0) { t.push((k - warm) * dt); stn.push(S[k]); gpe.push(G[k]); envelope.push(env); active.push(use); } }
    if (k === N) break;
    xi = a * xi + (noise ? b * rng.n() : 0);
    const Sd = S[Math.max(0, k - D)], Gd = G[Math.max(0, k - D)], Gg = G[Math.max(0, k - DG)];
    const q = 1 - stim * use;
    S[k + 1] = S[k] + dt / 6 * (sig(q * (-w.GS * Gd + w.CS * 27) + xi, 300, 17) - S[k]);
    G[k + 1] = G[k] + dt / 14 * (sig(q * w.SG * Sd - w.GG * Gg - w.XG * 2, 400, 75) - G[k]);
  }
  const avg = x => x.reduce((p, q) => p + q, 0) / x.length, m = avg(stn), n = stn.length, freq = [], power = [];
  for (let f = 5; f <= 45; f += 0.5) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const h = (stn[i] - m) * (1 - Math.cos(2 * Math.PI * i / (n - 1))), q = 2 * Math.PI * f * i / 1000; c += h * Math.cos(q); s += h * Math.sin(q); } freq.push(f); power.push(2 * Math.hypot(c, s) / n); }
  const beta = Math.sqrt(power.reduce((q, v, i) => q + (freq[i] >= 13 && freq[i] <= 30 ? v * v : 0), 0)); // amplitude within 13-30 Hz
  const tail = stn.slice(-1000), top = power.indexOf(Math.max(...power));
  const bursts = []; let run = 0; for (const e of envelope) { if (e > 8) run++; else { if (run) bursts.push(run); run = 0; } } if (run) bursts.push(run);
  return { t, stn, gpe, envelope, active, freq, power, peak: freq[top], beta, swing: Math.max(...tail) - Math.min(...tail), meanSTN: m, meanGPe: avg(gpe), meanEnvelope: avg(envelope), bursts, onFraction: on / (N - warm + 1) };
}
