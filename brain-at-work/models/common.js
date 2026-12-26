// Shared by all tasks. A run is computed once into a recording, then drawn at any time t.
// brain = { lesions: { node: 0..1 }, dopamine: 0..1.5 } where dopamine 1 is healthy.
export const spared = (brain, node) => 1 - Math.min(1, Math.max(0, brain?.lesions?.[node] ?? 0)); // share of a structure still working
export const dopamineOf = (brain, source = 'snc') => Math.max(0, brain?.dopamine ?? 1) * spared(brain, source);
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const relu = v => v > 0 ? v : 0;
export const sig = v => 1 / (1 + Math.exp(-v));
export function recorder(dur, fps, nodes) {
  const n = Math.round(dur * fps) + 1, act = {}; for (const k of nodes) act[k] = new Float32Array(n);
  return { dur, fps, n, act, at: t => Math.min(n - 1, Math.max(0, Math.round(t * fps))),
    put(i, values) { for (const k in values) act[k][i] = clamp(values[k]); } };
}
