const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const main = $('main'); let params = {}, live = null;
const defaults = id => Object.fromEntries(MODELS[id].sliders.map(s => [s.id, s.value]));
const cite = k => { const [a, y] = REFS[k]; return `<a href="#ref-${k}" class="cite" data-ref="${k}">${esc(a.split(' ')[0].replace(',', ''))} ${y}</a>`; };
const SITE = 'Atlas of computational neuroscience';

function home() {
  document.title = SITE; live = null;
  const tile = (cell, i) => typeof cell === 'string'
    ? `<a class="tile" href="#${cell}"><small>${COLS[i]}</small><canvas data-thumb="${cell}" aria-hidden="true"></canvas><b>${MODELS[cell].title}</b><span>${MODELS[cell].tag}</span></a>`
    : `<div class="tile plan"><small>${COLS[i]}</small><b>${cell[0]}</b><span>${cell[1]}</span><i>Planned</i></div>`;
  main.innerHTML = `<section class="band field"><div class="in"><h1>${SITE}</h1><p class="lead">${Object.keys(MODELS).length} models you can run, from a single synapse to a seizing brain region. Each one ends at the clinic, with the strength of the evidence marked.</p>
    <div class="map"><div class="cols" aria-hidden="true">${COLS.map(c => `<span>${c}</span>`).join('')}</div>${ROWS.map(([name, ...cells]) => `<section><h2>${name}</h2><div class="row">${cells.map(tile).join('')}</div></section>`).join('')}</div></div></section>
    <section class="band"><div class="in"><h2>Ways through</h2><div class="routes">${ROUTES.map(([t, d, ids]) => `<div><h3>${t}</h3><p>${d}</p><ol>${ids.map(id => `<li><a href="#${id}">${MODELS[id].title}</a></li>`).join('')}</ol></div>`).join('')}</div></div></section>
    <section class="band tint"><div class="in"><h2>How far to trust each part</h2><div class="routes pair">
      <div><h3>The models</h3><p>Each one is written twice, for this page and in R, and the two are checked against each other. Several are scaled down to run in a browser, and their pages say so.</p></div>
      <div><h3>Marr\u2019s three levels</h3><p>David Marr asked three questions of any theory of the brain: what problem is solved, by what procedure, and in what tissue. Every page answers all three. Some answers are \u201cnone claimed\u201d.</p></div>
      <div><h3>The clinical links</h3><p><b>Established</b> is widely accepted. <b>Plausible</b> has direct data behind it, but the interpretation is open. <b>Speculative</b> is a hypothesis or a model result. The labels are the atlas\u2019s own judgement, so check them against yours.</p></div>
      <div><h3>The references</h3><p>All ${Object.keys(REFS).length} were found in PubMed. Claims were written from the abstracts, and not from the full papers unless a reference says so. This is for study and research, and not for clinical decisions.</p></div></div></div></section>`;
  const queue = $$('canvas[data-thumb]'); // one preview per frame, so the map appears at once
  const step = () => { const c = queue.shift(); if (!c || !c.isConnected) return; c._spec = { ...THUMBS[c.dataset.thumb](), bare: true }; drawPlot(c, c._spec, c.parentElement.clientWidth < 200 ? 80 : 104); setTimeout(step, 0); };
  setTimeout(step, 0);
}

