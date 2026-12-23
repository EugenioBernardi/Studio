// A small canvas chart: lines, points, bars, trial paths, bands, reference lines, pixel grids, hover readout.
// Canvas needs a resolved colour, and the theme variables use light-dark(), so read them through a real element.
const probe = document.createElement('span'); probe.hidden = true; document.body.append(probe);
const css = v => { if (v === '--font') return getComputedStyle(document.body).fontFamily; probe.style.color = `var(${v})`; return getComputedStyle(probe).color; };
const COLORS = [null, '--s1', '--s2', '--s3'];
const niceTicks = (lo, hi, n) => { const raw = (hi - lo) / n, m = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].find(k => k * m >= raw) * m, out = []; for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-9; v += s) out.push(Math.abs(v) < s * 1e-9 ? 0 : v); return out; };
const label = v => { const a = Math.abs(v); return a >= 1000 ? v.toLocaleString('en') : String(+v.toFixed(a >= 10 ? 0 : 2)); };

function prep(cv, h) {
  const w = cv.clientWidth, r = Math.min(3, window.devicePixelRatio || 1);
  cv.width = Math.round(w * r); cv.height = Math.round(h * r); cv.style.height = h + 'px';
  const g = cv.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
  return [g, w];
}
function drawGrids(g, w, h, spec) {
  const n = spec.grids.length, gap = Math.min(24, w * .04), top = spec.bare ? 0 : 24, s = Math.min((w - gap * (n - 1)) / n, h - top), x0 = (w - n * s - gap * (n - 1)) / 2, cell = s / spec.side;
  spec.grids.forEach(([name, px], k) => {
    const x = x0 + k * (s + gap);
    if (!spec.bare) { g.fillStyle = css('--soft'); g.font = '14px ' + css('--font'); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(name, x, 0); }
    g.fillStyle = css('--off'); g.fillRect(x, top, s, s); g.fillStyle = css('--s1');
    px.forEach((v, i) => { if (v > 0) { g.globalAlpha = Math.min(1, v); const a = Math.round(x + (i % spec.side) * cell), b = Math.round(top + Math.floor(i / spec.side) * cell); g.fillRect(a, b, Math.round(x + (i % spec.side + 1) * cell) - a, Math.round(top + (Math.floor(i / spec.side) + 1) * cell) - b); } }); g.globalAlpha = 1;
  });
}
export function drawPlot(cv, spec, h) {
  const [g, w] = prep(cv, h); if (!w) return null;
  if (spec.grids) { drawGrids(g, w, h, spec); return null; }
  const bare = spec.bare, L = bare ? 2 : 46, R = bare ? 2 : 10, T = bare ? 4 : 10, B = bare ? 4 : 42;
  const [x0, x1] = spec.xr, [y0, y1] = spec.yr, X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => T + (y1 - v) / (y1 - y0) * (h - T - B);
  g.font = '13px ' + css('--font');
  const bands = [...(spec.bands || []), ...(spec.band ? [spec.band] : [])]; g.fillStyle = css('--band');
  for (const [a, b] of bands) g.fillRect(X(a), T, X(b) - X(a), h - T - B);
  for (const [a, , name] of bands) { // labels last, so that no later band covers them
    if (name) { g.fillStyle = css('--soft'); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(name, X(a) + 6, T + 16); }
  }
  if (!bare) {
    g.lineWidth = 1; g.textBaseline = 'middle';
    if (!spec.noY) for (const v of niceTicks(y0, y1, h < 180 ? 3 : 4)) { g.strokeStyle = css('--grid'); g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(w - R, Y(v)); g.stroke(); g.fillStyle = css('--soft'); g.textAlign = 'right'; g.fillText(label(v), L - 7, Y(v)); }
    g.textBaseline = 'top'; g.fillStyle = css('--soft');
    for (const v of niceTicks(x0, x1, w < 420 ? 4 : 7)) { g.textAlign = X(v) > w - 24 ? 'right' : 'center'; g.fillText(label(v), Math.min(X(v), w - 1), h - B + 6); }
    g.textAlign = 'center'; g.fillText(spec.x, L + (w - L - R) / 2, h - 17);
  }
  g.save(); g.beginPath(); g.rect(L, T - 3, w - L - R, h - T - B + 6); g.clip();
  for (const hl of [spec.hline, spec.hline2]) if (hl) {
    g.strokeStyle = css('--soft'); g.lineWidth = 1; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(L, Y(hl[0])); g.lineTo(w - R, Y(hl[0])); g.stroke(); g.setLineDash([]);
    if (hl[1]) { g.fillStyle = css('--soft'); g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(hl[1], w - R - 4, Y(hl[0]) - (Y(hl[0]) < T + 16 ? -18 : 3)); }
  }
  for (const s of spec.series) {
    const col = css(COLORS[s.c]); g.strokeStyle = g.fillStyle = col; g.lineWidth = s.thin ? 1 : 2; g.lineJoin = 'round'; g.setLineDash(s.dash ? [6, 5] : []);
    if (s.bars) { const bw = X(x0 + s.bars) - X(x0); s.y.forEach((v, i) => { if (v) { const hh = Math.abs(Y(0) - Y(v)), r = Math.min(4, bw / 3, hh); g.beginPath(); g.roundRect(X(s.x[i] - s.bars / 2) + 1, Math.min(Y(v), Y(0)), Math.max(1, bw - 2), hh, v > 0 ? [r, r, 0, 0] : [0, 0, r, r]); g.fill(); } }); }
    else if (s.points) { const q = bare ? 2 : w < 500 ? 2 : 2.6; s.x.forEach((v, i) => g.fillRect(X(v), Y(s.y[i] + 1), q, q)); }
    else if (s.lines) { g.globalAlpha = .75; g.lineWidth = 1.4; for (const p of s.lines) { g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.stroke(); } g.globalAlpha = 1; }
    else {
      g.beginPath(); s.x.forEach((v, i) => i ? g.lineTo(X(v), Y(s.y[i])) : g.moveTo(X(v), Y(s.y[i]))); g.stroke();
      if (s.area) { g.lineTo(X(s.x[s.x.length - 1]), Y(0)); g.lineTo(X(s.x[0]), Y(0)); g.closePath(); g.globalAlpha = .22; g.fill(); g.globalAlpha = 1; }
    }
  }
  g.setLineDash([]);
  if (spec.ticks) { g.strokeStyle = css('--s1'); g.lineWidth = 2; for (const v of spec.ticks) { g.beginPath(); g.moveTo(X(v), Y(y0 + (y1 - y0) * .62)); g.lineTo(X(v), Y(y0 + (y1 - y0) * .94)); g.stroke(); } }
  for (const [a, b, solid, name] of spec.dots || []) {
    g.beginPath(); g.arc(X(a), Y(b), 6, 0, 7); g.fillStyle = solid ? css('--ink') : css('--bg'); g.fill(); g.strokeStyle = solid ? css('--bg') : css('--ink'); g.lineWidth = 2; g.stroke();
    if (name) { const right = X(a) > w * .7; g.fillStyle = css('--ink'); g.textAlign = right ? 'right' : 'left'; g.textBaseline = 'bottom'; g.fillText(name, X(a) + (right ? -11 : 11), Y(b) - 5); }
  }
  g.restore();
  return { X, Y, invX: p => x0 + (p - L) / (w - L - R) * (x1 - x0), invY: p => y1 - (p - T) / (h - T - B) * (y1 - y0), L, R, T, B, w, h };
}
export function toCSV(spec) {
  if (spec.grids) return 'panel,row,column,state\n' + spec.grids.flatMap(([n, p]) => p.map((v, i) => `${n},${Math.floor(i / spec.side)},${i % spec.side},${v}`)).join('\n');
  const q = s => `"${s.replace(/"/g, '""')}"`, rows = ['series,x,y'], r = v => +v.toPrecision(6);
  for (const s of spec.series) if (s.lines) s.lines.forEach((p, k) => p.forEach(([a, b]) => rows.push(`${q(s.name + ' ' + (k + 1))},${r(a)},${r(b)}`))); else s.x.forEach((v, i) => rows.push(`${q(s.name)},${r(v)},${r(s.y[i])}`));
  return rows.join('\n');
}
// Value of every line at the pointer, as [name, colour, value]
export function valuesAt(spec, x) {
  return spec.series.filter(s => s.x && !s.points && !s.path && s.x.length).map(s => { let lo = 0, hi = s.x.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.x[m] < x) lo = m; else hi = m; } const i = Math.abs(s.x[lo] - x) < Math.abs(s.x[hi] - x) ? lo : hi, gap = s.bars || (s.x[s.x.length - 1] - s.x[0]) / s.x.length * 3; return Math.abs(s.x[i] - x) > gap ? null : [s.name, s.c, label(s.y[i])]; }).filter(Boolean);
}
export const fmt = label;
