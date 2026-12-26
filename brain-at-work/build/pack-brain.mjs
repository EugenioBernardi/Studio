// Copies the shapes this page needs out of the Jülich atlas into data/brain.js. Nothing in the atlas is changed.
// usage: node build/pack-brain.mjs [path to julich-brain-atlas/site]   (default: read from its git branch)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { NODES, resolve, shortOf } from '../src/nodes.js';
import { TRACTS } from '../src/links.js';

const root = new URL('..', import.meta.url).pathname;
let site = process.argv[2];
if (!site) { site = mkdtempSync(join(tmpdir(), 'jba-'));
  execFileSync('sh', ['-c', `git archive origin/claude/happy-euler-v9h6jy:julich-brain-atlas/site data vendor | tar x -C "${site}"`], { cwd: join(root, '..') }); }
const box = { self: {} }; vm.createContext(box);
for (const f of ['regions', 'ext_regions', 'tracts', 'pial', 'faces', 'surflab', 'sulc', 'meshv', 'meshf', 'ext_surflab', 'ext_meshv', 'ext_meshf', 'tr_lines']) vm.runInContext(readFileSync(join(site, `data/${f}.js`), 'utf8'), box);
const { ATLAS, ATLAS_EXT, ATLAS_BIN, ATLAS_TRACTS } = box.self, regions = [...ATLAS.regions, ...ATLAS_EXT.regions], NJ = ATLAS.regions.length;
const raw = (n, T) => { const b = gunzipSync(Buffer.from(ATLAS_BIN[n], 'base64')); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const enc = a => gzipSync(Buffer.from(a.buffer, a.byteOffset, a.byteLength), { level: 9 }).toString('base64');

// surface labels: Julich-Brain first, gaps filled from the other atlases
const s0 = raw('surflab', Uint8Array), s1 = raw('ext_surflab', Uint16Array), surf = Uint16Array.from(s0, (v, i) => s1[i] || v);
// closed shapes, both sources, in one list
const V = [raw('meshv', Int16Array), raw('ext_meshv', Int16Array)], F = [raw('meshf', Uint16Array), raw('ext_meshf', Uint16Array)], meshes = [];
let vo = 0, fo = 0; const v = [], f = [];
[ATLAS.meshes, ATLAS_EXT.meshes].forEach((m, k) => { for (const key in m) { const [a, n, c, q] = m[key];
  v.push(V[k].subarray(a * 3, (a + n) * 3)); f.push(F[k].subarray(c * 3, (c + q) * 3)); meshes.push([+key.slice(0, -1), key.slice(-1), vo, n, fo, q]); vo += n; fo += q; } });
const cat = (T, parts) => { const o = new T(parts.reduce((a, p) => a + p.length, 0)); let at = 0; for (const p of parts) { o.set(p, at); at += p.length; } return o; };
// a sample of real streamlines for the tracts that carry a link
const lines = raw('tr_lines', Int16Array), NP = ATLAS_TRACTS.np, keep = 36, tr = {}, pts = [];
for (const t of new Set(Object.values(TRACTS))) { const [f0, n] = ATLAS_TRACTS.t[t].s, step = Math.max(1, Math.floor(n / keep)), at = pts.length / 3 / NP; let c = 0;
  for (let s = 0; s < n && c < keep; s += step, c++) { let x = 0, y = 0, z = 0; for (let j = 0; j < NP; j++) { const o = ((f0 + s) * NP + j) * 3; x += lines[o]; y += lines[o + 1]; z += lines[o + 2]; pts.push(x, y, z); } } // stored as steps, in 1/20 mm
  tr[t] = [at, c]; }
const slim = regions.map((r, i) => ({ n: r.name, s: shortOf(r.name), x: i >= NJ ? 1 : 0, c: r.cover ? 1 : 0, L: r.L?.com ?? null, R: r.R?.com ?? null }));
// each structure: the shapes it is drawn from, which side of the brain it is taken from, and the centre the links run between
const nodes = Object.fromEntries(Object.keys(NODES).map(k => { const a = resolve(regions, k), side = NODES[k].side;
  const pts = a.flatMap(i => (side === 'R' ? ['R'] : side === 'L' ? ['L'] : ['L', 'R']).map(h => regions[i][h]?.com).filter(Boolean));
  if (!pts.length) throw new Error(`No centre for ${k}`);
  const c = [0, 1, 2].map(j => +(pts.reduce((s, p) => s + p[j], 0) / pts.length).toFixed(1));
  return [k, { a, s: side, c, n: NODES[k].name, t: NODES[k].short }]; }));
const out = { regions: slim, nodes, meshes, tracts: tr, np: NP,
  bin: { pial: ATLAS_BIN.pial, faces: ATLAS_BIN.faces, sulc: ATLAS_BIN.sulc, surf: enc(surf), meshv: enc(cat(Int16Array, v)), meshf: enc(cat(Uint16Array, f)), lines: enc(Int16Array.from(pts)) } };
mkdirSync(join(root, 'data'), { recursive: true });
writeFileSync(join(root, 'data/brain.json'), JSON.stringify(out));
for (const x of ['three.min.js', 'OrbitControls.js', 'LICENSE']) { mkdirSync(join(root, 'vendor'), { recursive: true }); writeFileSync(join(root, 'vendor', x), readFileSync(join(site, 'vendor', x))); }
console.log(`data/brain.json ${(JSON.stringify(out).length / 1e6).toFixed(1)} MB, ${meshes.length} shapes, ${Object.keys(tr).length} tracts; covers: ${slim.filter(r => r.c).map(r => r.s).join(', ')}`);
