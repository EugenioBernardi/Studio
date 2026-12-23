import { makeRng } from './rng.js';
// Frequency tagging of syntax. Four-word sentences (adjective noun, verb noun) arrive at a steady rate.
// Every word evokes a response. "build" adds a response when a phrase or a sentence is completed.
// "lexical" adds a response that depends only on the category of the word, with no combining.
const CAT = [-0.5, 0.5, -1, 0.5]; // adjective, noun, verb, noun: arbitrary sizes, only their pattern matters
const LOCK = [0, 0.5, 0, 1]; // after words 2 and 4 a phrase is complete, after word 4 the sentence as well
export function simSyntax({ build = 1, lexical = 0, mixed = 0, scrambled = 0, noise = 0.7, rate = 4, trials = 24, sentences = 12, seed = 9 } = {}) {
  const rng = makeRng(seed), fs = 100, per = Math.round(fs / rate), n = 4 * sentences * per, mean = new Float64Array(n), tau = 5; // 50 ms response
  const kernel = Array.from({ length: 40 }, (_, i) => i / tau * Math.exp(1 - i / tau)), a = 0.9, b = noise * Math.sqrt(1 - a * a);
  const shuffle = x => { for (let i = 3; i > 0; i--) { const j = Math.floor(rng.u() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  for (let q = 0; q < trials; q++) {
    for (let s = 0; s < sentences; s++) {
      const broken = rng.u() < scrambled, varied = rng.u() < mixed, order = shuffle([0, 1, 2, 3]); // broken: jumbled words, no phrases. varied: another word order with the same phrase boundaries
      for (let w = 0; w < 4; w++) {
        const c = CAT[broken || varied ? order[w] : w], amp = 1 + (broken ? 0 : build * LOCK[w]) + lexical * c, at = (4 * s + w) * per;
        for (let i = 0; i < 40 && at + i < n; i++) mean[at + i] += amp * kernel[i] / trials;
      }
    }
    let e = noise * rng.n(); for (let i = 0; i < n; i++) { mean[i] += e / trials; e = a * e + b * rng.n(); }
  }
  // Spectrum of the average over trials, at exact multiples of the sentence rate divided by the number of sentences.
  const m = mean.reduce((p, v) => p + v, 0) / n, freq = [], amp = [], re = [], im = [];
  for (let k = 1; k <= Math.round(4.6 * sentences); k++) { let c = 0, s = 0; for (let i = 0; i < n; i++) { const h = 2 * Math.PI * k * i / n; c += (mean[i] - m) * Math.cos(h); s += (mean[i] - m) * Math.sin(h); } freq.push(k * fs / n); amp.push(2 * Math.hypot(c, s) / n); re.push(2 * c / n); im.push(2 * s / n); }
  const at = h => h * sentences - 1, near = k => [-3, -2, -1, 1, 2, 3].reduce((p, d) => p + amp[k + d] / 6, 0); // peak against its six neighbours
  const level = [1, 2, 4].map(h => ({ hz: h * rate / 4, amp: amp[at(h)], ratio: amp[at(h)] / near(at(h)), re: re[at(h)], im: im[at(h)] }));
  return { t: Array.from({ length: n }, (_, i) => i / fs), mean: Array.from(mean), freq, amp, sentence: level[0], phrase: level[1], word: level[2], n, per };
}
