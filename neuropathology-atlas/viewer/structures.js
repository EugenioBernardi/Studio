{
// The structure index inside [data-structures], from #structure-data.
const root = document.querySelector('[data-structures]'), all = JSON.parse(document.getElementById('structure-data').textContent), { rows, pages, types, doi, does } = all, name = Object.fromEntries(rows.map(r => [r.a, r.n]));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e };
const link = (text, href) => { const a = el('a', { href }, text); if (!href.startsWith('#')) { a.target = '_blank'; a.rel = 'noopener' } return a };
for (const r of rows) { r.path = []; for (let i = r.u; i != null; i = rows[i].u) r.path.unshift(i); r.find = (r.a + ' ' + r.n + ' ' + r.f + ' ' + (r.w === r.a ? does[r.w].f : '')).toLowerCase() }
const q = el('input', { type: 'search', placeholder: 'nucleus, function or disease', autocomplete: 'off' }), type = el('select'), part = el('select');
type.append(new Option('Any', ''), ...Object.entries(types).map(([k, v]) => new Option(`${v} (${rows.filter(r => r.t === k).length})`, k)));
const parts = [['', 'Whole brain and cord'], ['Cx', 'Cerebral cortex'], ['CN', 'Basal ganglia and other cerebral nuclei'], ['THM', 'Thalamus'], ['HTH', 'Hypothalamus'], ['CeG', 'Gyri and lobules'], ['CeS', 'Sulci'], ['FIFT', 'Tracts within a hemisphere'], ['FCFT', 'Commissures'], ['M', 'Midbrain'], ['Pn', 'Pons'], ['Mo', 'Medulla'], ['CB', 'Cerebellum'], ['SpC', 'Spinal cord']];
part.append(...parts.map(([v, t]) => new Option(t, v)));
const count = el('p', { className: 'sx-n' }), list = el('ul', { className: 'sx' }), more = el('button', { type: 'button' }, 'Show 60 more'); count.setAttribute('role', 'status');
let hits = [], shown = 0;
// What it does: its own text, or that of the structure it belongs to or mostly holds.
function doing(r) {
  const w = does[r.w], p = el('p', {}, el('b', {}, r.w === r.a ? 'What it does. ' : `What it does, from the entry for ${name[r.w]}. `), w.f);
  if (w.d) p.append(' ', link(w.q === 'part' ? 'Related paper' : 'Source', doi + w.d), '.');
  return p;
}
function add() {
  list.append(...hits.slice(shown, shown + 60).map(r => {
    const near = r.path.slice(-3).map(i => rows[i].n), foot = el('p', { className: 'sx-s' });
    if (r.p) foot.append(link(pages[r.p][0], pages[r.p][1]), ' · ');
    if (r.d) foot.append(link(r.q ? 'Related paper' : 'Source', doi + r.d), r.r ? ' (checked in the full paper) · ' : ' (abstract only) · ');
    foot.append(link('Search PubMed', 'https://pubmed.ncbi.nlm.nih.gov/?term=' + encodeURIComponent(`"${r.n.replace(/\s*\(.*?\)/g, '')}" human`)));
    return el('li', {}, el('h3', {}, r.n + ' ', el('span', {}, r.a)), ...(near.length ? [el('p', { className: 'sx-s' }, 'In: ' + near.join(' › '))] : []), ...(r.w ? [doing(r)] : []), el('p', {}, el('b', {}, (r.t === 'P' ? 'Fact' : types[r.t]) + '. '), r.f), foot);
  }));
  shown += 60; more.hidden = shown >= hits.length;
}
function find() {
  const w = q.value.toLowerCase().split(/\s+/).filter(Boolean), top = rows.findIndex(r => r.a === part.value);
  hits = rows.filter((r, i) => w.every(x => r.find.includes(x)) && (!type.value || r.t === type.value) && (top < 0 || i === top || r.path.includes(top)));
  // An exact acronym or a match in the name comes before a match in the fact.
  if (w.length) { const s = q.value.trim().toLowerCase(), rank = r => r.a.toLowerCase() === s ? 0 : w.every(x => r.n.toLowerCase().includes(x)) ? 1 : 2; hits = hits.map(r => [rank(r), r]).sort((a, b) => a[0] - b[0]).map(x => x[1]) }
  shown = 0; list.replaceChildren(); count.textContent = hits.length ? `${hits.length.toLocaleString('en-GB')} structure${hits.length === 1 ? '' : 's'}` : 'No structure matches. Try fewer words or a different part.'; add();
}
let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(find, 150) }); type.addEventListener('change', find); part.addEventListener('change', find); more.addEventListener('click', add);
root.replaceChildren(el('div', { className: 'vw-form' }, el('label', { className: 'sx-q' }, 'Search names, acronyms and facts', q), el('label', {}, 'Part', part), el('label', {}, 'Kind of fact', type)), count, list, more);
find();
}
