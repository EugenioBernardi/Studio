/* Rendering and interaction only. All numbers come from LanguageModel (model.js),
 * outlines from ANATOMY (anatomy.json) and claims from REFS (refs.json). */
(() => {
  'use strict';
  const M = LanguageModel, PARTS = { ...M.NODES, ...M.TRACTS };
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const STREAM = { dorsal: 'Dorsal stream', ventral: 'Ventral stream', loop: 'Subcortical loops', input: 'Sensory input' };
  const DEPTH = { 'full text': 'full text', abstract: 'abstract only', 'not read': 'framework, not read' };
  const refName = k => `${REFS[k].first} ${REFS[k].year}`;
  const cite = c => { const k = c.split('.')[0]; return `<a class="cite" href="#ref-${k}">${esc(refName(k))}</a>`; };
  const claim = c => { const [k, i] = c.split('.'); return `${esc(REFS[k].claims[i])} ${cite(c)} <span class="depth">${DEPTH[REFS[k].depth]}</span>`; };
  const evidence = list => `<ul class="ev">${list.map(c => `<li>${claim(c)}</li>`).join('')}</ul>`;

  const state = { task: 'naming', stim: 'short', t: 0, playing: false, slow: 5, mode: 'read', lesion: {}, sel: 'ifgop', preset: '' };
  let tl, gain;

  // ------------------------------------------------------------ plate
  const VIEWS = { latL: { x: 6, y: 52, k: 4.25 }, medL: { x: 812, y: 34, k: 2.3 }, latR: { x: 812, y: 392, k: 2.3 } };
  const px = (view, [y, z]) => {
    const v = ANATOMY.views[view], p = VIEWS[view];
    return [p.x + (v.horiz * y - v.x0) * p.k, p.y + (-z - v.y0) * p.k];
  };
  // Label side: [dx, dy, anchor]; checked for collisions by scripts/shot.mjs.
  const LABEL = {
    hg: [0, -17, 'middle'], stg: [16, 5, 'start'], spt: [17, 5, 'start'], smg: [16, -8, 'start'], ag: [17, 5, 'start'],
    mtg: [0, 29, 'middle'], atl: [0, 28, 'middle'], ifgop: [-17, 5, 'end'], ifgtri: [0, 28, 'middle'], prcg: [-17, 5, 'end'],
    vsmc: [-17, 5, 'end'], ains: [16, 5, 'start'], occ: [0, 29, 'middle'], vot: [0, 29, 'middle'], ips: [0, -18, 'middle'],
    sma: [17, 5, 'start'], bg: [17, 5, 'start'], thal: [-17, 5, 'end'], cb: [0, 26, 'middle'], rstg: [16, 5, 'start'], rocc: [0, 28, 'middle'],
  };
  const smooth = p => { // Catmull-Rom through the control points
    let d = `M${p[0].map(n => n.toFixed(1))}`;
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(n => n.toFixed(1))}`;
    }
    return d;
  };
  const tractPath = id => {
    const t = M.TRACTS[id];
    if (id !== 'spl') return smooth(t.pts.map(p => px(t.view, p)));
    const a = px('latR', M.NODES.rocc.pos), b = px('latL', M.NODES.vot.pos);
    return `M${a}C${a[0] - 90},${a[1] + 30} ${b[0] + 150},${b[1] + 70} ${b}`;
  };

  function drawPlate() {
    const A = ANATOMY.views, view = (id, title, left, right) => {
      const p = VIEWS[id], v = A[id], w = v.w * p.k;
      return `<text class="vtitle" x="${p.x + 4}" y="${p.y - 14}">${title}</text>
        <text class="orient" x="${p.x + 4}" y="${p.y + v.h * p.k * (id === 'latL' ? .12 : .1)}">${left}</text>
        <text class="orient" x="${p.x + w - 4}" y="${p.y + v.h * p.k * (id === 'latL' ? .12 : .1)}" text-anchor="end">${right}</text>
        <g transform="translate(${p.x} ${p.y}) scale(${p.k})"><path class="outline" d="${v.outline}"/>${v.wall ? `<path class="wall" d="${v.wall}"/>` : ''}<path class="sulci" d="${v.sulci}"/><path class="deep" d="${v.deep}"/></g>`;
    };
    const cb = px('medL', [-61, -39]);
    const tracts = Object.entries(M.TRACTS).map(([id, t]) => {
      const d = tractPath(id);
      return `<g class="tract s-${t.stream}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(t.name)}"><title>${esc(t.name)}</title>
        <path class="hit" d="${d}"/><path class="base" d="${d}"/><path class="flow" d="${d}"/></g>`;
    }).join('');
    const nodes = Object.entries(M.NODES).map(([id, n]) => {
      const [x, y] = px(n.view, n.pos), [dx, dy, an] = LABEL[id], lines = id === 'ifgtri' ? ['Pars triangularis', '/ orbitalis'] : [n.short];
      return `<g class="node s-${n.stream}${n.buried ? ' buried' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${esc(n.name)}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><title>${esc(n.name)}</title>
        <circle class="halo" r="24" fill="url(#h-${n.stream})"/><circle class="hit" r="15"/><circle class="disc" r="10"/><circle class="core" r="10"/>
        <path class="cross" d="M-7-7 7 7M7-7-7 7"/><path class="half" d="M-7 7 7-7"/>
        <text class="label" x="${dx}" y="${dy}" text-anchor="${an}">${lines.map((l, i) => `<tspan x="${dx}" dy="${i ? 17 : 0}">${esc(l)}</tspan>`).join('')}</text></g>`;
    }).join('');
    const fat = px('latL', [10, 71]);
    $('plate').innerHTML = `<defs>${Object.keys(STREAM).map(s => `<radialGradient id="h-${s}" class="s-${s}"><stop offset="0" stop-color="var(--c)" stop-opacity=".75"/><stop offset="1" stop-color="var(--c)" stop-opacity="0"/></radialGradient>`).join('')}</defs>
      ${view('latL', 'Left hemisphere, lateral', 'anterior', 'posterior')}${view('medL', 'Left hemisphere, medial', 'posterior', 'anterior')}${view('latR', 'Right hemisphere, lateral', 'posterior', 'anterior')}
      <ellipse class="outline" cx="${cb[0]}" cy="${cb[1]}" rx="${26 * 2.3}" ry="${17 * 2.3}"/>
      ${tracts}<text class="orient" x="${fat[0] - 8}" y="${fat[1] - 6}" text-anchor="end">to SMA</text>${nodes}`;
    $('plate').querySelectorAll('.node,.tract').forEach(el => {
      const act = () => pick(el.dataset.id, state.mode === 'lesion');
      el.addEventListener('click', act);
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
    $('tractList').innerHTML = Object.entries(M.TRACTS).map(([id, t]) => `<button type="button" class="chip s-${t.stream}" data-id="${id}"><i></i>${esc(t.short)}</button>`).join('');
    $('tractList').querySelectorAll('button').forEach(b => b.addEventListener('click', () => pick(b.dataset.id, state.mode === 'lesion')));
  }

  /** Cycle a lesion: none -> full -> half -> none. */
  function pick(id, lesion) {
    state.sel = id;
    if (lesion) { const v = state.lesion[id] || 0; setLesion(id, v === 0 ? 1 : v === 1 ? .5 : 0); }
    drawCard(); markSelection();
  }
  function setLesion(id, v) {
    if (v) state.lesion[id] = v; else delete state.lesion[id];
    state.preset = ''; refreshLesion();
  }
  function markSelection() {
    document.querySelectorAll('[data-id]').forEach(el => {
      const l = state.lesion[el.dataset.id] || 0;
      el.classList.toggle('sel', el.dataset.id === state.sel);
      el.classList.toggle('full', l === 1); el.classList.toggle('part', l > 0 && l < 1);
    });
  }

  function paint() { // everything that depends on the time cursor
    const flows = M.flows(tl, gain, state.lesion, state.t);
    $('plate').querySelectorAll('.node').forEach(el => {
      const a = M.activity(tl, gain, el.dataset.id, state.t);
      el.querySelector('.halo').style.opacity = a.toFixed(3);
      el.querySelector('.halo').setAttribute('r', (13 + 17 * a).toFixed(1));
      el.querySelector('.core').style.opacity = a.toFixed(3);
    });
    $('plate').querySelectorAll('.tract').forEach(el => {
      const f = flows[el.dataset.id], p = el.querySelector('.flow');
      p.style.opacity = f ? f.level.toFixed(3) : 0;
      if (f) p.style.strokeDashoffset = (-f.dir * state.t * .28).toFixed(1);
    });
    const s = M.stageAt(tl, state.t);
    $('stage').innerHTML = s ? `<b>${esc(s.name)}</b> ${s.t0}–${s.t1} ms ${cite(s.src)}` : `<b>Before the first stage</b>`;
    $('clock').textContent = `${Math.round(state.t)} ms`;
    $('scrub').value = state.t;
    const c = $('cursor'); if (c && lanes) { const x = lanes.x(state.t); c.setAttribute('x1', x); c.setAttribute('x2', x); }
  }

  // ------------------------------------------------------------ player
  let last = 0;
  function tick(now) {
    if (!state.playing) return;
    state.t = Math.min(tl.T, state.t + (now - last) / state.slow); last = now;
    paint();
    if (state.t >= tl.T) play(false); else requestAnimationFrame(tick);
  }
  function play(on) {
    state.playing = on; $('play').textContent = on ? 'Pause' : 'Play';
    if (on) { if (state.t >= tl.T) state.t = 0; last = performance.now(); requestAnimationFrame(tick); }
  }
  function setTask() {
    const T = M.TASKS[state.task];
    if (!(state.stim in T.stimuli)) state.stim = Object.keys(T.stimuli)[0];
    $('stim').innerHTML = Object.entries(T.stimuli).map(([k, n]) => `<option value="${k}"${k === state.stim ? ' selected' : ''}>${esc(n)}</option>`).join('');
    tl = M.timeline(state.task, state.stim);
    gain = M.relativeGains(tl, state.lesion);
    state.t = Math.min(state.t, tl.T); $('scrub').max = tl.T;
    $('prompt').textContent = `${T.prompt} Time 0: ${tl.zero}.`;
    $('taskNote').innerHTML = `<p>${esc(tl.note)}</p>${evidence(M.EXTRA_EV[state.task])}`;
    drawLanes(); drawEventTable(); paint();
  }

  // ------------------------------------------------------------ charts
  const line = (pts, x, y) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${y(p[1]).toFixed(1)}`).join('');
  const ticks = (lo, hi, n) => { const raw = (hi - lo) / n, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].map(k => k * m).find(k => k >= raw), o = []; for (let v = Math.ceil(lo / s) * s; v <= hi + 1e-9; v += s) o.push(Math.round(v * 1e6) / 1e6); return o; };
  const tip = $('tip');
  function showTip(e, html) {
    tip.innerHTML = html; tip.hidden = false;
    const w = tip.offsetWidth, W = document.documentElement.clientWidth;
    tip.style.left = `${Math.max(6, Math.min(W - w - 6, e.clientX + 14))}px`; tip.style.top = `${e.clientY + 16}px`;
  }
  const hideTip = () => { tip.hidden = true; };

  let lanes = null;
  function drawLanes() {
    const W = $('lanes').clientWidth, narrow = W < 560, left = narrow ? 118 : 200, rowH = 27, top = 30;
    const first = {}; for (const e of tl.events) first[e.node] = Math.min(first[e.node] ?? 1e9, e.on);
    const order = Object.keys(first).sort((a, b) => first[a] - first[b]), H = top + order.length * rowH, full = H + 46;
    const x = t => left + (W - left - 14) * t / tl.T, base = i => top + (i + 1) * rowH - 4, h = rowH - 7;
    const damaged = Object.keys(state.lesion).length > 0, g0 = M.relativeGains(tl), step = tl.T / 220;
    const curve = (g, n, i) => { const p = []; for (let t = 0; t <= tl.T + 1e-6; t += step) p.push([t, M.activity(tl, g, n, t)]); return line(p, x, v => base(i) - v * h); };
    const short = n => narrow ? ({ ifgtri: 'P. triang./orb.', ifgop: 'P. opercularis', vsmc: 'Face SM', atl: 'Ant. temporal', mtg: 'Mid. temporal', vot: 'Word form', smg: 'Supramarg.', bg: 'Basal ganglia' }[n] || M.NODES[n].short) : n === 'ifgtri' ? 'Pars triang. / orbitalis' : M.NODES[n].short;
    let s = tl.stages.map((b, i) => `<rect class="band${i % 2 ? ' odd' : ''}" x="${x(b.t0)}" y="${top - 6}" width="${x(b.t1) - x(b.t0)}" height="${H - top + 6}"/><text class="tick" x="${(x(b.t0) + x(b.t1)) / 2}" y="${top - 12}" text-anchor="middle">${i + 1}</text>`).join('');
    order.forEach((n, i) => {
      const cls = `s-${M.NODES[n].stream}`;
      s += `<line class="grid" x1="${left}" x2="${W - 14}" y1="${base(i)}" y2="${base(i)}"/><text class="lane" x="${left - 10}" y="${base(i) - 3}" text-anchor="end">${esc(short(n))}</text>`;
      if (damaged) s += `<path class="ghost" d="${curve(g0, n, i)}"/>`;
      const d = curve(gain, n, i);
      s += `<g class="${cls}"><path class="fillarea" d="${d}L${x(tl.T)},${base(i)}L${x(0)},${base(i)}Z"/><path class="trace" d="${d}"/>${tl.events.filter(e => e.node === n && gain[e.id] > .05).map(e => {
        const cy = base(i) - M.activity(tl, gain, n, e.pk) * h; return `<circle class="pk ${e.basis}" cx="${x(e.pk)}" cy="${cy.toFixed(1)}" r="4"/>`; }).join('')}</g>`;
    });
    tl.marks.forEach((m, i) => { s += `<line class="mark" x1="${x(m.t)}" x2="${x(m.t)}" y1="${top - 6}" y2="${H + 4}"/>`; if (!narrow || i === tl.marks.length - 1) s += `<text class="tick" x="${x(m.t)}" y="${H + 38}" text-anchor="${m.t / tl.T > .85 ? 'end' : 'middle'}">${esc(m.name)}</text>`; });
    ticks(0, tl.T, narrow ? 4 : 7).forEach(v => { s += `<text class="tick" x="${x(v)}" y="${H + 18}" text-anchor="${v === tl.T ? 'end' : 'middle'}">${v}${v === 0 ? ' ms' : ''}</text>`; });
    s += `<line id="cursor" x1="0" x2="0" y1="${top - 6}" y2="${H + 4}"/><rect id="laneHit" x="${left}" y="0" width="${W - left - 14}" height="${full}" fill="transparent"/>`;
    $('lanes').innerHTML = `<svg width="${W}" height="${full}" role="img" aria-label="Activity over time, one lane per area">${s}</svg>`;
    lanes = { x };
    const hit = $('laneHit'), at = e => Math.max(0, Math.min(tl.T, (e.clientX - hit.getBoundingClientRect().left) / (W - left - 14) * tl.T));
    let drag = false;
    hit.addEventListener('pointerdown', e => { drag = true; play(false); state.t = at(e); paint(); });
    window.onpointerup = () => { drag = false; };
    hit.addEventListener('pointermove', e => {
      if (drag) { state.t = at(e); paint(); }
      const i = Math.floor((e.clientY - $('lanes').getBoundingClientRect().top - top) / rowH), n = order[i]; if (!n) return hideTip();
      const t = at(e), evs = tl.events.filter(v => v.node === n), v = evs.reduce((a, b) => Math.abs(b.pk - t) < Math.abs(a.pk - t) ? b : a);
      showTip(e, `<b>${esc(M.NODES[n].name)}</b><br>${Math.round(t)} ms. Nearest peak ${v.pk} ms, ${v.basis}${v.src ? `, ${esc(refName(v.src.split('.')[0]))}` : ''}.`);
    });
    hit.addEventListener('pointerleave', hideTip);
    $('stageKey').innerHTML = tl.stages.map((b, i) => `<li><span>${i + 1}</span> ${esc(b.name)}, ${b.t0}–${b.t1} ms</li>`).join('');
  }
  function drawEventTable() {
    $('events').innerHTML = `<table><thead><tr><th>Area</th><th>Onset</th><th>Peak</th><th>Timing</th><th>Source</th><th>How it was set</th></tr></thead><tbody>${tl.events.map(e =>
      `<tr><td>${esc(M.NODES[e.node].short)}</td><td class="n">${e.on}</td><td class="n">${e.pk}</td><td>${e.basis}</td><td>${e.src ? cite(e.src) : 'none'}</td><td>${esc(e.how || 'As given in the paper.')}</td></tr>`).join('')}</tbody></table>`;
  }

  // ------------------------------------------------------------ notes card
  function drawCard() {
    const id = state.sel, p = PARTS[id], node = id in M.NODES, l = state.lesion[id] || 0;
    $('card').innerHTML = `<p class="kicker s-${p.stream}"><i></i>${STREAM[p.stream]}${p.buried ? ', buried' : ''}</p><h3>${esc(p.name)}</h3>
      <dl>${node ? `<dt>Area</dt><dd>${esc(p.ba)}</dd><dt>Side</dt><dd>${esc(p.side)}</dd><dt>Where</dt><dd>${esc(p.where)}</dd><dt>Drawn at</dt><dd>${esc(p.at)}</dd>` : `<dt>Connects</dt><dd>${esc(p.links)}</dd><dt>Drawn as</dt><dd>schematic course, not a tractogram</dd>`}<dt>Role</dt><dd>${esc(p.role)}</dd></dl>
      <h4>Evidence</h4>${evidence(p.ev)}<h4>Damage</h4><p>${esc(p.damage)}</p>
      <div class="seg" role="group" aria-label="Lesion size">${[[0, 'Intact'], [.5, 'Half lesion'], [1, 'Full lesion']].map(([v, n]) => `<button type="button" data-v="${v}" aria-pressed="${l === v}">${n}</button>`).join('')}</div>`;
    $('card').querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', () => { setLesion(id, +b.dataset.v); drawCard(); }));
  }

  // ------------------------------------------------------------ lesion lab
  const word = v => v >= .95 ? 'spared' : v >= .6 ? 'mildly reduced' : v >= .25 ? 'reduced' : 'lost or nearly lost';
  function refreshLesion() {
    gain = M.relativeGains(tl, state.lesion);
    const c = M.classify(state.lesion), ids = Object.keys(state.lesion), P = M.PRESETS[state.preset];
    $('preset').value = state.preset;
    document.querySelectorAll('#presets button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === state.preset));
    $('lesionLine').innerHTML = ids.length ? `Lesion pattern: <b>${esc(c.name)}</b> <a href="#lesion">details</a>` : 'No lesion.';
    $('syndrome').textContent = c.name;
    $('why').innerHTML = !ids.length ? 'Choose a preset, or switch the plate to lesion mode and click areas and tracts.'
      : c.row ? `Fluency ${c.scores.fluency}, comprehension ${c.scores.comprehension}, repetition ${c.scores.repetition} and naming ${c.scores.naming} fall in the ${esc(c.row.name)} row of Table II in ${cite('kertesz1974.table')}.${c.aos ? ' The planning score is below 5, which this page labels apraxia of speech.' : ''}`
      : c.id === 'aos' ? 'The language scores are outside the aphasia ranges and the planning score is below 5. The cut-off of 5 is ours.'
      : c.id === 'alexia' ? 'The language scores are outside the aphasia ranges and the reading score is below 5. The cut-off of 5 is ours.'
      : c.id === 'none' ? 'All scores stay outside the aphasia ranges, and planning and reading stay at 5 or above.' : 'The scores do not fit any row of the table. Real patients are often unclassifiable too.';
    $('presetNote').innerHTML = P ? `${esc(P.note)} ${P.src.map(cite).join(', ')}` : '';
    $('lesionList').innerHTML = ids.length ? ids.map(id => `<button type="button" class="chip s-${PARTS[id].stream}" data-r="${id}" title="Remove this lesion"><i></i>${esc(PARTS[id].short)}, ${state.lesion[id] === 1 ? 'full' : 'half'} ×</button>`).join('') : '<span class="muted">none</span>';
    $('lesionList').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { setLesion(b.dataset.r, 0); drawCard(); }));
    const s = c.scores;
    $('profile').innerHTML = Object.entries(M.DOMAINS).map(([d, n]) => `<div class="bar"><span>${n}</span><div class="track"><div style="width:${s[d] * 10}%"></div></div><span class="n">${s[d]}</span></div>`).join('');
    $('outputs').innerHTML = `<table><thead><tr><th>Task</th><th>Stimulus</th><th>Output</th></tr></thead><tbody>${Object.entries(M.TASKS).flatMap(([k, T]) => Object.entries(T.stimuli).map(([q, n], i) =>
      `<tr><td>${i ? '' : esc(T.name)}</td><td>${esc(n)}</td><td>${word(M.relativeGains(M.timeline(k, q), state.lesion)[T.output])}</td></tr>`)).join('')}</tbody></table>`;
    markSelection(); drawLanes(); paint();
  }
  function setPreset(id) { state.lesion = id ? { ...M.PRESETS[id].lesion } : {}; state.preset = id; refreshLesion(); drawCard(); }

  // ------------------------------------------------------------ labs
  /** Line chart. series: [{pts, cls, name}], dots: [{x,y,name}] */
  function chart(el, { series, dots = [], bands = [], xlab, ylab, x0, x1, y0, y1, H = 270, fmt, xt = 6 }) {
    const W = el.clientWidth, L = 52, B = 44, T = 14, R = 14, x = v => L + (W - L - R) * (v - x0) / (x1 - x0), y = v => T + (H - T - B) * (1 - (v - y0) / (y1 - y0));
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(ylab)} against ${esc(xlab)}">
      ${bands.map(b => `<rect class="band odd" x="${x(b[0])}" y="${T}" width="${x(b[1]) - x(b[0])}" height="${H - T - B}"/><text class="tick" x="${x(b[0]) + 6}" y="${T + 15}">${esc(b[2])}</text>`).join('')}
      ${ticks(y0, y1, 5).map(v => `<line class="grid${v === 0 ? ' zero' : ''}" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${L - 8}" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
      ${ticks(x0, x1, W < 480 ? 4 : xt).map(v => `<text class="tick" x="${x(v)}" y="${H - B + 19}" text-anchor="middle">${v}</text>`).join('')}
      <text class="tick" x="${(L + W - R) / 2}" y="${H - 5}" text-anchor="middle">${esc(xlab)}</text>
      ${series.map(s => `<path class="series ${s.cls || ''}" d="${line(s.pts, x, y)}"/>`).join('')}
      ${dots.map(d => `<circle class="dot ${d.cls || ''}" cx="${x(d.x)}" cy="${y(d.y)}" r="5"/>`).join('')}
      <line class="cross-x" y1="${T}" y2="${H - B}" hidden/><rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
    const hit = el.querySelector('.hit'), cx = el.querySelector('.cross-x');
    hit.addEventListener('pointermove', e => {
      const v = x0 + (e.clientX - hit.getBoundingClientRect().left) / (W - L - R) * (x1 - x0);
      cx.removeAttribute('hidden'); cx.setAttribute('x1', x(v)); cx.setAttribute('x2', x(v));
      showTip(e, fmt(v, s => s.pts.reduce((a, b) => Math.abs(b[0] - v) < Math.abs(a[0] - v) ? b : a)));
    });
    hit.addEventListener('pointerleave', () => { cx.setAttribute('hidden', ''); hideTip(); });
  }
  const slider = (id, label, min, max, step, value, unit = '') => `<label class="slider" for="${id}"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${value}"><output id="${id}-o">${value}${unit}</output></label>`;

  const diva = { ...M.DIVA_PRESETS.control, size: -150, plan: 'abrupt', preset: 'control' };
  const PLANS = { abrupt: M.PARRELL_PHASES, gradual: [30, 30, 60, 50] };
  function drawDiva() {
    const phases = PLANS[diva.plan], pert = M.schedule(phases, diva.size), run = M.simpleDiva({ ...diva, pert }), sgn = diva.size > 0 ? -1 : 1;
    const pr = M.adaptationProbes(diva, phases, diva.size), end = phases[0] + phases[1] + phases[2], pts = run.produced.map((v, i) => [i + 1, sgn * v]);
    const standard = diva.plan === 'abrupt' && Math.abs(diva.size) === 150 && diva.size < 0, hi = Math.max(50, ...pts.map(p => p[1])) * 1.1;
    const dots = standard ? [{ x: end - 4.5, y: 34.7 }, { x: end + 5.5, y: 22.9 }, { x: end - 4.5, y: 13.9, cls: 'open' }, { x: end + 5.5, y: 2.8, cls: 'open' }] : [];
    chart($('divaChart'), { series: [{ pts }], dots, bands: [[phases[0], end, W => W, 0]].map(b => [b[0], b[1], `feedback shifted by ${String(diva.size).replace('-', '−')} Hz`]), x0: 0, x1: pert.length, y0: Math.min(0, ...pts.map(p => p[1])), y1: hi, xlab: 'trial', ylab: 'Change in produced first formant (Hz)', H: 300,
      fmt: (v, near) => { const p = near({ pts }); return `Trial ${p[0]}: ${p[1].toFixed(1)} Hz against the shift`; } });
    $('divaKey').hidden = !standard;
    $('divaOut').innerHTML = `<table><thead><tr><th>Measure (Hz)</th><th>Model</th><th>Controls</th><th>Cerebellar</th></tr></thead><tbody>
      <tr><td>Last 10 shifted trials</td><td class="n">${(sgn * pr.late).toFixed(1)}</td><td class="n">34.7</td><td class="n">13.9</td></tr>
      <tr><td>First 10 trials afterwards</td><td class="n">${(sgn * pr.washout).toFixed(1)}</td><td class="n">22.9</td><td class="n">2.8</td></tr>
      <tr><td>Within one trial</td><td class="n">${Math.abs(pr.single).toFixed(1)}</td><td class="n">about 4</td><td class="n">about 12</td></tr></tbody></table>
      <p class="small">Published values: ${cite('parrell2017.adapt')}, abrupt shift of −150 Hz. Within-trial values were read from a figure. Ceiling on compensation, α<sub>A</sub> / (α<sub>A</sub> + α<sub>S</sub>): ${Math.round(100 * M.maxCompensation(diva))}% of the shift.</p>`;
    for (const k of ['aA', 'aS', 'lambda', 'size']) { $(`d-${k}`).value = diva[k]; $(`d-${k}-o`).textContent = k === 'size' ? `${diva[k]} Hz` : diva[k].toFixed(3); }
    document.querySelectorAll('#divaPresets button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === diva.preset));
  }

  const osc = { rate: 4.5, tau: M.WC.tau, k: M.WC.k };
  let curveKey = '', curve = [];
  function drawOsc() {
    const par = { tau: osc.tau, k: osc.k }, key = JSON.stringify(par);
    if (key !== curveKey) { curve = M.resonance(par, 1, 9, .25); curveKey = key; }
    const run = M.oscillator(osc.rate, par, 3.5, .004), keep = run.t.map((t, i) => [t, i]).filter(([t]) => t >= .5);
    const motor = keep.map(([t, i]) => [t, run.motor[i]]), audio = keep.map(([t, i]) => [t, run.audio[i]]);
    const m = motor.map(p => p[1]), pad = .02;
    chart($('oscAudio'), { series: [{ pts: audio, cls: 'quiet' }], x0: .5, x1: 3.5, y0: -.6, y1: .6, H: 130, xlab: 'time (s)', ylab: 'Auditory input', fmt: (v, near) => `Input ${near({ pts: audio })[1].toFixed(2)} at ${v.toFixed(2)} s` });
    chart($('oscMotor'), { series: [{ pts: motor }], x0: .5, x1: 3.5, y0: Math.min(-.1, Math.min(...m) - pad), y1: Math.max(.1, Math.max(...m) + pad), H: 200, xlab: 'time (s)', ylab: 'Motor signal', fmt: (v, near) => `Motor signal ${near({ pts: motor })[1].toFixed(3)} at ${v.toFixed(2)} s` });
    const top = curve.reduce((a, b) => b[1] > a[1] ? b : a), here = M.responseAmplitude(osc.rate, par);
    chart($('oscCurve'), { series: [{ pts: curve }], dots: [{ x: osc.rate, y: here }], x0: 1, x1: 9, y0: 0, y1: Math.max(.08, top[1] * 1.15), H: 230, xlab: 'syllables per second', ylab: 'Motor response amplitude', xt: 8, fmt: (v, near) => { const p = near({ pts: curve }); return `${p[0]} per s: amplitude ${p[1].toFixed(3)}`; } });
    $('oscOut').innerHTML = `<p>Strongest response near <b>${top[0].toFixed(1)} per second</b>. Published: about 4.5 ${cite('assaneo2018.model')}.</p>`;
    $('oscMeg').innerHTML = `<table><thead><tr><th>Syllables per second</th>${M.RATES.map(f => `<th class="n">${f}</th>`).join('')}</tr></thead><tbody>
      <tr><td>Model amplitude</td>${M.RATES.map(f => `<td class="n">${M.responseAmplitude(f, par).toFixed(3)}</td>`).join('')}</tr>
      <tr><td>Measured rise in synchrony, %</td>${M.MEG_PLV.map(v => `<td class="n">≈${v}</td>`).join('')}</tr></tbody></table>`;
    $('o-rate-o').textContent = `${osc.rate.toFixed(1)} /s`; $('o-tau-o').textContent = `${osc.tau} ms`; $('o-k-o').textContent = osc.k.toFixed(2);
    for (const k in osc) $(`o-${k}`).value = osc[k];
    document.querySelectorAll('#oscPresets button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tau === osc.tau));
  }

  function initLabs() {
    $('divaSliders').innerHTML = slider('d-aA', 'Auditory feedback gain, α<sub>A</sub>', 0, 1, .001, diva.aA) + slider('d-aS', 'Somatosensory feedback gain, α<sub>S</sub>', 0, 1, .001, diva.aS) + slider('d-lambda', 'Learning rate, λ', 0, 1, .001, diva.lambda) + slider('d-size', 'Size of the shift', -300, 300, 10, diva.size, ' Hz');
    for (const k of ['aA', 'aS', 'lambda', 'size']) $(`d-${k}`).addEventListener('input', e => { diva[k] = +e.target.value; if (k !== 'size') diva.preset = ''; drawDiva(); });
    $('divaPresets').innerHTML = Object.entries(M.DIVA_PRESETS).map(([k, p]) => `<button type="button" data-p="${k}">${esc(p.name)}</button>`).join('');
    $('divaPresets').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { const { aA, aS, lambda } = M.DIVA_PRESETS[b.dataset.p]; Object.assign(diva, { aA, aS, lambda, preset: b.dataset.p }); drawDiva(); }));
    $('divaPlan').addEventListener('change', e => { diva.plan = e.target.value; drawDiva(); });
    $('divaEv').innerHTML = evidence(M.EXTRA_EV.diva);
    $('oscSliders').innerHTML = slider('o-rate', 'Syllable rate', 1, 9, .1, osc.rate) + slider('o-tau', 'Time constant, τ', 30, 90, 1, osc.tau) + slider('o-k', 'Auditory-motor coupling, k', 0, 1.5, .05, osc.k);
    for (const k in osc) $(`o-${k}`).addEventListener('input', e => { osc[k] = +e.target.value; drawOsc(); });
    $('oscPresets').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { osc.tau = +b.dataset.tau; osc.k = M.WC.k; drawOsc(); }));
    $('oscEv').innerHTML = evidence(M.EXTRA_EV.oscillator);
    drawDiva(); drawOsc();
  }

  // ------------------------------------------------------------ sources
  function drawSources() {
    const keys = Object.keys(REFS).sort((a, b) => REFS[a].first.localeCompare(REFS[b].first) || REFS[a].year - REFS[b].year), n = d => keys.filter(k => REFS[k].depth === d).length;
    $('refCount').textContent = `${keys.length} references: ${n('full text')} checked against passages of the full text, ${n('abstract')} against the abstract only${n('not read') ? `, ${n('not read')} not read` : ''}.`;
    $('refs').innerHTML = keys.map(k => { const x = REFS[k]; return `<li id="ref-${k}"><p>${esc(x.authors)} (${x.year}). ${esc(x.title)}. <i>${esc(x.journal)}</i>${x.volume ? ` ${esc(x.volume)}` : ''}${x.pages ? `:${esc(x.pages)}` : ''}. <a href="https://doi.org/${encodeURI(x.doi)}" rel="noopener">doi:${esc(x.doi)}</a> <span class="depth">${DEPTH[x.depth]}</span>${x.notice ? ` <span class="small">(${esc(x.notice)})</span>` : ''}</p>
      <details><summary>What this page takes from it</summary><ul>${Object.values(x.claims).map(c => `<li>${esc(c)}</li>`).join('')}</ul>${x.depthNote ? `<p class="small">${esc(x.depthNote)}</p>` : ''}</details></li>`; }).join('');
  }
  function drawTables() {
    const D = Object.keys(M.DOMAINS), f = v => v[0] === 0 && v[1] === 10 ? 'any' : `${v[0]}–${v[1]}`;
    $('weights').innerHTML = `<table><thead><tr><th>Part</th>${D.map(d => `<th>${M.DOMAINS[d]}</th>`).join('')}</tr></thead><tbody>${Object.entries(M.WEIGHTS).map(([k, w]) => `<tr><td>${esc(PARTS[k].short)}</td>${D.map(d => `<td class="n">${w[d] ?? ''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('kp').innerHTML = `<table><thead><tr><th>Type</th><th>Fluency</th><th>Comprehension</th><th>Repetition</th><th>Naming</th></tr></thead><tbody>${M.KP1974.map(k => `<tr><td>${esc(k.name)}</td>${['fluency', 'comprehension', 'repetition', 'naming'].map(d => `<td class="n">${f(k[d])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    $('classEv').innerHTML = evidence(M.EXTRA_EV.classifier);
  }

  // ------------------------------------------------------------ start
  $('task').innerHTML = Object.entries(M.TASKS).map(([k, t]) => `<option value="${k}">${esc(t.name)}</option>`).join('');
  $('preset').innerHTML = `<option value="">none or custom</option>${Object.entries(M.PRESETS).map(([k, p]) => `<option value="${k}">${esc(p.name)}</option>`).join('')}`;
  $('presets').innerHTML = Object.entries(M.PRESETS).map(([k, p]) => `<button type="button" data-p="${k}">${esc(p.name)}</button>`).join('');
  $('presets').querySelectorAll('button').forEach(b => b.addEventListener('click', () => setPreset(b.dataset.p)));
  $('task').addEventListener('change', e => { play(false); state.task = e.target.value; state.t = 0; setTask(); });
  $('stim').addEventListener('change', e => { state.stim = e.target.value; setTask(); });
  $('preset').addEventListener('change', e => setPreset(e.target.value));
  document.querySelectorAll('.clear').forEach(b => b.addEventListener('click', () => setPreset('')));
  $('play').addEventListener('click', () => play(!state.playing));
  $('scrub').addEventListener('input', e => { play(false); state.t = +e.target.value; paint(); });
  $('speed').addEventListener('change', e => { state.slow = +e.target.value; });
  document.querySelectorAll('#mode button').forEach(b => b.addEventListener('click', () => {
    state.mode = b.dataset.m; document.querySelectorAll('#mode button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('plate').classList.toggle('lesioning', state.mode === 'lesion');
  }));
  $('theme').addEventListener('click', () => {
    const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark') && !getComputedStyle(document.documentElement).colorScheme.includes('light');
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  });
  // A citation link opens the reference's claims.
  window.addEventListener('hashchange', () => { const el = document.querySelector(location.hash.startsWith('#ref-') ? location.hash : null || '#none'); if (el) el.querySelector('details').open = true; });
  drawPlate(); drawSources(); drawTables(); setTask(); state.t = 340; drawCard(); refreshLesion(); initLabs();
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { drawLanes(); paint(); drawDiva(); drawOsc(); }, 120); });
})();
