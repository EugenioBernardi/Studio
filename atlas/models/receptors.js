// Two-state receptors (closed or open) with the rate constants fitted by Destexhe, Mainen and Sejnowski to a 1 ms, 1 mM pulse of transmitter.
// Rates per ms and per mM. Between changes of transmitter the open share follows an exact exponential, so no integration error arises.
export const RECEPTORS = { ampa: { on: 1.1, off: 0.19, rev: 0, g: 1 }, nmda: { on: 0.072, off: 0.0066, rev: 0, g: 1 }, gaba: { on: 5, off: 0.18, rev: -80, g: 1 } };
export const mgFree = (v, mg = 1) => 1 / (1 + Math.exp(-0.062 * v) * mg / 3.57); // share of NMDA channels free of magnesium (Jahr and Stevens 1990)
export function simReceptors({ pulses = 1, rate = 50, transmitter = 1, voltage = -60, mg = 1, benzo = 1, lost = 0, blocked = 0, window = 400 } = {}) {
  const dt = 0.1, n = Math.round(window / dt), every = Math.round(1000 / rate / dt), width = Math.round(1 / dt), begin = 100, time = [], out = {}, open = {}, peak = {}, charge = {};
  for (let i = 0; i <= n; i++) time.push(i * dt);
  for (const k of ['ampa', 'nmda', 'gaba']) {
    const q = RECEPTORS[k], on = q.on * (k === 'gaba' ? benzo : 1), drive = k === 'nmda' ? (1 - blocked) * mgFree(voltage, mg) : k === 'gaba' ? 1 - lost : 1; let r = 0; open[k] = []; out[k] = [];
    for (let i = 0; i <= n; i++) {
      open[k].push(r); out[k].push(q.g * drive * r * (voltage - q.rev)); // nS times mV = pA
      const since = i - begin, bound = since >= 0 && since % every < width && Math.floor(since / every) < pulses, T = bound ? transmitter : 0, speed = on * T + q.off, goal = on * T / speed; r = goal + (r - goal) * Math.exp(-speed * dt);
    }
    peak[k] = Math.max(...open[k]); charge[k] = out[k].reduce((a, b) => a + b, 0) * dt / 1000; // pC
  }
  return { time, open, current: out, peak, charge };
}
