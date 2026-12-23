// Drives the built page in Chromium: node test/browser.mjs (needs Playwright)
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire('/')('playwright');
const url = new URL('../dist/index.html', import.meta.url).href, b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(), errors = [];
p.on('pageerror', e => errors.push(e.message)); await p.route(/^https?:/, r => r.abort());
const text = s => p.locator(s).innerText(), has = async (s, t) => assert.ok((await text(s)).includes(t), `${s}: expected "${t}", got "${await text(s)}"`);
const pixels = () => p.evaluate(() => { const c = document.querySelector('#charts canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let col = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 60) col++; return col; });
await p.goto(url); assert.equal(await p.locator('a.tile').count(), 8); assert.equal(await p.locator('.plan').count(), 8);
await p.click('a[href="#hodgkin-huxley"]'); await p.waitForTimeout(200); await has('h1', 'Hodgkin'); assert.ok(await pixels() > 200, 'charts are drawn in colour');
await p.click('text=Depolarisation block'); await p.waitForTimeout(200); await has('#say', 'depolarisation block');
await p.focus('#s-I'); await p.keyboard.press('Home'); await p.waitForTimeout(200); await has('#say', 'no full spike'); await has('#o-I', '0');
await p.hover('#charts canvas >> nth=0', { position: { x: 300, y: 100 } }); assert.ok(await p.locator('.tip').first().isVisible()); await has('.tip >> nth=0', 'V:');
await p.click('.csv >> nth=0'); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /^series,x,y\n"V",0,-65/);
await p.click('#copy-rmd'); assert.match(await p.evaluate(() => navigator.clipboard.readText()), /^---\ntitle: "Hodgkin-Huxley/);
await p.click('.cite >> nth=0'); assert.match(p.url(), /#hodgkin-huxley$/);
await p.click('.links a >> nth=0'); await p.waitForTimeout(200); await has('h1', 'FitzHugh');
await p.click('text=Single spike'); await p.waitForTimeout(100); await has('#say', 'one full loop'); await p.click('text=Failed spike'); await p.waitForTimeout(100); await has('#say', 'without a spike');
await p.click('text=Block'); await p.waitForTimeout(100); await has('#say', 'This is block');
await p.click('#charts canvas >> nth=0', { position: { x: 600, y: 60 } }); await p.waitForTimeout(100); assert.notEqual(await text('#o-v0'), '\u22121.20');
await p.goBack(); await p.waitForTimeout(200); await has('h1', 'Hodgkin'); await has('#o-I', '0');
for (const h of ['nonsense', 'constructor', 'map', 'neural-mass']) { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(100); await has('h1', 'Atlas'); }
await p.evaluate(() => { location.hash = 'epileptor'; }); await p.waitForTimeout(400);
const shade = () => p.evaluate(() => document.querySelector('#charts canvas').toDataURL());
const day = await shade(); await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await p.waitForTimeout(300); assert.ok(await shade() !== day, 'charts follow the theme');
assert.deepEqual(errors, []); await b.close(); console.log('Browser check passed.');
