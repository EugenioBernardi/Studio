// Checks every DOI in refs/refs.json against Crossref: title, first author, year
// (one year of slack for online/print), and any retraction, correction or
// expression of concern in Crossref's updated-by records.
// Usage: node scripts/verify_refs.mjs [--json report.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
const run = promisify(execFile);
const { refs } = JSON.parse(readFileSync(new URL('../refs/refs.json', import.meta.url), 'utf8'));
const norm = s => (s || '').replace(/<[^>]+>/g, ' ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const overlap = (a, b) => { const A = new Set(norm(a).split(' ')), B = new Set(norm(b).split(' ')); return [...A].filter(w => B.has(w)).length / Math.min(A.size, B.size); };
// curl, because it honours HTTPS_PROXY on every Node version
async function crossref(doi) {
  const { stdout } = await run('curl', ['-sS', '--fail', '--retry', '3', '--max-time', '40', '-A', 'refcheck/1.0', `https://api.crossref.org/works/${encodeURIComponent(doi)}`], { maxBuffer: 5e7 });
  return JSON.parse(stdout).message;
}
const report = {};
async function check(key) {
  const x = refs[key], out = { doi: x.doi, problems: [], notices: [] };
  try {
    const m = await crossref(x.doi), title = [m.title?.[0], m.subtitle?.[0]].filter(Boolean).join(' '), a = m.author?.[0];
    const years = [m['published-print'], m['published-online'], m.issued, m.published].map(d => d?.['date-parts']?.[0]?.[0]).filter(Boolean);
    out.crossref = { title, authors: (m.author || []).map(p => `${p.family || p.name} ${(p.given || '').split(/[\s.-]+/).filter(Boolean).map(w => w[0]).join('')}`.trim()), years: [...new Set(years)], journal: m['container-title']?.[0], volume: m.volume, issue: m.issue, pages: m.page || m['article-number'] };
    if (overlap(x.title, title) < .75) out.problems.push(`title: "${title}"`);
    // endsWith on the full name: Crossref files the double surname Lambon Ralph under Ralph
    if (a && !norm(`${a.given || ''} ${a.family || a.name}`).endsWith(norm(x.first))) out.problems.push(`first author: ${a.family || a.name}`);
    if (!years.some(y => Math.abs(y - x.year) <= 1)) out.problems.push(`year: ${years}`);
    out.notices = (m['updated-by'] || []).map(u => ({ type: u.type, doi: u.DOI, date: u.updated?.['date-parts']?.[0]?.join('-') }));
  } catch (e) { out.problems.push(`lookup failed: ${String(e.stderr || e.message).trim().split('\n').pop()}`); }
  report[key] = out;
}
const queue = Object.keys(refs);
await Promise.all(Array.from({ length: 5 }, async () => { while (queue.length) await check(queue.shift()); }));
let bad = 0;
for (const k of Object.keys(refs)) {
  const r = report[k];
  if (r.problems.length) bad++;
  if (r.problems.length || r.notices.length) console.log(`${r.problems.length ? 'FAIL' : 'NOTE'} ${k} ${r.doi} ${[...r.problems, ...r.notices.map(n => `${n.type} ${n.doi} ${n.date || ''}`)].join('; ')}`);
}
console.log(`${Object.keys(refs).length - bad} of ${Object.keys(refs).length} references match Crossref`);
const j = process.argv.indexOf('--json'); if (j > 0) writeFileSync(process.argv[j + 1], JSON.stringify(report, null, 1));
process.exit(bad ? 1 : 0);
