import { makeRng } from './rng.js';
// Pair-based STDP. dt = t_post - t_pre (ms); returns weight change as a fraction of the maximum weight.
export function stdpWindow(dt, { Ap = 0.01, ratio = 1.05, tauP = 20, tauM = 20 } = {}) {
  return dt > 0 ? Ap * Math.exp(-dt / tauP) : dt < 0 ? -Ap * ratio * Math.exp(dt / tauM) : 0;
}

// Competition after Song, Miller & Abbott (2000), scaled down: 200 excitatory inputs onto one
// integrate-and-fire cell. The first half share a common source; the second half are independent.
export function simSTDP({ corr = 0.2, ratio = 1.15, tauM = 20, Ap = 0.01, tauP = 20, rate = 10, T = 200, gmax = 0.04, seed = 3 } = {}) {
  const N = 200, NI = 40, dt = 1, gI = 0.25, rng = makeRng(seed);
  const w = new Float64Array(N).fill(0.5), x = new Float64Array(N);
  const p = rate * dt / 1000, c = Math.sqrt(corr), dP = Math.exp(-dt / tauP), dM = Math.exp(-dt / tauM), dS = Math.exp(-dt / 5);
  let V = -74, ge = 0, gi = 0, y = 0, post = 0; const time = [], a = [], b = [], Am = Ap * ratio;
  const mean = (i0, i1) => { let s = 0; for (let i = i0; i < i1; i++) s += w[i]; return s / (i1 - i0); };
  for (let k = 0; k < T * 1000 / dt; k++) {
    if (k % 1000 === 0) { time.push(k * dt / 1000); a.push(mean(0, N / 2)); b.push(mean(N / 2, N)); }
    ge *= dS; gi *= dS; y *= dM;
    const mother = rng.u() < p;
    for (let i = 0; i < N; i++) {
      x[i] *= dP;
      const spike = i < N / 2 ? (rng.u() < c ? mother : rng.u() < p) : rng.u() < p;
      if (spike) { ge += gmax * w[i]; w[i] = Math.max(0, w[i] - Am * y); x[i] += 1; }
    }
    for (let i = 0; i < NI; i++) if (rng.u() < p) gi += gI;
    const g = 1 + ge + gi, inf = (-74 + 0 * ge - 70 * gi) / g;
    V = inf + (V - inf) * Math.exp(-dt * g / 20);
    if (V >= -54) { V = -60; post++; y += 1; for (let i = 0; i < N; i++) w[i] = Math.min(1, w[i] + Ap * x[i]); }
  }
  time.push(T); a.push(mean(0, N / 2)); b.push(mean(N / 2, N));
  return { time, correlated: a, independent: b, weights: Array.from(w), postRate: post / T,
    finalCorrelated: a[a.length - 1], finalIndependent: b[b.length - 1] };
}
