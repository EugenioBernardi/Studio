// The page. State is small: which task, where we are in it, and what the brain is like.
// Everything drawn is a function of that state, so any moment can be drawn again exactly, forwards or backwards.
import { createBrain, VIEWS } from './brain3d.js';
import { TASKS, byId } from './tasks.js';
import { TRACTS } from './links.js';
import { CONTENT } from './content.js';
import { chart, table } from './plot.js';
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { task: 'sequence', t: 0, playing: false, speed: 1, lesions: {}, dopamine: 1, options: {}, view: 'left' };
const QUIET = matchMedia('(prefers-reduced-motion: reduce)').matches;
let BRAIN = null, brain3d = null, run = null, NODE = {}, lastChart = null, chartAt = -1;
const brainOf = () => ({ lesions: { ...S.lesions }, dopamine: S.dopamine });
// stand-in for a browser with no working WebGL: the page keeps every part that is not the picture
const flat = () => ({ render() {}, resize() {}, setColours() {}, setLinks() {}, setLinkGlow() {}, setHalos() {}, setHaloGlow() {}, lookAt() {}, focus() {}, spin() {}, zoom() {}, wide() {}, pickAt: () => null });
const keyOf = () => `${S.task}|${JSON.stringify(S.lesions)}|${S.dopamine}|${JSON.stringify(S.options)}`;
const cache = new Map();
function compute() { const k = keyOf(); if (cache.has(k)) return cache.get(k);
  const task = byId[S.task], r = task.run(brainOf(), { ...S.options }); cache.set(k, r); if (cache.size > 60) cache.delete(cache.keys().next().value); return r; }
// activity of a structure at a time, with the frames either side blended
const at = (node, t) => { const a = run.act[node]; if (!a) return 0; const x = Math.max(0, Math.min(run.n - 1, t * run.fps)), i = Math.floor(x), f = x - i;
  return a[i] * (1 - f) + (a[Math.min(run.n - 1, i + 1)] ?? a[i]) * f; };
// A structure at rest is a cool violet; at full activity it is hot pink, through a warm middle. The step from rest to
// burning has to be large, because at a glance the eye compares brightness between structures, not along a scale.
const DIM = [0.30, 0.24, 0.44], MID = [0.86, 0.33, 0.56], LIVE = [1.0, 0.72, 0.82], CUT = [0.42, 0.47, 0.56];
function paint() { const task = byId[S.task], inTask = new Set(task.nodes);
  brain3d.setColours(k => { if (!inTask.has(k)) return null;                      // not part of this task: left as glass
    const les = S.lesions[k] || 0;
    if (les >= 0.999) return [...CUT, 0.6];
    const a = Math.max(0, Math.min(1, at(k, S.t))), g = a * a * (3 - 2 * a);        // ease so that the eye reads the peaks
    const c = [0, 1, 2].map(j => g < 0.5 ? DIM[j] + (MID[j] - DIM[j]) * (g * 2) : MID[j] + (LIVE[j] - MID[j]) * (g * 2 - 1));
    const mix = [0, 1, 2].map(j => Math.min(1, c[j] * (1 - les) + CUT[j] * les));
    return [...mix, 0.40 + 0.60 * g - 0.14 * les]; });
  brain3d.setLinkGlow(at, run.act, S.t);
  brain3d.setHaloGlow(k => (S.lesions[k] || 0) >= 0.999 ? 0 : at(k, S.t) * (1 - (S.lesions[k] || 0)));
}
function phaseNow() { let p = run.phases[0]; for (const q of run.phases) if (q.t <= S.t + 1e-6) p = q; return p; }
function drawCaption() { const p = phaseNow(); $('caption').innerHTML = `<b>${esc(p.title)}</b><span>${esc(p.text)}</span>`; }
function drawBars() { const task = byId[S.task];
  for (const k of task.nodes) { const el = NODE[k]; if (!el) continue; const a = Math.max(0, Math.min(1, at(k, S.t)));
    el.bar.style.width = `${(a * 100).toFixed(1)}%`; el.bar.style.background = S.lesions[k] ? 'var(--cut)' : 'var(--hot)'; } }
function drawChart(force) { const p = run.plot; if (!p) { $('chartcard').hidden = true; return; } $('chartcard').hidden = false;
  const tick = p.series ? Math.round(S.t * 12) : p.at ? (p.at.filter(([ts]) => ts <= S.t + 1e-6).length) : 0;
  if (!force && tick === chartAt) return; chartAt = tick;
  lastChart = chart(p, run.dur, S.t); $('charttitle').textContent = p.title; $('chartbox').innerHTML = lastChart.svg + '<div class="tip" id="tip" hidden></div>';
  if (force) $('tablebox').innerHTML = `<details><summary>The same numbers as a table</summary>${table(p)}</details>`; }
