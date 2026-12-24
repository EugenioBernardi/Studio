// A muscle fibre in which a small share of sodium channels fails to inactivate, after Cannon, Brown and Corey (1993).
// Simplified to one membrane compartment, with potassium building up in the T-tubules. mV, ms, mS/cm2, uA/cm2, mM.
const G = { na: 150, k: 21.6, leak: 0.75 }, E_NA = 48, REST_K = 4;
const lin = (x, k) => Math.abs(x) < 1e-7 ? k : x / (1 - Math.exp(-x / k));
export const fibreRates = v => ({ am: 0.288 * lin(v + 46, 10), bm: 1.38 * Math.exp(-(v + 46) / 18), ah: 0.0081 * Math.exp(-(v + 45) / 14.7), bh: 4.38 / (1 + Math.exp(-(v + 45) / 9)), an: 0.0131 * lin(v + 40, 7), bn: 0.067 * Math.exp(-(v + 40) / 40) });
export const potassiumRest = k => -95 + 25.7 * Math.log(k / REST_K); // reversal potential of potassium at this level
export function fibreCurrents(v, m, h, n, k, { late = 0, block = 0 } = {}) {
  const open = late * (1 - block), ek = potassiumRest(k);
  return { na: G.na * m ** 3 * (open + (1 - late) * h) * (v - E_NA), k: G.k * n ** 4 * (v - ek), leak: G.leak * (v - ek - 10) };
}
// Potassium leaving the fibre collects in the tubules: 1 uC/cm2 raises it by 0.2 mM times `tubule`, and it clears in 350 ms.
const fill = 2e-4; export const CLEAR = 350;
export function simFibre({ late = 0, potassium = 4, current = 20, tubule = 1, block = 0, stim = 150, T = 400, dt = 0.01 } = {}) {
  const p = { late, block }, r0 = fibreRates(potassiumRest(potassium) + 10), time = [], v = [], tub = [], spikes = [];
  let V = potassiumRest(potassium) + 10, m = r0.am / (r0.am + r0.bm), h = r0.ah / (r0.ah + r0.bh), n = r0.an / (r0.an + r0.bn), K = potassium, armed = true;
  for (let i = 0, N = Math.round((T + 100) / dt), keep = Math.round(0.2 / dt); i <= N; i++) { // 100 ms to settle, then the stimulus
    const t = i * dt - 100; if (t >= -20 && i % keep === 0) { time.push(t); v.push(V); tub.push(K); }
    const r = fibreRates(V), c = fibreCurrents(V, m, h, n, K, p), I = t >= 0 && t < stim ? current : 0;
    V += dt * (I - c.na - c.k - c.leak);
    m += (r.am / (r.am + r.bm) - m) * (1 - Math.exp(-dt * (r.am + r.bm))); h += (r.ah / (r.ah + r.bh) - h) * (1 - Math.exp(-dt * (r.ah + r.bh))); n += (r.an / (r.an + r.bn) - n) * (1 - Math.exp(-dt * (r.an + r.bn)));
    K += dt * (tubule * fill * c.k - (K - potassium) / CLEAR);
    if (V > 0 && armed) { spikes.push(t); armed = false; } else if (V < -30) armed = true;
  }
  const end = v.slice(-250), after = spikes.filter(t => t >= stim + 5).length;
  return { time, v, tub, spikes, during: spikes.filter(t => t >= 0 && t < stim).length, after, late: spikes.filter(t => t > T - 60).length, endV: end.reduce((a, b) => a + b, 0) / end.length, restV: v[0], peakK: Math.max(...tub) };
}
// Net steady current at a voltage, once every gate and the tubule have settled. Zeros of this are the possible resting states.
export function steadyCurrent(v, { late = 0, block = 0, potassium = 4, tubule = 1 } = {}) {
  const r = fibreRates(v), m = r.am / (r.am + r.bm), h = r.ah / (r.ah + r.bh), n = r.an / (r.an + r.bn);
  let lo = potassium, hi = potassium + 500; // the tubule level solves K = K0 + clear * fill * I_K(K)
  for (let i = 0; i < 60; i++) { const K = (lo + hi) / 2; if (K < potassium + CLEAR * tubule * fill * fibreCurrents(v, m, h, n, K).k) lo = K; else hi = K; }
  const c = fibreCurrents(v, m, h, n, (lo + hi) / 2, { late, block }); return c.na + c.k + c.leak;
}
