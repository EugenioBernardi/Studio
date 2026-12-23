// FitzHugh (1961) / Nagumo (1962): v' = v - v^3/3 - w + I, w' = eps (v + a - b w).
export const fhnV = (v, I) => v - v ** 3 / 3 + I;      // v-nullcline
export const fhnW = (v, a, b) => (v + a) / b;          // w-nullcline

export function fhnFixedPoint({ I = 0.5, a = 0.7, b = 0.8, eps = 0.08 } = {}) {
  // b <= 1 makes the balance function monotone, so bisection finds the only root.
  let lo = -10, hi = 10;
  const g = v => fhnV(v, I) - fhnW(v, a, b);
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (g(mid) > 0) lo = mid; else hi = mid; }
  const v = (lo + hi) / 2, tr = 1 - v * v - eps * b;
  return { v, w: fhnW(v, a, b), trace: tr, det: -eps * b * (1 - v * v) + eps, stable: tr < 0 };
}

export function simFHN({ I = 0.5, a = 0.7, b = 0.8, eps = 0.08, v0 = -1.2, w0 = -0.62, T = 200, dt = 0.05 } = {}) {
  const f = (v, w) => [v - v ** 3 / 3 - w + I, eps * (v + a - b * w)];
  let v = v0, w = w0; const t = [], V = [], W = [];
  for (let k = 0; k <= Math.round(T / dt); k++) {
    if (k % 4 === 0) { t.push(k * dt); V.push(v); W.push(w); }
    const [a1, b1] = f(v, w), [a2, b2] = f(v + dt / 2 * a1, w + dt / 2 * b1),
      [a3, b3] = f(v + dt / 2 * a2, w + dt / 2 * b2), [a4, b4] = f(v + dt * a3, w + dt * b3);
    v += dt / 6 * (a1 + 2 * a2 + 2 * a3 + a4); w += dt / 6 * (b1 + 2 * b2 + 2 * b3 + b4);
  }
  const late = V.slice(Math.floor(V.length / 2));
  const amplitude = late.reduce((x, y) => Math.max(x, y)) - late.reduce((x, y) => Math.min(x, y));
  let cross = 0; for (let i = 1; i < late.length; i++) if (late[i - 1] < 0 && late[i] >= 0) cross++;
  return { t, v: V, w: W, amplitude, cycles: cross, fixed: fhnFixedPoint({ I, a, b, eps }) };
}
