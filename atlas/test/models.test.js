import test from 'node:test';
import assert from 'node:assert/strict';
import { simHH, hhRates } from '../models/hodgkin-huxley.js';
import { simFHN, fhnFixedPoint } from '../models/fitzhugh-nagumo.js';
import { simLIF, lifRate } from '../models/integrate-and-fire.js';
import { simSTDP, stdpWindow } from '../models/stdp.js';
import { simEI } from '../models/ei-balance.js';
import { simHopfield } from '../models/attractor-memory.js';
import { simDDM, ddmExact } from '../models/drift-diffusion.js';
import { simEpileptor } from '../models/epileptor.js';
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('Hodgkin-Huxley: silent, repetitive, and blocked regimes', () => {
  assert.equal(simHH({ I: 2 }).spikes.length, 0);
  near(simHH({ I: 10 }).rate, 68, 1.5);
  assert.ok(simHH({ I: 160 }).spikes.length <= 2);
  assert.ok(simHH({ gNa: 60 }).spikes.length < simHH().spikes.length);
});
test('Hodgkin-Huxley: rate functions are smooth at -40 and -55 mV', () => {
  near(hhRates(-40).am, 1, 1e-9); near(hhRates(-55).an, 0.1, 1e-9);
  near(hhRates(-40 + 1e-5).am, 1, 1e-5);
});
test('FitzHugh-Nagumo: oscillates only between the two Hopf points', () => {
  for (const [I, stable] of [[0.32, true], [0.34, false], [1.41, false], [1.43, true]]) assert.equal(fhnFixedPoint({ I }).stable, stable);
  assert.ok(simFHN({ I: 0.5 }).amplitude > 3); assert.ok(simFHN({ I: 0, T: 400 }).amplitude < 0.01);
});
test('Integrate-and-fire: matches the exact rate; zero at or below rheobase', () => {
  for (const I of [0.16, 0.2, 0.4]) near(simLIF({ I, T: 10000 }).rate, lifRate({ I }), 0.6);
  assert.equal(lifRate({ I: 0.15 }), 0); assert.equal(lifRate({ I: 0 }), 0);
  const noisy = simLIF({ I: 0.14, sigma: 4, T: 10000 }); assert.ok(noisy.rate > 1 && noisy.cv > 0.3);
});
test('Integrate-and-fire: free membrane noise has the stated size', () => {
  const V = simLIF({ I: -0.3, sigma: 4, T: 60000 }).V, m = V.reduce((a, b) => a + b) / V.length;
  near(Math.sqrt(V.reduce((a, b) => a + (b - m) ** 2, 0) / V.length), 4, 0.2);
});
test('STDP: sign follows order; correlated inputs win', () => {
  assert.ok(stdpWindow(10) > 0 && stdpWindow(-10) < 0 && stdpWindow(0) === 0);
  const r = simSTDP(); assert.ok(r.finalCorrelated > 0.9 && r.finalIndependent < 0.5);
  assert.ok(r.weights.every(w => w >= 0 && w <= 1));
});
test('E/I network: inhibition slows firing and makes it irregular', () => {
  const exc = simEI({ g: 3 }), inh = simEI({ g: 5 });
  assert.ok(exc.rate > 3 * inh.rate); assert.ok(exc.cv < 0.4 && inh.cv > 0.7);
});
test('Attractor memory: completes, tolerates damage, fails when overloaded', () => {
  assert.ok(simHopfield().overlap > 0.98); assert.ok(simHopfield({ loss: 0.5 }).overlap > 0.95);
  let s = 0; for (let k = 1; k <= 5; k++) s += simHopfield({ P: 100, seed: k }).overlap / 5; assert.ok(s < 0.6);
});
test('Drift-diffusion: simulation matches the exact solution, including zero drift', () => {
  for (const q of [{ v: 0 }, { v: 1 }, { v: 2, a: 1, z: 0.3 }, { v: -1 }]) {
    const r = simDDM({ ...q, n: 20000 }), e = ddmExact(q); near(r.pUpper, e.pUpper, 0.015); near(r.meanRT - 0.3, e.meanDT, 0.015);
  }
});
test('Epileptor: spontaneous seizures only above the critical excitability', () => {
  assert.ok(simEpileptor({ x0: -1.6 }).seizures >= 2); assert.equal(simEpileptor({ x0: -2.2 }).seizures, 0);
});
