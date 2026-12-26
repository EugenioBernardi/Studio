import { makeRng } from './rng.js';
import { spared, recorder } from './common.js';
// Task 8. What does a thing mean? Here meaning is nothing but the pattern that lets one sense recover the others.
// Each sense keeps its own code: how a thing looks, how it sounds, what the hands do with it, and its name. Those are the spokes.
// All of them meet in one pattern in the temporal pole, the hub, which is trained only to let each spoke be recovered from the others
// (Rogers et al. 2004; Patterson, Nestor and Rogers 2007; Lambon Ralph et al. 2017). Nothing in it is a dictionary entry.
// Because features shared by a whole category are carried by many training patterns and distinctive ones by a single pattern,
// wearing the hub down costs the distinctive before the shared. That is not written into the model: it is measured from it, and it holds
// while damage is mild or moderate. Under severe damage the gap closes and reverses, because too little is left for either.
export const SPOKES = [{ id: 'lo', name: 'how it looks' }, { id: 'snd', name: 'how it sounds' }, { id: 'act', name: 'what the hands do' }, { id: 'wrd', name: 'its name' }];
export const ITEMS = [
  { name: 'dog', kind: 'animal', lo: ['fur', 'four legs'], snd: ['barks'], act: ['stroke'] },
  { name: 'canary', kind: 'animal', lo: ['feathers', 'small', 'yellow'], snd: ['sings'], act: ['stroke'] },
  { name: 'penguin', kind: 'animal', lo: ['feathers', 'black and white'], snd: ['brays'], act: ['stroke'], odd: true },
  { name: 'hammer', kind: 'tool', lo: ['metal', 'heavy'], snd: ['bangs'], act: ['swing', 'grip'] },
  { name: 'saw', kind: 'tool', lo: ['metal', 'toothed'], snd: ['rasps'], act: ['push and pull', 'grip'] },
  { name: 'spoon', kind: 'tool', lo: ['metal', 'small'], snd: ['clinks'], act: ['scoop', 'grip'] },
  { name: 'apple', kind: 'fruit', lo: ['round', 'red'], snd: ['crunches'], act: ['bite'] },
  { name: 'banana', kind: 'fruit', lo: ['long', 'yellow'], snd: ['squashes'], act: ['peel', 'bite'] },
  { name: 'lemon', kind: 'fruit', lo: ['round', 'yellow'], snd: ['squashes'], act: ['squeeze'], odd: true },
];
const SHARED = { animal: { lo: ['eyes'], snd: ['calls'], act: ['approach'] }, tool: { lo: ['made'], snd: ['knocks'], act: ['hold'] }, fruit: { lo: ['skin'], snd: ['dull'], act: ['eat'] } };
export const HUB = 12, EPOCHS = 2600, RATE = 0.28;
function vocabulary() { const v = { lo: [], snd: [], act: [], wrd: ITEMS.map(i => i.name) };
  for (const it of ITEMS) for (const k of ['lo', 'snd', 'act']) { for (const f of it[k]) if (!v[k].includes(f)) v[k].push(f); for (const f of SHARED[it.kind][k]) if (!v[k].includes(f)) v[k].push(f); }
  return v; }
