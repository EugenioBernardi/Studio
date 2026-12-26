{
// Runs the self-test inside [data-selftest]. Questions come from #selftest-data.
const root = document.querySelector('[data-selftest]'), all = JSON.parse(document.getElementById('selftest-data').textContent);
const outside = u => !u.startsWith('#');
// The artifact carries no image address: a picture comes from the figure on its atlas page, or from the store for images on no page.
async function address(q) {
  if (q.img) return q.img;
  const store = document.getElementById('selftest-store')?.content, id = q.more.slice(1);
  const i = q.on ? document.getElementById(id)?.querySelector('img') : store?.querySelector(`[data-id="${q.id}"]`); if (!i) return null;
  if (!i.getAttribute('src')) { window.atlasUnpack?.(q.on ? document.getElementById(id.split('--')[0]) : store); for (let n = 0; n < 300 && !i.getAttribute('src'); n++) await new Promise(r => setTimeout(r, 100)) }
  return i.getAttribute('src');
}
function picture(q, alt) {
  const i = el('img', { alt }); const fail = () => { if (alt) i.replaceWith(el('p', {}, 'The image did not load. Check your connection, or skip to the next one.')) };
  i.addEventListener('error', fail); address(q).then(u => u ? i.src = u : fail()); return i;
}
let run = [], at = 0, missed = [], recall = false;
function el(tag, props = {}, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
function button(text, fn, cls = '') { const b = el('button', { type: 'button', className: cls }, text); b.addEventListener('click', fn); return b }
function link(text, href) { const a = el('a', { href }, text); if (outside(href)) { a.target = '_blank'; a.rel = 'noopener' } return a }
function shuffle(x) { x = [...x]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]] } return x }
function choose(label, options) {
  const s = el('select', {}, ...options.map(([v, t]) => new Option(t, v)));
  return [s, el('label', {}, label, s)];
}
function show(...kids) { root.replaceChildren(...kids) }

function start() {
  const sets = [...new Set(all.map(q => q.set))];
  const [set, l1] = choose('Topic', [['', `Everything mixed (${all.length})`], ...sets.map(s => [s, `${s} (${all.filter(q => q.set === s).length})`])]);
  const [n, l2] = choose('Length', [['10', '10 images'], ['20', '20 images'], ['50', '50 images'], ['9999', 'All images']]);
  const [how, l3] = choose('Answer by', [['', 'Choosing from four'], ['recall', 'Naming it myself']]);
  show(el('div', { className: 'st-form' }, ...(sets.length > 1 ? [l1] : []), l2, l3), button('Start the test', () => {
    recall = how.value === 'recall';
    begin(shuffle(all.filter(q => !set.value || q.set === set.value)).slice(0, +n.value));
  }));
}
function begin(questions) { run = questions; at = 0; missed = []; ask() }

function ask() {
  const q = run[at], stem = el('p', { className: 'st-stem', tabIndex: -1 }, q.q), below = el('div', { className: 'st-why' }), opts = el('div', { className: 'st-opts' });
  below.setAttribute('role', 'status');
  const right = at - missed.length, tally = el('span', {}, `${right} correct so far`);
  const bar = el('p', { className: 'st-bar' }, el('span', {}, `Image ${at + 1} of ${run.length}`), tally);
  const img = picture(q, 'Image for this question'); if (run[at + 1]) address(run[at + 1]);
  if (recall) opts.append(button('Show the answer', () => {
    opts.replaceChildren(el('p', { className: 'st-stem' }, q.a));
    reveal(q, below, button('I had it', () => next()), button('I missed it', () => { missed.push(q); next() }));
  }));
  else for (const c of shuffle([q.a, q.w1, q.w2, q.w3])) {
    const b = button(c, () => {
      for (const o of opts.children) {
        o.disabled = true;
        if (o.dataset.c === q.a) { o.classList.add('right'); o.prepend(el('b', {}, o === b ? 'Correct' : 'Correct answer')) }
        else if (o === b) { o.classList.add('wrong'); o.prepend(el('b', {}, 'Your answer')) }
      }
      if (c !== q.a) missed.push(q); else tally.textContent = `${right + 1} correct so far`;
      reveal(q, below, button(at + 1 < run.length ? 'Next image' : 'See the result', () => next()));
    }, 'st-opt');
    b.dataset.c = c; opts.append(b);
  }
  show(bar, el('div', { className: 'st-q' }, el('div', { className: 'st-img' }, img), el('div', {}, stem, opts, below)));
  if (at || document.activeElement === document.body) { stem.focus({ preventScroll: true }); root.scrollIntoView({ block: 'start' }) }
}
function reveal(q, box, ...buttons) {
  box.append(el('p', {}, q.why), el('p', { className: 's' }, link(q.on ? 'See it in the atlas' : 'Read more in the atlas', q.more), `. ${q.credit}, `, link(q.source, q.src), '.'), el('div', { className: 'st-row' }, ...buttons));
  buttons[0].focus({ preventScroll: true });
  box.lastChild.scrollIntoView({ block: 'nearest' });
}
function next() { at++; at < run.length ? ask() : result() }

function result() {
  const wrong = missed, score = el('p', { className: 'st-score', tabIndex: -1 }, `${run.length - wrong.length} of ${run.length} correct`);
  const again = button('New test', start), row = el('div', { className: 'st-row' });
  if (wrong.length) row.append(button(wrong.length === 1 ? 'Repeat the one you missed' : `Repeat the ${wrong.length} you missed`, () => begin(shuffle(wrong))));
  row.append(again);
  show(score, el('p', {}, wrong.length ? 'These are the ones to look at again.' : 'Nothing missed.'), row,
    el('ul', { className: 'st-miss' }, ...wrong.map(q => el('li', {}, picture(q, ''), el('div', {}, el('p', {}, el('b', {}, q.a)), el('p', {}, q.why), el('p', {}, link(q.on ? 'See it in the atlas' : 'Read more in the atlas', q.more)))))));
  score.focus({ preventScroll: true }); root.scrollIntoView({ block: 'start' });
}
// Number keys 1 to 4 pick a choice while a question is open.
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || !root.offsetParent || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  const b = root.querySelectorAll('.st-opt')[+e.key - 1]; if (b && !b.disabled) b.click();
});
start();
}
