import { makeRng } from './rng.js';
// Jansen and Rit 1995: pyramidal cells with an excitatory and an inhibitory loop. Potentials in mV, rates per second.
const NM = { a: 100, b: 50, e0: 2.5, v0: 6, r: 0.56 };
const wave = v => 2 * NM.e0 / (1 + Math.exp(NM.r * (NM.v0 - v)));
export const massInput = (eeg, { A = 3.25, B = 22, C = 135 } = {}) => { // the constant input that holds the EEG at a given steady value (closed form)
  const y0 = A / NM.a * wave(eeg), y2 = B / NM.b * C / 4 * wave(C / 4 * y0); return NM.a / A * (eeg + y2) - 0.8 * C * wave(C * y0);
};
const slope = (y, p, A, B, C, out) => {
  const [y0, y1, y2, u0, u1, u2] = y; out[0] = u0; out[1] = u1; out[2] = u2;
  out[3] = A * NM.a * wave(y1 - y2) - 2 * NM.a * u0 - NM.a * NM.a * y0;
  out[4] = A * NM.a * (p + 0.8 * C * wave(C * y0)) - 2 * NM.a * u1 - NM.a * NM.a * y1;
  out[5] = B * NM.b * C / 4 * wave(C / 4 * y0) - 2 * NM.b * u2 - NM.b * NM.b * y2;
};
export function simMass({ drive = 220, noise = 0, A = 3.25, B = 22, C = 135, seconds = 6, warm = 2, start = 0, seed = 3 } = {}) {
  const rng = makeRng(seed), dt = 0.0005, n = Math.round((seconds + warm) / dt), skip = Math.round(warm / dt), y = new Float64Array(6), k = [0, 1, 2, 3].map(() => new Float64Array(6)), z = new Float64Array(6), eeg = [], time = [];
  y[1] = start; let p = drive;
  for (let i = 0; i < n; i++) {
    if (i % 2 === 0) p = drive + noise * rng.n(); // a new random input every millisecond
    if (i >= skip && (i - skip) % 4 === 0) { time.push((i - skip) * dt); eeg.push(y[1] - y[2]); }
    slope(y, p, A, B, C, k[0]); for (let j = 0; j < 6; j++) z[j] = y[j] + dt / 2 * k[0][j]; slope(z, p, A, B, C, k[1]); for (let j = 0; j < 6; j++) z[j] = y[j] + dt / 2 * k[1][j]; slope(z, p, A, B, C, k[2]); for (let j = 0; j < 6; j++) z[j] = y[j] + dt * k[2][j]; slope(z, p, A, B, C, k[3]);
    for (let j = 0; j < 6; j++) y[j] += dt / 6 * (k[0][j] + 2 * k[1][j] + 2 * k[2][j] + k[3][j]);
  }
  return { time, eeg, ...massSpectrum(eeg, 0.002) };
}
export function massSpectrum(x, dt) { // amplitude in mV at 0.5 to 30 Hz, Hann window
  const n = x.length, m = x.reduce((a, b) => a + b, 0) / n, freq = [], amp = []; let best = 0, total = 0, mean = 0;
  for (let f = 0.5; f <= 30; f += 0.25) { let c = 0, s = 0; const w = 2 * Math.PI * f * dt;
    for (let i = 0; i < n; i++) { const h = (x[i] - m) * (1 - Math.cos(2 * Math.PI * i / n)); c += h * Math.cos(w * i); s += h * Math.sin(w * i); }
    freq.push(f); amp.push(2 * Math.hypot(c, s) / n); }
  for (let i = 1; i < amp.length; i++) if (amp[i] > amp[best]) best = i;
  for (let i = 0; i < amp.length; i++) { total += amp[i] ** 2; mean += freq[i] * amp[i] ** 2; }
  let v = 0; for (const q of x) v += (q - m) ** 2; return { freq, amp, peak: freq[best], centre: mean / (total || 1), sd: Math.sqrt(v / n) };
}
