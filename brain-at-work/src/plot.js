// One chart per task, as plain SVG. Four shapes cover all eight: a line over the run's own time, a value per trial,
// a curve against stimulus strength, and a row of bars. Everything drawn here is the model's output, not measured data.
// Colours are the validated categorical slots, assigned in fixed order and never cycled; text keeps the page's text inks.
export const SERIES = ['#338ced', '#e76624', '#00a888', '#d28e05'];
const W = 560, H = 200, M = { l: 44, r: 14, t: 16, b: 36 };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = v => Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2).replace(/0$/, '');
const nice = (lo, hi) => { const span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / 3))) * [1, 2, 5, 10].find(m => span / 3 <= Math.pow(10, Math.floor(Math.log10(span / 3))) * m);
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step }; };
const ticks = ({ lo, hi, step }) => { const out = []; for (let v = lo; v <= hi + 1e-9; v += step) out.push(+v.toFixed(6)); return out; };
// ---- the frame every shape shares ----
function frame({ x, y, xlabel, ylabel, body, legend, cursor }) {
  const g = [], yt = ticks(y);
  for (const v of yt) { const py = y.at(v); g.push(`<line x1="${M.l}" x2="${W - M.r}" y1="${py}" y2="${py}" class="gridline"/><text x="${M.l - 8}" y="${py + 4}" class="tick" text-anchor="end">${fmt(v)}</text>`); }
  for (const v of x.at_ ?? []) g.push(`<text x="${v[0]}" y="${H - 8}" class="tick" text-anchor="middle">${esc(v[1])}</text>`);
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" preserveAspectRatio="none">
    <g>${g.join('')}</g>${body}${cursor ?? ''}
    <text class="axis" x="${M.l}" y="11">${esc(ylabel || '')}</text>
    <text class="axis" x="${(M.l + W - M.r) / 2}" y="${H - 1}" text-anchor="middle">${esc(xlabel || '')}</text></svg>${legend || ''}`;
}
const scale = (lo, hi, a, b) => { const f = v => a + (v - lo) / ((hi - lo) || 1) * (b - a); f.at = f; f.lo = lo; f.hi = hi; return f; };
// ---- shapes ----
function lines(p, dur, t) {
  const n = p.series[0].y.length, all = p.series.flatMap(s => Array.from(s.y).filter(Number.isFinite));
  const yr = nice(Math.min(0, ...all), Math.max(...all, p.max ?? 0.001)), y = scale(yr.lo, yr.hi, H - M.b, M.t), x = scale(0, dur, M.l, W - M.r);
  y.lo = yr.lo; y.hi = yr.hi; y.step = yr.step;
  const path = s => { let d = '', pen = false; for (let i = 0; i < s.y.length; i++) { const v = s.y[i]; if (!Number.isFinite(v)) { pen = false; continue; }
      const px = x(i / (n - 1) * dur), py = y(v); d += (pen ? 'L' : 'M') + px.toFixed(1) + ' ' + py.toFixed(1); pen = true; } return d; };
  const band = p.band ? `<rect x="${x(p.band[0])}" y="${M.t}" width="${x(p.band[1]) - x(p.band[0])}" height="${H - M.b - M.t}" class="band"/>` : '';
  const marks = (p.marks || []).map(m => `<line x1="${x(m)}" x2="${x(m)}" y1="${H - M.b}" y2="${H - M.b - 7}" class="mark"/>`).join('');
  const body = band + marks + p.series.map((s, i) => `<path d="${path(s)}" fill="none" stroke="${SERIES[i]}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const cursor = `<line class="cursor" x1="${x(t)}" x2="${x(t)}" y1="${M.t}" y2="${H - M.b}"/>`;
  x.at_ = [[M.l, '0 s'], [W - M.r, `${dur.toFixed(1)} s`]];
  return { svg: frame({ x, y: { lo: yr.lo, hi: yr.hi, step: yr.step, at: y }, xlabel: 'time in the run', ylabel: p.unit || '', body, cursor, legend: key(p.series.map((s, i) => [s.name, SERIES[i]])) }),
    hit: (fx) => { const i = Math.round(Math.max(0, Math.min(1, (fx * W - M.l) / (W - M.r - M.l))) * (n - 1));
      return { at: x(i / (n - 1) * dur) / W, rows: p.series.map((s, j) => [s.name, Number.isFinite(s.y[i]) ? fmt(s.y[i]) : '-', SERIES[j]]), head: `${(i / (n - 1) * dur).toFixed(2)} s` }; } };
}
function trials(p, dur, t) {
  const vals = p.trials.map(v => (v === null || v === undefined) ? null : v), real = vals.filter(v => v !== null);
  const yr = nice(Math.min(0, ...real), Math.max(0.001, ...real)), y = scale(yr.lo, yr.hi, H - M.b, M.t), x = scale(-0.5, vals.length - 0.5, M.l, W - M.r);
  const bw = Math.max(2, (W - M.r - M.l) / vals.length - 2), zero = y(Math.max(yr.lo, Math.min(yr.hi, 0)));
  const band = p.band ? `<rect x="${x(p.band[0] - 0.5)}" y="${M.t}" width="${x(p.band[1] - 0.5) - x(p.band[0] - 0.5)}" height="${H - M.b - M.t}" class="band"/>
      <text x="${(x(p.band[0] - 0.5) + x(p.band[1] - 0.5)) / 2}" y="${M.t + 12}" class="tick" text-anchor="middle">${esc(p.bandLabel || '')}</text>` : '';
  const blocks = (p.blocks || []).slice(0, -1).map(b => `<line x1="${x(b - 0.5)}" x2="${x(b - 0.5)}" y1="${M.t}" y2="${H - M.b}" class="mark"/>`).join('');
  const bars = vals.map((v, i) => { if (v === null) return `<text x="${x(i)}" y="${zero - 4}" class="tick" text-anchor="middle">·</text>`;
    const m = p.mark?.[i], col = m ? (m.right ? SERIES[2] : SERIES[1]) : SERIES[0], h = Math.abs(y(v) - zero);
    return `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${(v >= 0 ? y(v) : zero).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, h).toFixed(1)}" rx="${Math.min(4, bw / 2)}" fill="${col}"/>`; }).join('');
  const now = p.at ? p.at.filter(([ts]) => ts <= t + 1e-6).at(-1) : null;
  const cursor = now ? `<line class="cursor" x1="${x(now[1])}" x2="${x(now[1])}" y1="${M.t}" y2="${H - M.b}"/>` : '';
  x.at_ = [[M.l + 10, 'first'], [W - M.r - 14, `${vals.length}th`]];
  return { svg: frame({ x, y: { lo: yr.lo, hi: yr.hi, step: yr.step, at: y }, xlabel: 'trial', ylabel: p.unit || '', body: band + blocks + bars, cursor,
      legend: p.mark ? key([['right', SERIES[2]], ['wrong', SERIES[1]]]) : '' }),
    hit: fx => { const i = Math.max(0, Math.min(vals.length - 1, Math.round((fx * W - M.l) / (W - M.r - M.l) * (vals.length - 1))));
      const m = p.mark?.[i], rows = [[p.unit || 'value', vals[i] === null ? 'no answer' : fmt(vals[i]), m ? (m.right ? SERIES[2] : SERIES[1]) : SERIES[0]]];
      if (m) { rows.push(['shown', m.kind, null]); if (m.label) rows.push(['answer', String(m.label), null]); }
      return { at: x(i) / W, rows, head: `trial ${i + 1}` }; } };
}
function curve(p) {
  const cs = p.curve, y = scale(0, 1, H - M.b, M.t), x = scale(0, Math.max(...cs.map(c => c.strength)), M.l, W - M.r), top = Math.max(...cs.map(c => c.peak)) || 1;
  const line = (get, i) => `<path d="${cs.map((c, k) => (k ? 'L' : 'M') + x(c.strength).toFixed(1) + ' ' + y(get(c)).toFixed(1)).join('')}" fill="none" stroke="${SERIES[i]}" stroke-width="2" stroke-linejoin="round"/>`
    + cs.map(c => `<circle cx="${x(c.strength)}" cy="${y(get(c))}" r="4.5" fill="${SERIES[i]}"/>`).join('');
  x.at_ = [[M.l, 'none'], [W - M.r, 'firm']];
  return { svg: frame({ x, y: { lo: 0, hi: 1, step: 0.25, at: y }, xlabel: p.x || 'touch strength', ylabel: 'share of the largest', body: line(c => c.peak / top, 0) + line(c => c.felt, 2),
      legend: key([['first cortical response', SERIES[0]], ['touches felt', SERIES[2]]]) }),
    hit: fx => { const i = Math.max(0, Math.min(cs.length - 1, Math.round((fx * W - M.l) / (W - M.r - M.l) * (cs.length - 1))));
      return { at: x(cs[i].strength) / W, head: `strength ${cs[i].strength}`, rows: [['first cortical response', fmt(cs[i].peak / top), SERIES[0]], ['touches felt', `${Math.round(100 * cs[i].felt)}%`, SERIES[2]]] }; } };
}
function bars(p) {
  const y = scale(0, 1, H - M.b, M.t), n = p.bars.length, x = scale(-0.5, n - 0.5, M.l, W - M.r), bw = Math.min(54, (W - M.r - M.l) / n - 10);
  const body = p.bars.map((b, i) => `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${y(b.v).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(1.5, y(0) - y(b.v)).toFixed(1)}" rx="4" fill="${SERIES[0]}"/>
    <text x="${x(i)}" y="${y(b.v) - 6}" class="tick" text-anchor="middle">${Math.round(100 * b.v)}%</text>
    <text x="${x(i)}" y="${H - 8}" class="tick" text-anchor="middle">${esc(b.name.split(' ')[0])}</text>`).join('');
  return { svg: frame({ x, y: { lo: 0, hi: 1, step: 0.25, at: y }, xlabel: '', ylabel: p.unit || '', body }),
    hit: fx => { const i = Math.max(0, Math.min(n - 1, Math.round((fx * W - M.l) / (W - M.r - M.l) * (n - 1))));
      return { at: x(i) / W, head: p.bars[i].name, rows: [[p.unit || 'share', `${Math.round(100 * p.bars[i].v)}%`, SERIES[0]]] }; } };
}
// Series in different units never share one axis: each gets its own panel, with time running the same way across all of them.
function stack(p, dur, t) {
  const n = p.series.length, PH = 62, h = PH * n + 30, x = scale(0, dur, M.l, W - M.r), out = [];
  p.series.forEach((s, i) => { const vals = Array.from(s.y).filter(Number.isFinite), yr = nice(Math.min(0, ...vals), Math.max(...vals, 1e-6));
    const top = 8 + i * PH, y = scale(yr.lo, yr.hi, top + PH - 14, top), col = SERIES[i];
    out.push(`<line x1="${M.l}" x2="${W - M.r}" y1="${y(yr.lo)}" y2="${y(yr.lo)}" class="gridline"/>
      <text x="${M.l - 8}" y="${y(yr.hi) + 8}" class="tick" text-anchor="end">${fmt(yr.hi)}</text>
      <text x="${M.l - 8}" y="${y(yr.lo) + 3}" class="tick" text-anchor="end">${fmt(yr.lo)}</text>
      <text x="${M.l + 4}" y="${top + 8}" class="axis" fill="${col}">${esc(s.name)}</text>
      <text x="${W - M.r}" y="${top + 8}" class="axis" text-anchor="end">${esc(p.units?.[i] || '')}</text>`);
    let d = '', pen = false; for (let k = 0; k < s.y.length; k++) { const v = s.y[k]; if (!Number.isFinite(v)) { pen = false; continue; }
      d += (pen ? 'L' : 'M') + x(k / (s.y.length - 1) * dur).toFixed(1) + ' ' + y(v).toFixed(1); pen = true; }
    out.push(`<path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round"/>`); });
  const marks = (p.marks || []).map(m => `<line x1="${x(m)}" x2="${x(m)}" y1="${h - 24}" y2="${h - 18}" class="mark"/>`).join('');
  const svg = `<svg viewBox="0 0 ${W} ${h}" class="chart" style="height:${h}px" role="img" preserveAspectRatio="none">${out.join('')}${marks}
    <line class="cursor" x1="${x(t)}" x2="${x(t)}" y1="4" y2="${h - 18}"/>
    <text class="axis" x="${M.l}" y="${h - 4}">0 s</text><text class="axis" x="${W - M.r}" y="${h - 4}" text-anchor="end">${dur.toFixed(1)} s</text></svg>`;
  const N = p.series[0].y.length;
  return { svg, hit: fx => { const i = Math.round(Math.max(0, Math.min(1, (fx * W - M.l) / (W - M.r - M.l))) * (N - 1));
    return { at: x(i / (N - 1) * dur) / W, head: `${(i / (N - 1) * dur).toFixed(1)} s`, rows: p.series.map((s, j) => [s.name, Number.isFinite(s.y[i]) ? fmt(s.y[i]) : '-', SERIES[j]]) }; } };
}
const key = pairs => pairs.length < 2 ? '' : `<ul class="key">${pairs.map(([n, c]) => `<li><i style="background:${c}"></i>${esc(n)}</li>`).join('')}</ul>`;
export function chart(p, dur, t) {
  if (!p) return { svg: '', hit: () => null };
  if (p.series && p.split) return stack(p, dur, t);
  if (p.series) return lines(p, dur, t);
  if (p.trials) return trials(p, dur, t);
  if (p.curve) return curve(p);
  if (p.bars) return bars(p);
  return { svg: '', hit: () => null };
}
// the same numbers as a table, for anyone who cannot use the picture
export function table(p) {
  if (!p) return '';
  const rows = p.series ? p.series.map(s => [s.name, ...every(s.y, 8).map(fmt)]) : p.trials ? [[p.unit || 'value', ...p.trials.map(v => v === null ? 'none' : fmt(v))]]
    : p.curve ? [['touch strength', ...p.curve.map(c => fmt(c.strength))], ['first cortical response', ...p.curve.map(c => fmt(c.peak))], ['share felt', ...p.curve.map(c => fmt(c.felt))]]
    : p.bars ? p.bars.map(b => [b.name, `${Math.round(100 * b.v)}%`]) : [];
  if (!rows.length) return '';
  return `<table class="data"><caption>${esc(p.title)}</caption><tbody>${rows.map(r => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
const every = (a, n) => { const out = [], step = Math.max(1, Math.floor(a.length / n)); for (let i = 0; i < a.length; i += step) out.push(a[i]); return out; };
