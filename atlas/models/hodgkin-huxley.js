// Hodgkin & Huxley (1952), modern sign convention, rest at -65 mV, RK4.
// Units: mV, ms, uA/cm2, mS/cm2, uF/cm2.
const ratio = (x, k) => Math.abs(x) < 1e-6 ? k : x / (1 - Math.exp(-x / k)); // limit at x = 0 is k

export function hhRates(V) {
  return {
    am: 0.1 * ratio(V + 40, 10), bm: 4 * Math.exp(-(V + 65) / 18),
    ah: 0.07 * Math.exp(-(V + 65) / 20), bh: 1 / (1 + Math.exp(-(V + 35) / 10)),
    an: 0.01 * ratio(V + 55, 10), bn: 0.125 * Math.exp(-(V + 65) / 80),
  };
}

export function simHH({ I = 10, gNa = 120, gK = 36, temp = 6.3, T = 100, dt = 0.01, on = 10, off = 90 } = {}) {
  const gL = 0.3, ENa = 50, EK = -77, EL = -54.4, q = Math.pow(3, (temp - 6.3) / 10);
  const f = (V, m, h, n, Ie) => {
    const r = hhRates(V);
    return [
      Ie - gNa * m * m * m * h * (V - ENa) - gK * n ** 4 * (V - EK) - gL * (V - EL),
      q * (r.am * (1 - m) - r.bm * m), q * (r.ah * (1 - h) - r.bh * h), q * (r.an * (1 - n) - r.bn * n),
    ];
  };
  const r0 = hhRates(-65);
  let s = [-65, r0.am / (r0.am + r0.bm), r0.ah / (r0.ah + r0.bh), r0.an / (r0.an + r0.bn)];
  const steps = Math.round(T / dt), keep = 5;
  const t = [], V = [], m = [], h = [], n = [], spikes = [];
  for (let k = 0; k <= steps; k++) {
    const time = k * dt;
    if (k % keep === 0) { t.push(time); V.push(s[0]); m.push(s[1]); h.push(s[2]); n.push(s[3]); }
    const Ie = time >= on && time < off ? I : 0;
    const k1 = f(...s, Ie), k2 = f(...s.map((x, i) => x + dt / 2 * k1[i]), Ie),
      k3 = f(...s.map((x, i) => x + dt / 2 * k2[i]), Ie), k4 = f(...s.map((x, i) => x + dt * k3[i]), Ie);
    const nx = s.map((x, i) => x + dt / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    if (s[0] < 0 && nx[0] >= 0) spikes.push(time);
    s = nx;
  }
  const isi = spikes.slice(1).map((x, i) => x - spikes[i]);
  return { t, V, m, h, n, spikes, rate: isi.length ? 1000 / isi[isi.length - 1] : 0, peak: V.reduce((a, b) => Math.max(a, b)) };
}