function drawOutcome() { $('outcome').textContent = run.outcome; }
// ---- the right-hand panel ----
function panel() { const task = byId[S.task], c = CONTENT[S.task], cut = Object.keys(S.lesions).filter(k => S.lesions[k] > 0);
  $('panel').innerHTML = `
  <div class="card"><h2>What happens</h2><p class="outcome" id="outcome"></p>
    <p class="note">${task.nodes.length} structures, ${run.dur.toFixed(1)} s of simulated time${cut.length ? `, ${cut.length} lesioned` : ''}.</p></div>
  <div class="card"><h2>The brain</h2>
    <div class="row"><label for="da">Dopamine</label><input type="range" id="da" min="0" max="150" step="5" value="${S.dopamine * 100}"><span class="clock" id="daval">${S.dopamine.toFixed(2)}×</span></div>
    <p class="note" id="danote"></p>
    ${task.options ? task.options.map(o => `<label class="check"><input type="checkbox" data-opt="${o.id}" ${S.options[o.id] ? 'checked' : ''}>${esc(o.label)}</label>`).join('') : ''}
    ${cut.length ? `<div class="row"><button class="les" id="heal" style="min-height:38px">Undo every lesion</button></div>` : ''}</div>
  <div class="card"><h2>What each structure computes</h2>
    <ul class="structs">${task.nodes.map(k => { const n = BRAIN.nodes[k], les = S.lesions[k] || 0; return `
      <li data-cut="${les >= 0.999}"><span class="nm"><span class="bar"><i data-bar="${k}"></i></span>${esc(n.t)}</span>
        <button class="les" data-les="${k}">${les ? 'restore' : 'lesion'}</button>
        ${les > 0 ? `<label class="row" style="grid-column:1/-1; margin:2px 0 0"><span class="note" style="min-width:5.5em">${Math.round(les * 100)}% lost</span>
          <input type="range" min="5" max="100" step="5" value="${Math.round(les * 100)}" data-sev="${k}" aria-label="How much of ${esc(n.t)} is lost"></label>` : ''}
        <span class="what">${esc(c.computes[k] || '')}</span>${(task.watching || []).includes(k) ? `<span class="what"><em>This model gives it no part in the behaviour, so lesioning it dims the structure and changes nothing else.</em></span>` : ''}</li>`; }).join('')}</ul>
    <p class="note">Click a structure in the brain, or here, to lesion it, and again to restore it. The slider under a lesioned structure sets how much of it is lost.</p></div>`;
  NODE = {}; for (const k of task.nodes) NODE[k] = { bar: $('panel').querySelector(`[data-bar="${k}"]`) };
  $('da').oninput = e => { S.dopamine = +e.target.value / 100; $('daval').textContent = S.dopamine.toFixed(2) + '×'; reRun(); };
  const heal = $('heal'); if (heal) heal.onclick = () => { S.lesions = {}; reRun(true); };
  $('panel').querySelectorAll('[data-les]').forEach(b => { b.onclick = () => toggle(b.dataset.les); });
  $('panel').querySelectorAll('[data-sev]').forEach(r => { r.oninput = () => { S.lesions[r.dataset.sev] = +r.value / 100; r.closest('label').querySelector('.note').textContent = `${r.value}% lost`; reRun(); }; });
  $('panel').querySelectorAll('[data-opt]').forEach(c => { c.onchange = () => { S.options[c.dataset.opt] = c.checked; reRun(true); }; });
  const uses = usesDopamine(); $('danote').textContent = uses ? `1.00× is a healthy brain. In this task dopamine reaches ${esc(uses)}.` : 'This task has no dopamine in its equations, so this slider changes nothing in it.';
}
function usesDopamine() { const a = byId[S.task].nodes; return a.includes('snc') ? 'the striatum, from the pars compacta' : a.includes('vta') ? 'prefrontal and cingulate cortex, from the ventral tegmental area' : null; }
function toggle(k) { const now = S.lesions[k] || 0; if (now >= 0.999) delete S.lesions[k]; else S.lesions[k] = 1; reRun(true); }
// ---- the long text ----
function prose() { const c = CONTENT[S.task], task = byId[S.task];
  $('prose').innerHTML = `<div class="card"><h2>${esc(task.title)}</h2><p>${esc(c.summary).replace(/\n\s+/g, ' ')}</p>
    <details open><summary>The three questions</summary>
      <p><b>What is computed.</b> ${esc(c.levels.what)}</p><p><b>How.</b> ${esc(c.levels.how)}</p><p><b>Where.</b> ${esc(c.levels.where)}</p></details>
    <details><summary>What this model cannot do</summary><ul class="limits">${c.limits.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>
    <details><summary>Clinical claims, graded</summary><ul class="claims">${c.clinical.map(q => `<li><span class="grade" data-g="${q.grade}">${esc(q.grade)}</span>${esc(q.text)}</li>`).join('')}</ul></details>
    <details><summary>Where this comes from</summary><ul class="refs">${c.refs.map(r => `<li>${esc(r.a)} (${r.y}). ${esc(r.t)}. <i>${esc(r.j)}</i>.${r.pmid ? ` <a href="https://pubmed.ncbi.nlm.nih.gov/${r.pmid}/" target="_blank" rel="noopener">PubMed ${r.pmid}</a>` : ' <span class="note">not indexed in PubMed</span>'}</li>`).join('')}</ul>
      <p class="note">An R Markdown companion, <code>companions/${S.task}.Rmd</code> in the repository, works the same model through in R; <code>test/crosscheck.mjs</code> checks the two against each other.</p>
      <p class="note">Every reference was looked up in PubMed; the link goes to the record found there. Three are older work PubMed does not index.</p></details></div>`;
}
// ---- running and redrawing ----
function legend() { const task = byId[S.task], real = task.links.filter(l => TRACTS[`${l.from}>${l.to}`]).length;
  $('legend').innerHTML = `<li><i style="background:#ff7dab"></i>excitatory</li><li><i style="background:#5cdbf0"></i>inhibitory</li>
    <li><i style="background:#6f6480"></i>no part in this task</li>
    <li>${real} of ${task.links.length} links follow a real tract; the rest are drawn as arcs</li>`; }
