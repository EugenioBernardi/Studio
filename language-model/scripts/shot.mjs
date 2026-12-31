// Loads dist/index.html at 1300 and 420 px, light and dark. Fails on any console
// error, horizontal page overflow, text under 14 px at desktop width, or a plate
// label that touches a node or another label. Usage: node scripts/shot.mjs [outdir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = new URL('../dist/index.html', import.meta.url).href, dir = process.argv[2] || fileURLToPath(new URL('../shots', import.meta.url));
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch(), fails = [];
const audit = () => {
  const box = e => e.getBoundingClientRect(), hit = (a, b, p = 0) => a.left < b.right - p && b.left < a.right - p && a.top < b.bottom - p && b.top < a.bottom - p, out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push(`page overflows: ${document.documentElement.scrollWidth} > ${innerWidth}`);
  const nodes = [...document.querySelectorAll('.node')], lab = nodes.map(n => ({ id: n.dataset.id, l: box(n.querySelector('.label')), d: box(n.querySelector('.disc')) }));
  for (const a of lab) for (const b of lab) { if (hit(a.l, b.d, 1)) out.push(`label ${a.id} touches node ${b.id}`); if (a.id < b.id && hit(a.l, b.l, 2)) out.push(`labels ${a.id} and ${b.id} overlap`); if (a.id < b.id && hit(a.d, b.d)) out.push(`nodes ${a.id} and ${b.id} overlap`); }
  if (innerWidth > 1000) for (const e of document.querySelectorAll('body *')) if (!e.children.length && e.textContent.trim() && !['SCRIPT', 'STYLE', 'TITLE', 'title'].includes(e.tagName) && !e.closest('sub,sup') && parseFloat(getComputedStyle(e).fontSize) < 14) out.push(`small text: ${e.textContent.slice(0, 40)}`);
  if (/NaN|undefined/.test(document.querySelector('main').innerHTML)) out.push('NaN or undefined in the page');
  return out;
};
await Promise.all([1300, 420].flatMap(width => ['light', 'dark'].map(async colorScheme => {
  const name = `${width}-${colorScheme}`, page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme }), say = m => fails.push(`${name}: ${m}`);
  page.on('console', m => { if (m.type() === 'error') say(`console: ${m.text()} ${m.location().url}`); });
  page.on('pageerror', e => say(`page error: ${e.message}`));
  await page.goto(url, { waitUntil: 'load' }); await page.evaluate(() => document.fonts.ready);
  const look = async when => (await page.evaluate(audit)).forEach(m => say(`${when}: ${m}`));
  await look('start'); await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
  // Exercise every control once
  for (const task of await page.$$eval('#task option', o => o.map(x => x.value))) {
    await page.selectOption('#task', task);
    for (const s of await page.$$eval('#stim option', o => o.map(x => x.value))) { await page.selectOption('#stim', s); await look(`${task}/${s}`); }
  }
  for (const p of await page.$$eval('#presets button', o => o.map(x => x.dataset.p))) { await page.selectOption('#preset', p); await look(`preset ${p}`); }
  await page.selectOption('#task', 'repetition'); await page.selectOption('#preset', 'conduction'); await page.fill('#scrub', '560');
  await page.locator('#plate-section').screenshot({ path: `${dir}/${name}-lesion.png` });
  await page.click('#play'); await page.waitForTimeout(300); await page.click('#play');
  await page.click('#mode [data-m=lesion]'); await page.locator('.clear').first().click();
  const cls = () => page.$eval('.node[data-id=ifgop]', e => e.classList.contains('full') ? 'full' : e.classList.contains('part') ? 'half' : 'none'), seen = [];
  for (let i = 0; i < 3; i++) { await page.$eval('.node[data-id=ifgop]', e => e.dispatchEvent(new MouseEvent('click', { bubbles: true }))); seen.push(await cls()); }
  if (seen.join() !== 'full,half,none') say(`lesion cycle was ${seen}`);
  for (const b of ['#divaPresets button', '#oscPresets button']) for (const h of await page.$$(b)) await h.click();
  await page.fill('#d-size', '200'); await page.fill('#o-rate', '7'); await look('labs');
  await page.close();
})));
await browser.close();
if (fails.length) { console.error([...new Set(fails)].join('\n')); process.exit(1); }
console.log(`ok, screenshots in ${dir}`);
