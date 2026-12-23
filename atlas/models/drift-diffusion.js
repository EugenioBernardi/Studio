import { makeRng } from './rng.js';
// Drift-diffusion with bounds 0 and a, start z*a, unit noise. Times in seconds.
export function ddmExact({ v = 1, a = 1.5, z = 0.5 }) {
  const x = z * a;
  if (Math.abs(v) < 1e-6) return { pUpper: z, meanDT: x * (a - x) };
  const p = (1 - Math.exp(-2 * v * x)) / (1 - Math.exp(-2 * v * a));
  return { pUpper: p, meanDT: (a * p - x) / v };
}

export function simDDM({ v = 1, a = 1.5, z = 0.5, ter = 0.3, n = 2000, dt = 0.002, tmax = 10, shown = 12, seed = 11 } = {}) {
  const rng = makeRng(seed), sd = Math.sqrt(dt), x0 = z * a;
  // Discrete steps overshoot a bound by 0.5826*sd on average; moving the bounds in by that much corrects it.
  const c = 0.5826 * sd, up = a - c, low = c;
  const upper = [], lower = [], paths = []; let undecided = 0;
  for (let i = 0; i < n; i++) {
    let x = x0, t = 0; const path = i < shown ? [[0, x]] : null;
    while (x < up && x > low && t < tmax) { x += v * dt + sd * rng.n(); t += dt; if (path) path.push([t, Math.min(a, Math.max(0, x))]); }
    if (x >= up) upper.push(t + ter); else if (x <= low) lower.push(t + ter); else undecided++;
    if (path) paths.push({ path, upper: x >= up });
  }
  const all = upper.concat(lower), mean = q => q.length ? q.reduce((s, y) => s + y, 0) / q.length : NaN;
  return { upper, lower, undecided, paths, pUpper: upper.length / all.length, meanRT: mean(all), meanUpper: mean(upper), meanLower: mean(lower) };
}
