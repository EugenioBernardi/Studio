import { makeRng } from './rng.js';
// Two senders, A and B, each carry a slow message on a gamma rhythm. One receiver, whose own excitability is rhythmic, reads both.
// "gate" is the depth of that excitability rhythm: at 0 the receiver treats every moment alike.
const DEPTH = 0.8, MSG = 0.3; // depth of the senders' rhythm; size of the messages
export function cohGain({ phase = 0, gate = 0.8, f = 50, delay = 5, jitter = 0.8 } = {}) { // exact share of a message that passes, 1 = no rhythm
  return 1 + DEPTH * gate / 2 * Math.exp(-jitter * jitter) * Math.cos((phase - 360 * f * delay / 1000) * Math.PI / 180);
}
export function simCoherence({ phaseA = 90, phaseB = 270, gate = 0.8, f = 50, delay = 5, wA = 0.5, wB = 0.5, jitter = 0.8, T = 40000, seed = 3 } = {}) {
  const rng = makeRng(seed), n = Math.round(T), rad = Math.PI / 180, om = 2 * Math.PI * f / 1000, D = Math.round(delay); // 1 ms steps
  const ou = (sd, tau) => { const a = Math.exp(-1 / tau), b = sd * Math.sqrt(1 - a * a); let x = sd * rng.n(); return () => (x = a * x + b * rng.n()); };
  const mA = ou(1, 100), mB = ou(1, 100), jA = ou(jitter, 50), jB = ou(jitter, 50), jR = ou(jitter, 50);
  const sA = new Float64Array(n), sB = new Float64Array(n), rA = new Float64Array(n), rB = new Float64Array(n), g = new Float64Array(n), out = new Float64Array(n), field = new Float64Array(n);
  for (let t = 0; t < n; t++) {
    sA[t] = mA(); sB[t] = mB();
    rA[t] = (1 + MSG * sA[t]) * (1 + DEPTH * Math.cos(om * t + phaseA * rad + jA()));
    rB[t] = (1 + MSG * sB[t]) * (1 + DEPTH * Math.cos(om * t + phaseB * rad + jB()));
    const osc = gate * Math.cos(om * t + jR()); g[t] = 1 + osc;
    const inA = t >= D ? rA[t - D] : 1, inB = t >= D ? rB[t - D] : 1, input = wA * inA + wB * inB;
    out[t] = g[t] * input; field[t] = input + osc + rng.n(); // field: synaptic input, own rhythm and background
  }
  // How much of each message is in the output: regression on both (delayed) messages.
  let aa = 0, bb = 0, ab = 0, ya = 0, yb = 0, my = 0; for (let t = D; t < n; t++) my += out[t] / (n - D);
  for (let t = D; t < n; t++) { const a = sA[t - D], b = sB[t - D], y = out[t] - my; aa += a * a; bb += b * b; ab += a * b; ya += y * a; yb += y * b; }
  const det = aa * bb - ab * ab, gainA = (ya * bb - yb * ab) / det / (wA * MSG), gainB = (yb * aa - ya * ab) / det / (wB * MSG);
  // Coherence at the rhythm's frequency, over 200 ms Hann windows.
  const L = 200, H = Array.from({ length: L }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / L)), C = Array.from({ length: L }, (_, i) => Math.cos(om * i)), S = Array.from({ length: L }, (_, i) => Math.sin(om * i));
  const ft = (x, o) => { let m = 0, c = 0, s = 0; for (let i = 0; i < L; i++) m += x[o + i] / L; for (let i = 0; i < L; i++) { const v = (x[o + i] - m) * H[i]; c += v * C[i]; s -= v * S[i]; } return [c, s]; };
  const coh = (x, y) => { let re = 0, im = 0, px = 0, py = 0; for (let o = 0; o + L <= n; o += L) { const [a, b] = ft(x, o), [c, d] = ft(y, o); re += a * c + b * d; im += b * c - a * d; px += a * a + b * b; py += c * c + d * d; } return Math.sqrt((re * re + im * im) / (px * py)); };
  return { rA, rB, g, out, sA, sB, gainA, gainB, cohA: coh(rA, field), cohB: coh(rB, field), delay: D };
}
