{
// Fills [data-viewer] from #viewer-data. In the artifact an image comes from the figure on its own page ("#page--id").
const root = document.querySelector('[data-viewer]'), all = JSON.parse(document.getElementById('viewer-data').textContent);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
const link = (text, href) => { const a = el('a', { href }, text); if (!href.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener' } return a };
const wait = ms => new Promise(r => setTimeout(r, ms));
let turn = 0;
async function picture(s) {
  if (s.img) return { src: s.img, full: s.img };
  const id = s.more.slice(1), fig = document.getElementById(id), i = fig?.querySelector('img'); if (!i) return null;
  if (!i.getAttribute('src')) { window.atlasUnpack?.(document.getElementById(id.split('--')[0])); for (let n = 0; n < 150 && !i.getAttribute('src'); n++) await wait(100) }
  const src = i.getAttribute('src'); return src && { src, full: fig.querySelector('a.zoom')?.getAttribute('href') || null };
}
function pane(s, title, mine) {
  const box = el('div', { className: 'vw-img' }, el('p', {}, 'Loading the image…'));
  picture(s).then(p => { if (mine !== turn) return; const fail = () => box.replaceChildren(el('p', {}, 'The image did not load. Choose the pair again to retry.')); if (!p) return fail();
    const i = el('img', { src: p.src, alt: `${title}. ${s.note}` }); i.addEventListener('error', fail);
    if (p.full) { const a = el('a', { href: p.full, className: 'zoom', target: '_blank', rel: 'noopener' }, i); box.replaceChildren(a) } else box.replaceChildren(i) });
  return el('section', { className: 'vw-pane' }, el('h3', {}, title), box, el('p', {}, s.note), el('p', { className: 'vw-s' }, link(`See it on: ${s.page}`, s.more), `. ${s.credit}, `, link(s.source, s.src), '.'));
}
const uniq = k => [...new Set(all.map(k))], pick = (label, id) => { const s = el('select', { id }); return [s, el('label', {}, label, s)] };
const [region, l1] = pick('Region', 'vw-region'), [disease, l2] = pick('Disease', 'vw-disease');
const only = el('p', { className: 'vw-s' }), out = el('div', { className: 'vw-out' }), said = el('p', { className: 'vw-compare' }); said.setAttribute('role', 'status');
region.append(...uniq(p => p.region).map(r => new Option(r, r)));
function diseases(keep) {
  const here = all.filter(p => p.region === region.value).map(p => p.disease);
  disease.replaceChildren(...here.map(d => new Option(d, d))); if (here.includes(keep)) disease.value = keep;
}
function show() {
  const i = all.findIndex(p => p.region === region.value && p.disease === disease.value), p = all[i], mine = ++turn;
  said.replaceChildren(el('b', {}, 'Compare: '), p.compare);
  out.replaceChildren(pane(p.a, `Control: ${p.region.replace(/^[A-Z](?!larke)/, c => c.toLowerCase())}`, mine), pane(p.b, p.disease, mine));
  only.textContent = `Pair ${i + 1} of ${all.length}`;
}
function step(n) { const i = all.findIndex(p => p.region === region.value && p.disease === disease.value), p = all[(i + n + all.length) % all.length]; region.value = p.region; diseases(p.disease); show() }
const button = (t, n) => { const b = el('button', { type: 'button' }, t); b.addEventListener('click', () => step(n)); return b };
region.addEventListener('change', () => { diseases(disease.value); show() }); disease.addEventListener('change', show);
root.replaceChildren(el('div', { className: 'vw-form' }, l1, l2, el('div', { className: 'vw-row' }, button('Previous pair', -1), button('Next pair', 1))), only, said, out);
diseases();
// Images load only once the viewer is on screen.
new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); show() } }).observe(root);
}