function page(id) {
  const m = MODELS[id]; document.title = m.title + ' \u00b7 ' + SITE;
  const p = params[id] ||= defaults(id), refs = [...new Set([...m.refs, ...m.clinic.flatMap(c => c[2])])];
  main.innerHTML = `<section class="band field head"><div class="in"><a class="back" href="#map">\u2190 Back to the map</a><h1>${m.title}</h1><p class="lead">${m.lead}</p></div></section>
  <section class="band"><div class="in lab"><form id="controls"><div class="presets">${m.presets.map((q, i) => `<button type="button" data-preset="${i}">${q[0]}</button>`).join('')}</div>
    ${m.sliders.map(s => `<label for="s-${s.id}"><span>${s.label}</span><output id="o-${s.id}" for="s-${s.id}"></output><input type="range" id="s-${s.id}" min="${s.min}" max="${s.max}" step="${s.step}"></label>`).join('')}
    <dl id="read"></dl></form><div><p id="say" role="status"></p>${m.hint ? `<p class="hint">${m.hint}</p>` : ''}<div id="charts"></div></div></div></section>
  <section class="band tint"><div class="in"><h2>The model</h2><div class="eqs">${m.eq.map(([, note], i) => `<div><div class="scroll">${EQ[id][i]}</div><p>${note}</p></div>`).join('')}</div></div></section>
  <section class="band"><div class="in"><h2>Marr\u2019s three levels</h2><dl class="levels">${['What problem is solved?', 'By what procedure?', 'In what tissue?'].map((q, i) => `<div><dt>${q}</dt><dd>${LEVELS[id][i]}</dd></div>`).join('')}</dl></div></section>
  <section class="band tint"><div class="in two"><div><h2>What it explains</h2><ul>${m.explains.map(x => `<li>${x}</li>`).join('')}</ul></div><div><h2>Where it fails</h2><ul>${m.fails.map(x => `<li>${x}</li>`).join('')}</ul></div></div></section>
  <section class="band clinic"><div class="in"><h2>At the clinic</h2>${m.clinic.map(([lv, t, r]) => `<div class="claim"><b class="lv" data-lv="${lv}">${lv}</b><p>${t} <span class="cites">${r.map(cite).join(', ')}</span></p></div>`).join('')}</div></section>
  <section class="band"><div class="in two"><div><h2>Connected models</h2><ul class="links">${m.links.map(([l, w]) => `<li><a href="#${l}">${MODELS[l].title}</a> ${w}.</li>`).join('')}</ul></div>
    <div><h2>In R</h2><p>A self-contained R Markdown file with the same model and its main figure. It needs only ggplot2.</p><button type="button" class="main" id="copy-rmd">Copy ${id}.Rmd</button><details><summary>Read the code</summary><pre><code></code></pre></details></div></div></section>
  <section class="band tint"><div class="in"><h2>References</h2><ol class="refs">${refs.map(k => { const [a, y, t, j, d, pm, n] = REFS[k]; return `<li id="ref-${k}">${esc(a)} (${y}). ${esc(t)}${t.endsWith('?') ? '' : '.'} <i>${esc(j)}</i>. <a href="https://doi.org/${esc(d)}">doi:${esc(d)}</a>, <a href="https://pubmed.ncbi.nlm.nih.gov/${pm}/">PubMed ${pm}</a>.${n ? ` <em>${esc(n)}</em>` : ''}</li>`; }).join('')}</ol><p class="hint">Source: PubMed.</p></div></section>`;
  $('pre code').textContent = RMD[id];
  copyBtn($('#copy-rmd'), () => RMD[id]);
  let timer;
  const show = () => { for (const s of m.sliders) { const e = $('#s-' + s.id); e.value = p[s.id]; const d = (String(s.step).split('.')[1] || '').length; $('#o-' + s.id).textContent = Number(p[s.id]).toFixed(d).replace('-', '\u2212') + (s.unit === '\u00b0' ? s.unit : s.unit ? ' ' + s.unit : ''); }
    $$('[data-preset]').forEach((b, i) => b.setAttribute('aria-pressed', Object.entries({ ...defaults(id), ...m.presets[i][1] }).every(([k, v]) => p[k] === v))); };
  const go = () => { if (live !== id) return; const r = m.run({ ...p }); $('#say').textContent = r.say; $('#read').innerHTML = r.read.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join(''); charts(r.charts, set); };
  const set = q => { Object.assign(p, q); for (const s of m.sliders) p[s.id] = Math.min(s.max, Math.max(s.min, +(+p[s.id]).toFixed(4))); show(); save(); clearTimeout(timer); timer = setTimeout(go, m.slow ? 180 : 12); };
  $('#controls').addEventListener('submit', e => e.preventDefault());
  $('#controls').addEventListener('input', e => set({ [e.target.id.slice(2)]: +e.target.value }));
  $('#controls').addEventListener('click', e => { const b = e.target.closest('[data-preset]'); if (b) set({ ...defaults(id), ...m.presets[b.dataset.preset][1] }); });
  live = id; show(); go();
}

