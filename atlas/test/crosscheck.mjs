// Compares every R companion with the JavaScript model it mirrors. Needs Rscript, knitr and jsonlite.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { simHH } from '../models/hodgkin-huxley.js';
import { simFHN } from '../models/fitzhugh-nagumo.js';
import { simLIF, lifRate } from '../models/integrate-and-fire.js';
import { simSTDP, stdpWindow } from '../models/stdp.js';
import { simEI } from '../models/ei-balance.js';
import { simHopfield } from '../models/attractor-memory.js';
import { simDDM, ddmExact } from '../models/drift-diffusion.js';
import { simEpileptor } from '../models/epileptor.js';

const run = promisify(execFile), here = p => fileURLToPath(new URL(p, import.meta.url));
// Each entry: [JavaScript value, absolute tolerance]. Tight where the model is deterministic, wider where noise differs.
const js = {
  'hodgkin-huxley': () => { const r = simHH(); return { spikes: [r.spikes.length, 0], rate: [r.rate, 0.1], peak: [r.peak, 0.1] }; },
  'fitzhugh-nagumo': () => { const r = simFHN(); return { amplitude: [r.amplitude, 0.01], fixed_v: [r.fixed.v, 1e-6], trace: [r.fixed.trace, 1e-6] }; },
  'integrate-and-fire': () => { const r = simLIF({ T: 5000 }), q = simLIF({ I: 0.14, sigma: 4, T: 20000 });
    return { rate: [r.rate, 0.2], exact: [lifRate({ I: 0.2 }), 1e-9], noisy_rate: [q.rate, 2.5], noisy_cv: [q.cv, 0.08] }; },
  'stdp': () => { const r = simSTDP(); return { correlated: [r.finalCorrelated, 0.05], independent: [r.finalIndependent, 0.08],
    window_plus10: [stdpWindow(10, { ratio: 1.15 }), 1e-9], window_minus10: [stdpWindow(-10, { ratio: 1.15 }), 1e-9] }; },
  'ei-balance': () => { const r = simEI(), q = simEI({ g: 3 }); return { rate: [r.rate, 4], cv: [r.cv, 0.12], rate_g3: [q.rate, 12], cv_g3: [q.cv, 0.08] }; },
  'attractor-memory': () => { const r = simHopfield(), o = []; for (let s = 1; s <= 10; s++) o.push(simHopfield({ P: 100, seed: s }).overlap);
    return { overlap: [r.overlap, 0.02], start: [r.startOverlap, 1e-9], overloaded: [o.reduce((a, b) => a + b) / 10, 0.12] }; },
  'drift-diffusion': () => { const r = simDDM({ n: 10000 }), e = ddmExact({}); return { p_upper: [r.pUpper, 0.02], mean_rt: [r.meanRT, 0.02], exact_p: [e.pUpper, 1e-9], exact_dt: [e.meanDT, 1e-9] }; },
  'epileptor': () => { const r = simEpileptor({ noise: 0 }); return { onset_1: [r.onsets[0], 1], offset_1: [r.offsets[0], 1], onset_3: [r.onsets[2], 1],
    seizures_clean: [r.seizures, 0], noisy_fraction: [simEpileptor().ictalFraction, 0.04], seizures_quiet: [simEpileptor({ x0: -2.3 }).seizures, 0] }; },
};
let bad = 0;
await Promise.all(Object.keys(js).map(async id => {
  const { stdout } = await run('Rscript', [here('./run-companion.R'), here(`../companions/${id}.Rmd`)]);
  const r = JSON.parse(stdout), mine = js[id]();
  for (const k of new Set([...Object.keys(r), ...Object.keys(mine)])) {
    const ok = k in r && k in mine && Math.abs(r[k] - mine[k][0]) <= mine[k][1] + 1e-12;
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${id.padEnd(20)} ${k.padEnd(15)} R ${r[k]}  JS ${mine[k]?.[0]}  tolerance ${mine[k]?.[1]}`);
  }
}));
console.log(bad ? `${bad} mismatches` : 'All companions agree with the site.');
process.exit(bad ? 1 : 0);