function reRun(full) { const was = S.t; run = compute(); S.t = Math.min(was, run.dur); brain3d.setLinks(byId[S.task].links); brain3d.setHalos(byId[S.task].nodes);
  if (full) panel(); drawOutcome(); drawChart(true); drawCaption(); drawBars(); paint(); need(); }
function selectTask(id, keep) { S.task = id; S.t = 0; chartAt = -1;
  document.querySelectorAll('#tasks button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
  run = compute(); brain3d.setLinks(byId[id].links); brain3d.setHalos(byId[id].nodes); brain3d.focus(byId[id].nodes); brain3d.lookAt(byId[id].view, !keep);
  panel(); prose(); legend(); drawOutcome(); drawChart(true); drawCaption(); drawBars(); paint(); need();
  if (location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id); }
// The handle a camera uses. Everything a film needs is already here: a run is a pure function of the task and the
// brain, and seek draws one exact moment, so a frame can be asked for and waited on instead of being caught as it goes by.
self.__film = {
  task: (id) => { selectTask(id, false); brain3d.lookAt(byId[id].view, true); },
  dur: () => run.dur, speed: () => run.speed ?? 1, phases: () => run.phases, outcome: () => run.outcome,
  seek: (t) => { setPlaying(false); seek(Math.max(0, Math.min(run.dur, t))); brain3d.render(); },
  lesion: (k, v) => { if (v > 0) S.lesions[k] = v; else delete S.lesions[k]; reRun(true); brain3d.render(); },
  dopamine: (v) => { S.dopamine = v; reRun(true); brain3d.render(); },
  spin: (deg) => { brain3d.spin(deg); brain3d.render(); },
  zoom: (k) => { brain3d.zoom(k); brain3d.lookAt(S.view, true); brain3d.render(); },
  wide: (k, dz) => { brain3d.wide(dz); brain3d.zoom(k); brain3d.lookAt(S.view, true); brain3d.render(); },
  look: (v) => { S.view = v; brain3d.lookAt(v, true); brain3d.render(); },
  phase: () => phaseNow(),
  bars: () => byId[S.task].nodes.map(k => ({ name: BRAIN.nodes[k].t, a: Math.max(0, Math.min(1, at(k, S.t))), cut: S.lesions[k] || 0 })),
  title: () => byId[S.task].title,
  ready: () => !!run };
let dirty = true; const need = () => { dirty = true; };
let last = performance.now();
function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (S.playing && run) { S.t += dt * S.speed * (run.speed ?? 1); if (S.t >= run.dur) { S.t = run.dur; setPlaying(false); }
    $('scrub').value = Math.round(S.t / run.dur * 1000); $('clock').textContent = `${S.t.toFixed(2)} s`; drawCaption(); drawBars(); drawChart(); paint(); need(); }
  if (dirty || S.playing) { dirty = false; brain3d.render(); }
  requestAnimationFrame(frame); }
function setPlaying(p) { S.playing = p; $('play').innerHTML = p ? '&#10074;&#10074;' : '&#9654;'; $('play').setAttribute('aria-label', p ? 'Pause' : 'Play');
  if (p && S.t >= run.dur - 1e-3) S.t = 0; last = performance.now(); }