function charts(specs, set) {
  const box = $('#charts');
  if (box.children.length !== specs.length) {
    box.innerHTML = specs.map(() => `<figure><figcaption><b></b><span class="key"></span><button type="button" class="csv">Copy data</button></figcaption><div class="cv"><canvas role="img"></canvas><div class="tip" hidden></div><div class="cross" hidden></div></div></figure>`).join('');
    $$('figure', box).forEach(f => {
      const c = $('canvas', f), tip = $('.tip', f), cross = $('.cross', f);
      copyBtn($('.csv', f), () => toCSV(c._spec));
      const off = () => { tip.hidden = cross.hidden = true; };
      c.addEventListener('pointerleave', off);
      c.addEventListener('pointermove', e => { const g = c._geo, x = e.offsetX; if (!g || x < g.L || x > g.w - g.R) return off();
        const v = g.invX(x), vals = valuesAt(c._spec, v); if (!vals.length) return off();
        tip.innerHTML = `<div>${esc(c._spec.x)}: ${fmt(v)}</div>` + vals.map(([n, k, y]) => `<div><i class="k${k}"></i>${esc(n)}: <b>${y}</b></div>`).join('');
        tip.hidden = cross.hidden = false; cross.style.left = x + 'px'; cross.style.top = g.T + 'px'; cross.style.height = g.h - g.T - g.B + 'px';
        tip.style.left = Math.max(0, Math.min(g.w - tip.offsetWidth, x + 14 + tip.offsetWidth > g.w ? x - tip.offsetWidth - 14 : x + 14)) + 'px'; });
      c.addEventListener('click', e => { if (c._spec.click && c._geo) c._set(c._spec.click(c._geo.invX(e.offsetX), c._geo.invY(e.offsetY))); });
    });
  }
  $$('figure', box).forEach((f, i) => { const s = specs[i], c = $('canvas', f); c._spec = s; c._set = set; c.style.cursor = s.click ? 'crosshair' : '';
    $('b', f).textContent = s.title; $('.key', f).innerHTML = [s.y && !s.noY ? `<span>${esc(s.y)}</span>` : '', ...(s.series && s.series.length > 1 ? s.series.map(q => `<span><i class="k${q.c}"></i>${esc(q.name)}</span>`) : [])].join('');
    c.setAttribute('aria-label', s.title + (s.series ? '. ' + s.x + ' against ' + s.y + ': ' + s.series.map(q => q.name).join(', ') : '. Pictures: ' + s.grids.map(q => q[0]).join(', ')));
    c._geo = drawPlot(c, s, s.grids ? Math.min(250, c.clientWidth / 3 + 16) : s.h); });
}
function copyBtn(b, text) { const was = b.textContent; b.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(text()); } catch { ok = false; } b.textContent = ok ? 'Copied' : 'Copying is blocked here'; setTimeout(() => { b.textContent = was; }, 1600); }); }
const redraw = () => $$('canvas').forEach(c => { if (c._spec) c._geo = drawPlot(c, c._spec, c._spec.bare ? (c.parentElement.clientWidth < 200 ? 80 : 104) : c._spec.grids ? Math.min(250, c.clientWidth / 3 + 16) : c._spec.h); });
let width = 0; const watcher = new ResizeObserver(() => { if (main.clientWidth !== width) { width = main.clientWidth; redraw(); } });
const save = () => window.claude?.hot?.snapshot?.(() => ({ params }));

function route(first) {
  const h = location.hash.slice(1);
  if (h.startsWith('ref-')) { if (first === true) home(); else document.getElementById(h)?.scrollIntoView(); return; }
  if (Object.hasOwn(MODELS, h)) page(h); else home();
  if (first !== true) { scrollTo(0, 0); const t = $('h1'); t.tabIndex = -1; t.focus({ preventScroll: true }); }
}
main.addEventListener('click', e => { const a = e.target.closest('[data-ref]'); if (a) { e.preventDefault(); document.getElementById('ref-' + a.dataset.ref)?.scrollIntoView({ block: 'center' }); } });
const start = d => {
  for (const [id, q] of Object.entries(d?.params || {})) if (Object.hasOwn(MODELS, id)) { params[id] = defaults(id); for (const k in params[id]) if (Number.isFinite(q?.[k])) params[id][k] = q[k]; }
  route(true); width = main.clientWidth; watcher.observe(main); document.fonts?.ready.then(redraw);
};
addEventListener('hashchange', route);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
if (window.claude?.hot?.ready) window.claude.hot.ready(start); else start(window.claude?.hot?.data);
