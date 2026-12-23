import { makeRng } from './rng.js';
// Marr-Hildreth edges: blur the image, take the Laplacian, mark where the result crosses zero.
export const VIEW = 72;
export const logGain = (f, sigma) => { const q = 2 * Math.PI ** 2 * sigma ** 2 * f * f; return q * Math.exp(1 - q); }; // sensitivity to a grating of f cycles per pixel, peak 1
export const bestGrating = sigma => 1 / (Math.SQRT2 * Math.PI * sigma);
const drawScene = (scene, contrast, texture) => { // luminance 0 to 1, and which object each pixel belongs to
  const lum = new Float64Array(VIEW * VIEW), part = new Int8Array(VIEW * VIEW);
  for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) {
    const i = y * VIEW + x, disc = (x - 47.5) ** 2 + (y - 42.5) ** 2 < 17 ** 2, box = x >= 10 && x < 34 && y >= 12 && y < 40;
    if (scene === 1) { part[i] = x >= VIEW / 2 ? 1 : 0; lum[i] = 0.5 + contrast * (part[i] - 0.5); }
    else { part[i] = disc ? 2 : box ? 1 : 0; lum[i] = 0.5 + contrast * (disc ? 0.5 : box ? 0 : -0.5) + (scene === 3 ? 0.25 * (y / VIEW - 0.5) : 0); }
    if (part[i] && texture) lum[i] += texture * ((x >> 1) + (y >> 1) & 1 ? 0.5 : -0.5);
  }
  return { lum, part };
};
function filterLoG(img, sigma) { // sigma^2 times the Laplacian of the blurred image, mirrored at the border
  const r = Math.ceil(4 * sigma), g = [], h = []; for (let d = -r; d <= r; d++) { const e = Math.exp(-d * d / (2 * sigma ** 2)); g.push(e); h.push((d * d / sigma ** 2 - 1) * e); }
  const sg = g.reduce((a, b) => a + b, 0), mh = h.reduce((a, b) => a + b, 0) / h.length; for (let k = 0; k < g.length; k++) { g[k] /= sg; h[k] = (h[k] - mh) / sg; }
  const at = v => { v = ((v % (2 * VIEW)) + 2 * VIEW) % (2 * VIEW); return v < VIEW ? v : 2 * VIEW - 1 - v; }, idx = Array.from({ length: VIEW + 2 * r }, (_, k) => at(k - r));
  const pass = (a, k, down) => { const out = new Float64Array(VIEW * VIEW); for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) { let s = 0; for (let j = 0; j < k.length; j++) s += k[j] * (down ? a[idx[y + j] * VIEW + x] : a[y * VIEW + idx[x + j]]); out[y * VIEW + x] = s; } return out; };
  const a = pass(pass(img, h, false), g, true), b = pass(pass(img, g, false), h, true); return a.map((v, i) => v + b[i]);
}
function zeroCrossings(R, sigma, threshold) { // strength = slope at the crossing, scaled so that a clean step returns its own contrast
  const out = new Uint8Array(VIEW * VIEW), unit = sigma * Math.sqrt(2 * Math.PI);
  for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
    if (x + dx >= VIEW || y + dy >= VIEW) continue; const i = y * VIEW + x, j = (y + dy) * VIEW + x + dx;
    if (R[i] * R[j] < 0 && Math.abs(R[i] - R[j]) * unit > threshold) out[Math.abs(R[i]) <= Math.abs(R[j]) ? i : j] = 1;
  }
  return out;
}
const near2 = map => { const out = new Uint8Array(VIEW * VIEW); for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) if (map[y * VIEW + x]) for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < VIEW && Y < VIEW) out[Y * VIEW + X] = 1; } return out; };
export function simEdges({ sigma = 2, contrast = 0.6, noise = 0.05, texture = 0, threshold = 0.2, agree = 0, scene = 2, seed = 5 } = {}) {
  const rng = makeRng(seed), { lum, part } = drawScene(scene, contrast, texture), image = lum.map(v => v + noise * rng.n()), response = filterLoG(image, sigma); let edges = zeroCrossings(response, sigma, threshold);
  if (agree) { const wide = near2(zeroCrossings(filterLoG(image, 2 * sigma), 2 * sigma, threshold)); edges = edges.map((v, i) => v && wide[i]); }
  const truth = new Uint8Array(VIEW * VIEW); for (let y = 0; y < VIEW; y++) for (let x = 0; x < VIEW; x++) { const i = y * VIEW + x; if ((x + 1 < VIEW && part[i] !== part[i + 1]) || (y + 1 < VIEW && part[i] !== part[i + VIEW])) truth[i] = 1; }
  const zoneT = near2(truth), zoneE = near2(edges); let nT = 0, hit = 0, nE = 0, wrong = 0;
  for (let i = 0; i < truth.length; i++) { if (truth[i]) { nT++; if (zoneE[i]) hit++; } if (edges[i]) { nE++; if (!zoneT[i]) wrong++; } }
  return { image, response, edges, found: hit / nT, count: nE, falseShare: nE ? wrong / nE : 0 };
}