export function buildSemantics(seed = 23) {
  const v = vocabulary(), parts = SPOKES.map(s => v[s.id]), sizes = parts.map(p => p.length), total = sizes.reduce((a, b) => a + b, 0), at = []; let o = 0;
  for (const n of sizes) { at.push(o); o += n; }
  const pattern = it => { const x = new Float64Array(total);
    SPOKES.forEach((s, j) => { const own = s.id === 'wrd' ? [it.name] : [...it[s.id], ...SHARED[it.kind][s.id]];
      own.forEach(f => { const k = parts[j].indexOf(f); if (k >= 0) x[at[j] + k] = 1; }); }); return x; };
  const data = ITEMS.map(pattern), rng = makeRng(seed), sig = z => 1 / (1 + Math.exp(-z));
  // one hidden layer, the hub; trained to put every spoke back from whichever spokes are given
  const W1 = Array.from({ length: HUB }, () => Float64Array.from({ length: total }, () => 0.4 * rng.n())), b1 = new Float64Array(HUB);
  const W2 = Array.from({ length: total }, () => Float64Array.from({ length: HUB }, () => 0.4 * rng.n())), b2 = new Float64Array(total);
  const forward = (x, keepHub = 1, noise = 0, rg = null) => { const h = new Float64Array(HUB);
    for (let i = 0; i < HUB; i++) { let a = b1[i]; for (let j = 0; j < total; j++) a += W1[i][j] * x[j]; h[i] = sig(a) * keepHub + (noise && rg ? noise * rg.n() : 0); }
    const y = new Float64Array(total); for (let i = 0; i < total; i++) { let a = b2[i]; for (let j = 0; j < HUB; j++) a += W2[i][j] * h[j]; y[i] = sig(a); } return { h, y }; };
  for (let ep = 0; ep < EPOCHS; ep++) { const order = [...data.keys()];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rng.u() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } // Fisher-Yates: a sort with a random comparator is not a shuffle
    for (const n of order) { const target = data[n];
      for (const mask of [null, 0, 1, 2, 3]) { const x = Float64Array.from(target); if (mask !== null) for (let j = 0; j < total; j++) if (j < at[mask] || j >= at[mask] + sizes[mask]) x[j] = 0;
        const { h, y } = forward(x), dy = new Float64Array(total), dh = new Float64Array(HUB);
        for (let i = 0; i < total; i++) dy[i] = (y[i] - target[i]) * y[i] * (1 - y[i]);
        for (let i = 0; i < HUB; i++) { let a = 0; for (let k = 0; k < total; k++) a += W2[k][i] * dy[k]; dh[i] = a * h[i] * (1 - h[i]); }
        for (let k = 0; k < total; k++) { b2[k] -= RATE * dy[k]; for (let i = 0; i < HUB; i++) W2[k][i] -= RATE * dy[k] * h[i]; }
        for (let i = 0; i < HUB; i++) { b1[i] -= RATE * dh[i]; for (let j = 0; j < total; j++) if (x[j]) W1[i][j] -= RATE * dh[i] * x[j]; } } } }
  // which features belong to one item alone, and which to a whole category
  const count = new Int32Array(total); data.forEach(x => { for (let j = 0; j < total; j++) if (x[j]) count[j]++; });
  return { v, parts, sizes, at, total, data, forward, count, sig };
}
let CACHE = null;
export function semantics(seed = 23) { if (!CACHE) CACHE = buildSemantics(seed); return CACHE; }
export function runMeaning(brain = {}, { seed = 23, from = 0 } = {}) {
  const s = k => spared(brain, k), S = semantics(seed), rng = makeRng(seed + 7), keep = s('hub'), spoke = SPOKES.map(p => s(p.id));
  const probe = (n, give) => { const x = new Float64Array(S.total); const j = give, src = S.data[n];
    for (let i = S.at[j]; i < S.at[j] + S.sizes[j]; i++) x[i] = src[i] * spoke[j];
    const { h, y } = S.forward(x, keep, (1 - keep) * 0.35, rng), word = [];
    for (let i = 0; i < S.sizes[3]; i++) word.push(y[S.at[3] + i] * spoke[3]);
    const best = word.indexOf(Math.max(...word));
    let shared = 0, sn = 0, distinct = 0, dn = 0;
    // only the features this thing actually has are counted, so that saying "absent" to everything scores nothing
    for (let i = 0; i < S.at[3]; i++) { if (!S.data[n][i]) continue; const got = y[i] > 0.5 ? 1 : 0;
      if (S.count[i] >= 3) { sn++; shared += got; } else { dn++; distinct += got; } }
    const kinds = ['animal', 'tool', 'fruit'].map(kind => { const members = ITEMS.map((it, m) => it.kind === kind ? m : -1).filter(m => m >= 0);
      return members.reduce((a, m) => a + word[m], 0) / members.length; });
    const right = ['animal', 'tool', 'fruit'][kinds.indexOf(Math.max(...kinds))];
    return { h, y, word, named: Math.max(...word) > 0.3 ? ITEMS[best].name : null, ok: Math.max(...word) > 0.3 && best === n,
      kind: right, kindOk: right === ITEMS[n].kind, shared: sn ? shared / sn : 0, distinct: dn ? distinct / dn : 0 }; };
  const seeing = ITEMS.map((_, n) => probe(n, 0)), hearing = ITEMS.map((_, n) => probe(n, 1)), doing = ITEMS.map((_, n) => probe(n, 2));
  const odd = ITEMS.map((it, n) => it.odd ? n : -1).filter(n => n >= 0), typical = ITEMS.map((it, n) => it.odd ? -1 : n).filter(n => n >= 0);
  const DUR = 2.1, show = [from, from + 3, from + 6], R = recorder(show.length * DUR, 50, ['lo', 'snd', 'act', 'wrd', 'hub', 'itc', 'ipl']);
  const panel = [], mark = new Int16Array(R.n);
  for (let i = 0; i < R.n; i++) { const j = Math.min(show.length - 1, Math.floor(i / (DUR * R.fps))), n = show[j], t = i / R.fps - j * DUR, o = seeing[n];
    const inp = t > 0.15 ? Math.min(1, (t - 0.15) / 0.25) : 0, hub = t > 0.4 ? Math.min(1, (t - 0.4) / 0.4) : 0, out = t > 0.9 ? Math.min(1, (t - 0.9) / 0.4) : 0;
    panel.push({ item: n, give: 0, step: out, word: out > 0.6 ? o.named : null }); mark[i] = n;
    const live = o.h.reduce((a, b) => a + b, 0) / HUB;
    R.put(i, { lo: inp * 0.9 * spoke[0], snd: out * 0.55 * spoke[1] * keep, act: out * 0.6 * spoke[2] * keep, wrd: out * (o.named ? 0.9 : 0.15) * spoke[3] * keep,
      hub: hub * Math.min(1, live * 1.4) * keep, itc: inp * 0.6 * spoke[0] * s('itc'), ipl: out * 0.4 * spoke[2] * s('ipl') }); }
  const pc = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
  const metrics = { fromSight: pc(seeing.map(o => o.ok ? 1 : 0)), fromSound: pc(hearing.map(o => o.ok ? 1 : 0)), fromAction: pc(doing.map(o => o.ok ? 1 : 0)),
    category: pc(seeing.map(o => o.kindOk ? 1 : 0)), shared: pc(seeing.map(o => o.shared)), distinct: pc(seeing.map(o => o.distinct)),
    typicalNamed: pc(typical.map(n => seeing[n].ok ? 1 : 0)), oddNamed: pc(odd.map(n => seeing[n].ok ? 1 : 0)), keep };
  metrics.gap = metrics.shared - metrics.distinct;
  return { ...R, view: { seeing, hearing, doing, items: ITEMS, show, panel, mark, dur: DUR, spokes: SPOKES }, speed: 0.7,
    plot: { title: 'What survives', unit: 'share right', bars: [{ name: 'Category', v: metrics.category }, { name: 'Shared features', v: metrics.shared }, { name: 'Distinctive features', v: metrics.distinct }, { name: 'Name from sight', v: metrics.fromSight }, { name: 'Name from sound', v: metrics.fromSound }], perItem: ITEMS.map((it, n) => ({ name: it.name, kind: it.kind, odd: !!it.odd, ok: seeing[n].ok, named: seeing[n].named })) }, metrics,
    phases: show.map((n, j) => ({ t: j * DUR, title: `Seeing a ${ITEMS[n].name}`,
      text: j === 0 ? 'Only the visual spoke is given. It drives the hub, and the hub puts back the sound, the action and the name.'
        : j === 1 ? 'A different category, the same machinery. Nothing in the hub is reserved for one kind of thing.'
        : 'With the hub worn down, the shared features of the category come back before the features that pick this thing out from its neighbours.' })),
    outcome: `Named from sight ${Math.round(100 * metrics.fromSight)}%, from sound ${Math.round(100 * metrics.fromSound)}%, from the hands ${Math.round(100 * metrics.fromAction)}%; category right ${Math.round(100 * metrics.category)}%; features kept, shared ${Math.round(100 * metrics.shared)}% against distinctive ${Math.round(100 * metrics.distinct)}%` };
}