function seek(v) { S.t = v; $('clock').textContent = `${S.t.toFixed(2)} s`; drawCaption(); drawBars(); drawChart(); paint(); need(); }
// ---- loading ----
async function load() { const bar = $('loadbar'), txt = $('loadtext');
  const res = await fetch('data/brain.json'); if (!res.ok) throw new Error('Could not load the atlas');
  const total = +res.headers.get('content-length') || 4500000, reader = res.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length;
    bar.value = Math.min(99, got / total * 92); txt.textContent = `Loading the atlas: ${(got / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB`; }
  const blob = new Blob(parts); txt.textContent = 'Reading the atlas'; bar.value = 94;
  BRAIN = JSON.parse(await blob.text()); txt.textContent = 'Building the brain'; bar.value = 97;
  await new Promise(r => setTimeout(r, 0));
  try { brain3d = await createBrain($('gl'), BRAIN, { onPick: k => { if (k && byId[S.task].nodes.includes(k)) toggle(k); },
    onHover: k => { const h = $('hover'); const name = k && BRAIN.nodes[k] ? BRAIN.nodes[k].n : null;
      h.hidden = !name; if (name) h.textContent = byId[S.task].nodes.includes(k) ? name : `${name} — no part in this task`; } }); }
  catch (e) { brain3d = flat(); $('gl').replaceWith(Object.assign(document.createElement('p'), { className: 'note', style: 'padding:26px 16px;margin:0',
    textContent: 'This browser cannot draw the three-dimensional brain, so it is left out. Everything else on the page works: the tasks run, the structures can be lesioned, and the figures are drawn.' })); }
  $('tasks').innerHTML = TASKS.map(t => `<button data-id="${t.id}" aria-pressed="false">${esc(t.title)}</button>`).join('');
  $('tasks').querySelectorAll('button').forEach(b => b.onclick = () => selectTask(b.dataset.id));
  $('views').innerHTML = Object.keys(VIEWS).map(v => `<button data-view="${v}">${esc(v)}</button>`).join('');
  $('views').querySelectorAll('button').forEach(b => b.onclick = () => { S.view = b.dataset.view; brain3d.lookAt(S.view); need(); });
  $('play').onclick = () => setPlaying(!S.playing);
  $('scrub').oninput = e => { setPlaying(false); seek(+e.target.value / 1000 * run.dur); };
  $('speed').onchange = e => { S.speed = +e.target.value; };
  $('chartbox').addEventListener('pointermove', e => { const box = $('chartbox').querySelector('svg'), tip = $('tip'); if (!box || !lastChart || !tip) return;
    const r = box.getBoundingClientRect(), hit = lastChart.hit((e.clientX - r.left) / r.width); if (!hit) { tip.hidden = true; return; }
    tip.hidden = false; tip.innerHTML = `<b>${esc(hit.head)}</b>${hit.rows.map(([n, v, c]) => `<div><span>${c ? `<i style="background:${c}"></i>` : ''}${esc(n)}</span><span>${esc(v)}</span></div>`).join('')}`;
    const w = tip.offsetWidth || 150; tip.style.left = `${Math.max(0, Math.min(r.width - w, hit.at * r.width - w / 2))}px`; tip.style.top = `${8}px`; });
  $('chartbox').addEventListener('pointerleave', () => { const t = $('tip'); if (t) t.hidden = true; });
  addEventListener('resize', () => { brain3d.resize(); need(); });
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea')) return;
    if (e.key === ' ') { e.preventDefault(); setPlaying(!S.playing); }
    if (e.key === 'ArrowRight') { setPlaying(false); seek(Math.min(run.dur, S.t + 0.1)); }
    if (e.key === 'ArrowLeft') { setPlaying(false); seek(Math.max(0, S.t - 0.1)); } });
  $('credits').innerHTML = `Shapes and tracts come from the <a href="https://julich-brain-atlas.de/" target="_blank" rel="noopener">Jülich-Brain</a> cytoarchitectonic maps (v3.1, CC BY-NC-SA 4.0, non-commercial use only),
    with gaps filled from the Harvard–Oxford, AAL3, Brainnetome, CIT168 and FreeSurfer brainstem atlases, and streamlines from the HCP-1065 tract atlas. The geometry is real; the activity on it is simulated by the models on this page and has not been measured in anyone.`;
  self.__brain = brain3d; // handy from the console, and used by the browser checks
  const want = location.hash.slice(1); selectTask(byId[want] ? want : 'sequence');
  $('load').remove(); requestAnimationFrame(frame); if (!QUIET) setPlaying(true);
}
load().catch(e => { $('loadtext').textContent = e.message || String(e); $('loadbar').hidden = true; });
