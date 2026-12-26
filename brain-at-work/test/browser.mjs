// Opens the built page in a real browser and checks what the plan asks for: it works at three widths, nothing throws,
// lesioning changes the behaviour, and the same moment drawn twice gives the same picture.
import { createRequire } from 'node:module';
const { chromium } = createRequire('/opt/node-tools/x.js')('playwright'); // the harness keeps Playwright and its browser here
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname } from 'node:path';
const root = new URL('../site/', import.meta.url).pathname, shots = process.env.SHOTS || '/tmp/claude-0/s/007917765567/scratchpad/shots';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer(async (q, r) => { try { const p = join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    const b = await readFile(p); r.writeHead(200, { 'content-type': TYPES[extname(p)] || 'application/octet-stream', 'content-length': b.length }); r.end(b); }
  catch { r.writeHead(404); r.end('no'); } });
await new Promise(ok => server.listen(0, ok));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch(), fails = [], note = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}`); if (!ok) fails.push(what); };
for (const [w, h, name] of [[1280, 900, 'wide'], [760, 900, 'medium'], [400, 820, 'narrow']]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: name === 'narrow' ? 2 : 1 });
  if (name === 'medium') await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); // a browser with no working 3D
  const errs = []; page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); page.on('pageerror', e => errs.push(String(e)));
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForSelector('#load', { state: 'detached', timeout: 60000 });
  await page.waitForTimeout(1200);
  const real = () => errs.filter(e => !(name === 'medium' && /WebGL/i.test(e))); // with 3D switched off, three.js says so once; that is the point of the test
  note(real().length === 0, `${name}: no errors on load${real().length ? ': ' + real().slice(0, 3).join(' | ') : ''}`);
  if (name === 'medium') { const ok = await page.evaluate(() => !!document.getElementById('outcome')?.textContent && !!document.querySelector('#chartbox svg'));
    note(ok, 'with no working 3D the page still runs its tasks and draws its figures'); }
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  note(over <= 1, `${name}: no sideways scroll (${over}px over)`);
  // a control counts as a large enough target if it, or the label wrapped around it, is tall enough; links inside prose are exempt
  const small = await page.evaluate(() => [...document.querySelectorAll('button,input,select,a')].filter(e => {
    const r = e.getBoundingClientRect(), lab = e.closest('label'), t = Math.max(r.height, lab ? lab.getBoundingClientRect().height : 0);
    return r.width > 0 && r.height > 0 && t < 38 && !e.closest('.views') && !e.closest('p, li, footer'); }).map(e => e.tagName + ':' + (e.textContent || e.id || e.type).slice(0, 18)));
  note(small.length === 0, `${name}: every control is a large enough target${small.length ? ': ' + small.slice(0, 4).join(', ') : ''}`);
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage: name === 'narrow' });
  if (name === 'wide') {
    // every task opens, and its own figure appears
    for (const id of await page.$$eval('#tasks button', bs => bs.map(b => b.dataset.id))) {
      await page.click(`#tasks button[data-id="${id}"]`); await page.waitForTimeout(id === 'vision' || id === 'meaning' ? 3500 : 400);
      const got = await page.evaluate(() => ({ out: document.getElementById('outcome')?.textContent || '', svg: !!document.querySelector('#chartbox svg'), cap: document.getElementById('caption').textContent }));
      note(got.out.length > 10 && got.svg && got.cap.length > 20, `${id}: opens with an outcome, a figure and a caption`);
      note(real().length === 0, `${id}: nothing thrown${real().length ? ': ' + real().slice(0, 2).join(' | ') : ''}`);
      await page.screenshot({ path: `${shots}/task-${id}.png` });
    }
    // lesioning changes the behaviour
    await page.click('#tasks button[data-id="sequence"]'); await page.waitForTimeout(300);
    const before = await page.$eval('#outcome', e => e.textContent);
    await page.click('#panel button[data-les="snc"]'); await page.waitForTimeout(500);
    const after = await page.$eval('#outcome', e => e.textContent);
    note(before !== after, `lesioning the substantia nigra changes the outcome`);
    note(/no movement|0 of|none/i.test(after), `and the new outcome says the movement is gone: "${after.slice(0, 60)}"`);
    await page.click('#panel button[data-les="snc"]'); await page.waitForTimeout(400);
    note(await page.$eval('#outcome', e => e.textContent) === before, 'restoring it brings the old behaviour back');
    // the same moment, drawn twice, is the same picture
    await page.evaluate(() => { document.getElementById('scrub').value = 600; document.getElementById('scrub').dispatchEvent(new Event('input')); });
    await page.waitForTimeout(500); const a = await page.locator('.stage').screenshot();
    await page.evaluate(() => { document.getElementById('scrub').value = 200; document.getElementById('scrub').dispatchEvent(new Event('input')); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { document.getElementById('scrub').value = 600; document.getElementById('scrub').dispatchEvent(new Event('input')); });
    await page.waitForTimeout(500); const b = await page.locator('.stage').screenshot();
    note(Buffer.compare(a, b) === 0, 'scrubbing away and back draws the same moment exactly');
    // a partial lesion sits between healthy and complete
    await page.click('#tasks button[data-id="reach"]'); await page.waitForTimeout(500);
    const full = await page.$eval('#outcome', e => e.textContent);
    await page.click('#panel button[data-les="cbx"]'); await page.waitForTimeout(500);
    const gone = await page.$eval('#outcome', e => e.textContent);
    await page.evaluate(() => { const r = document.querySelector('[data-sev="cbx"]'); r.value = 40; r.dispatchEvent(new Event('input')); });
    await page.waitForTimeout(500);
    const part = await page.$eval('#outcome', e => e.textContent);
    note(full !== gone && part !== gone, `a partial cerebellar lesion differs from a complete one: "${part.slice(0, 48)}"`);
    // "Undo every lesion" puts the brain back exactly
    await page.click('#panel button[data-les="cbx"]'); await page.click('#panel button[data-les="io"]');
    await page.waitForTimeout(400);
    await page.click('#heal'); await page.waitForTimeout(600);
    const healed = await page.$eval('#outcome', e => e.textContent);
    note(healed === full, 'undoing every lesion restores the original behaviour');
    // how fast it redraws
    const fps = await page.evaluate(() => new Promise(ok => { let n = 0; const t0 = performance.now();
      const tick = () => { n++; if (performance.now() - t0 > 1000) ok(n); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); }));
    note(fps > 24, `redraws at ${fps} frames a second while playing`);
  }
  await page.close();
}
await browser.close(); server.close();
console.log(fails.length ? `\n${fails.length} checks failed` : '\nall browser checks passed');
process.exit(fails.length ? 1 : 0);
