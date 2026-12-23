import { makeRng } from './rng.js';
// Leaky integrate-and-fire. Units: mV, ms, nA, MOhm. Rest = reset = -65, threshold = -50.
export function lifRate({ I, tau = 20, R = 100, tref = 2 }) { // exact, noise-free
  const drive = I * R, theta = 15;
  return drive <= theta ? 0 : 1000 / (tref + tau * Math.log(drive / (drive - theta)));
}

export function simLIF({ I = 0.2, tau = 20, R = 100, sigma = 0, tref = 2, T = 500, dt = 0.05, seed = 1 } = {}) {
  const rng = makeRng(seed), rest = -65, th = -50;
  const decay = Math.exp(-dt / tau), sd = sigma * Math.sqrt(1 - decay * decay); // sigma = sd of free membrane noise
  let V = rest, wait = 0; const t = [], v = [], spikes = [], refSteps = Math.round(tref / dt);
  for (let k = 0; k <= Math.round(T / dt); k++) {
    if (k % 4 === 0) { t.push(k * dt); v.push(V); }
    if (wait > 0) { wait--; continue; }
    V = rest + I * R + (V - rest - I * R) * decay + (sigma ? sd * rng.n() : 0);
    if (V >= th) { spikes.push(k * dt); V = rest; wait = refSteps; }
  }
  const isi = spikes.slice(1).map((x, i) => x - spikes[i]);
  const mean = isi.reduce((a, b) => a + b, 0) / (isi.length || 1);
  const cv = isi.length > 1 ? Math.sqrt(isi.reduce((a, b) => a + (b - mean) ** 2, 0) / isi.length) / mean : NaN;
  return { t, V: v, spikes, rate: spikes.length / T * 1000, cv };
}
