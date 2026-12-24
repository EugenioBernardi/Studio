// Tsodyks and Markram's synapse: release probability u rises with use, the vesicle store x is spent by it. Times in ms.
// The muscle stage is an addition: a fibre fires if its endplate potential beats its own threshold.
export function simShortTerm({ rate = 20, pulses = 10, U = 0.5, recover = 800, facil = 0, receptors = 1, pause = 500 } = {}) {
  const gap = 1000 / rate, time = [], u = [], x = [], release = []; let uu = 0, xx = 1;
  const wait = d => { xx = 1 - (1 - xx) * Math.exp(-d / recover); uu = facil > 0 ? uu * Math.exp(-d / facil) : 0; };
  const fire = () => { uu += U * (1 - uu); const r = uu * xx; xx -= r; return r; };
  for (let i = 0; i < pulses; i++) { if (i) wait(gap); x.push(xx); const r = fire(); u.push(uu); release.push(r); time.push(i * gap); }
  wait(pause); const probe = fire(), muscle = release.map(r => muscleResponse(r, receptors)), first = muscle[0];
  return { time, u, x, release, probe, muscle, decrement: 1 - Math.min(...muscle) / first, increment: Math.max(...muscle) / first - 1, nadir: muscle.indexOf(Math.min(...muscle)) + 1 };
}
// Exact release per pulse once a long train has settled.
export function steadyRelease(rate, U, recover, facil) {
  const d = 1000 / rate, f = facil > 0 ? Math.exp(-d / facil) : 0, e = Math.exp(-d / recover), u = U / (1 - (1 - U) * f);
  return u * (1 - e) / (1 - (1 - u) * e);
}
// Healthy release (0.2) gives four times the threshold of the median fibre; thresholds are log-normal with SD 0.4.
export const muscleResponse = (release, receptors) => normalShare(Math.log(4 * receptors * release / 0.2) / 0.4);
function normalShare(z) { // Phi(z) by a rational approximation, error below 1.5e-7
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - tail : tail;
}
