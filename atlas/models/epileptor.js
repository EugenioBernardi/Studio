import { makeRng } from './rng.js';
// Epileptor, Jirsa et al. (2014). Five state variables plus the low-pass filter u, which replaces the integral g(x1).
export function simEpileptor({ x0 = -1.6, I1 = 3.1, tau0 = 2857, noise = 0.025, T = 6000, dt = 0.05, seed = 13 } = {}) {
  const rng = makeRng(seed), I2 = 0.45, tau2 = 10, gamma = 0.01, y0 = 1, sq = noise * Math.sqrt(dt);
  const f = s => {
    const [x1, y1, z, x2, y2, u] = s;
    const f1 = x1 < 0 ? x1 ** 3 - 3 * x1 * x1 : (x2 - 0.6 * (z - 4) ** 2) * x1;
    const f2 = x2 < -0.25 ? 0 : 6 * (x2 + 0.25);
    return [y1 - f1 - z + I1, y0 - 5 * x1 * x1 - y1, (4 * (x1 - x0) - z) / tau0,
      -y2 + x2 - x2 ** 3 + I2 + 0.002 * u - 0.3 * (z - 3.5), (-y2 + f2) / tau2, x1 - gamma * u];
  };
  let s = [-1.6, -11.8, 3.2, -1, 0, -160]; const t = [], lfp = [], z = [], keep = 20;
  let slow = s[0], ictal = false, ictalSteps = 0; const onsets = [], offsets = [], steps = Math.round(T / dt);
  for (let k = 0; k <= steps; k++) {
    if (k % keep === 0) { t.push(k * dt); lfp.push(s[3] - s[0]); z.push(s[2]); }
    slow += (s[0] - slow) * dt / 40; // smoothed x1 separates the two regimes
    if (!ictal && slow > -0.7) { ictal = true; onsets.push(k * dt); } else if (ictal && slow < -1.1) { ictal = false; offsets.push(k * dt); }
    if (ictal) ictalSteps++;
    const k1 = f(s), k2 = f(s.map((q, i) => q + dt * k1[i]));
    s = s.map((q, i) => q + dt / 2 * (k1[i] + k2[i]));
    if (noise) { s[3] += sq * rng.n(); s[4] += sq * rng.n(); }
  }
  return { t, lfp, z, onsets, offsets, seizures: onsets.length, ictalFraction: ictalSteps / (steps + 1) };
}
