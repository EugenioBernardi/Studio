// Film a task. The page already draws any moment of a run exactly, and a run is a pure function of the task and the state
// of the brain, so filming is stepping time and taking the picture: no second renderer, nothing to keep in step by hand.
//
//   node build/film.mjs                        the first film, to out/
//   node build/film.mjs --task reach --out x   another task
//
// Needs site/ built (node build.mjs) and ffmpeg on the path.
import { createRequire } from 'module';
import { createServer } from 'http';
import { readFile, mkdir, rm, writeFile } from 'fs/promises';
import { join, extname, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
const require = createRequire('/opt/node-tools/x.js');
const { chromium } = require('playwright');
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..'), SITE = join(ROOT, 'site');
const W = 1920, H = 1080, FPS = 30;

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const TASK = arg('task', 'sequence');
const OUT = join(ROOT, arg('out', 'out'));

// The shot list. Each shot is a stretch of frames with one state of the brain; `card` is held over the picture.
// A film of another task needs only another entry here.
const FILMS = {
  sequence: {
    name: 'Releasing a movement sequence',
    shots: [
      { card: ['The brain at work', 'Eight tasks on one brain. This is the first: releasing a sequence of five key presses.'], hold: 2.6, at: 0 },
      { label: 'A healthy brain', play: true },
      { card: ['Five of five', 'The pallidum lifts its brake one key at a time, and the thalamus lets each press go.'], hold: 2.4, at: 'end' },
      { card: ['Take away the dopamine cells', 'Nothing else changes. The same model runs again with the substantia nigra pars compacta gone.'], hold: 2.8, at: 0, label: 'Substantia nigra pars compacta removed', set: { lesion: ['snc', 1] } },
      { label: 'Substantia nigra pars compacta removed', play: true },
      { card: ['Nothing is released', 'The brake never lifts. The plan is intact; the gate is shut.'], hold: 3.2, at: 'end' }] },
  reach: {
    name: 'Correcting a reach in flight',
    shots: [
      { card: ['The brain at work', 'A reach, corrected in flight by the cerebellum, then adapted to a prism.'], hold: 2.6, at: 0 },
      { label: 'A healthy brain', play: true },
      { card: ['Smooth, and adapted', 'The forward model cancels the delay; climbing fibres teach the error away.'], hold: 2.4, at: 'end' },
      { card: ['Take away the inferior olive', 'The error signal never arrives. The reach stays smooth, and nothing is learned.'], hold: 2.8, at: 0, label: 'Inferior olive removed', set: { lesion: ['io', 1] } },
      { label: 'Inferior olive removed', play: true },
      { card: ['Smooth, and never corrected', 'Adaptation is gone while the movement itself is untouched.'], hold: 3.2, at: 'end' }] },
  threat: {
    name: 'Learning a threat, then learning safety',
    shots: [
      { card: ['The brain at work', 'A tone predicts a shock, then stops. The threat memory does not go away.'], hold: 2.6, at: 0 },
      { label: 'A healthy brain', play: true },
      { card: ['Safety is a second memory', 'Extinction leaves the first one where it was, which is why the fear returns elsewhere.'], hold: 2.6, at: 'end' },
      { card: ['Take away the prefrontal cortex', 'Without it the brake on the amygdala is gone, and safety cannot be recalled.'], hold: 2.8, at: 0, label: 'Ventromedial prefrontal cortex removed', set: { lesion: ['vmpfc', 1] } },
      { label: 'Ventromedial prefrontal cortex removed', play: true },
      { card: ['Freezing does not come down', 'The safety memory is formed and cannot be used.'], hold: 3.2, at: 'end' }] } };

const CSS = `
  html,body{background:#0b0712!important;overflow:hidden!important}
  header,#tasks,#panel,#extras,#transport,.views,#hover,#load,footer,.caption{display:none!important}
  .wrap{max-width:none!important;padding:0!important;margin:0!important}
  .grid{display:block!important;gap:0!important;margin:0!important}
  .stagecol{display:block!important}
  .stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;border:0!important;border-radius:0!important;background:
    radial-gradient(ellipse 70% 60% at 50% 42%, #1a1026 0%, #0b0712 72%)!important;aspect-ratio:auto!important}
  #gl{width:100vw!important;height:100vh!important;display:block!important}
  #film{position:fixed;inset:0;pointer-events:none;font-family:'IBM Plex Sans',system-ui,sans-serif;color:#efe6f5;z-index:40}
  #film .mark{position:absolute;left:54px;top:46px;font-family:'IBM Plex Sans Condensed','IBM Plex Sans',sans-serif;
    font-size:17px;letter-spacing:.20em;text-transform:uppercase;color:#9a8aa8}
  #film .task{position:absolute;right:54px;top:44px;font-size:25px;color:#cdbfd8;text-align:right}
  #film .state{position:absolute;right:54px;top:80px;font-size:19px;color:#ff7dab;text-align:right}
  #film .bars{position:absolute;right:54px;top:150px;width:340px}
  #film .bars .row{display:grid;grid-template-columns:1fr 150px;gap:12px;align-items:center;margin-bottom:11px;font-size:18px;color:#cdbfd8}
  #film .bars .row span{text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #film .bars .t{height:9px;border-radius:5px;background:#2a1f38;overflow:hidden}
  #film .bars .t i{display:block;height:100%;background:#ff7dab;border-radius:5px}
  #film .low{position:absolute;left:54px;right:440px;bottom:58px}
  #film .low b{display:block;font-size:40px;font-weight:600;letter-spacing:-.01em;margin-bottom:10px}
  #film .low span{display:block;font-size:24px;line-height:1.45;color:#cdbfd8;max-width:1000px}
  #film .foot{position:absolute;left:54px;bottom:22px;font-size:15px;color:#7a6b88}
  #film .clock{position:absolute;right:54px;bottom:22px;font-size:15px;color:#7a6b88;font-variant-numeric:tabular-nums}
  #film .card{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;
    background:radial-gradient(ellipse 80% 70% at 50% 50%, rgba(11,7,18,.72) 0%, rgba(11,7,18,.93) 70%);text-align:center;padding:0 12vw}
  #film .card b{font-size:64px;font-weight:600;letter-spacing:-.02em;margin-bottom:22px;display:block}
  #film .card span{font-size:27px;line-height:1.5;color:#cdbfd8;max-width:1150px;display:block}
  #film .card[hidden]{display:none}`;

const OVERLAY = `<div id="film">
  <div class="mark">The brain at work</div>
  <div class="task" id="f-task"></div><div class="state" id="f-state"></div>
  <div class="bars" id="f-bars"></div>
  <div class="low"><b id="f-title"></b><span id="f-text"></span></div>
  <div class="foot">Activity is simulated by the model on this page. It has not been measured in anyone.</div>
  <div class="clock" id="f-clock"></div>
  <div class="card" id="f-card" hidden><b id="f-ct"></b><span id="f-cs"></span></div>
</div>`;

const serve = async () => { const s = createServer(async (q, r) => {
    try { const p = join(SITE, (q.url.split('?')[0].replace(/^\/+/, '')) || 'index.html'); const b = await readFile(p);
      r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css' }[extname(p)] || 'application/octet-stream' }); r.end(b); }
    catch { r.writeHead(404); r.end(); } });
  await new Promise(ok => s.listen(0, ok)); return [s, 'http://127.0.0.1:' + s.address().port + '/']; };

const run = (cmd, args) => new Promise((ok, no) => { const c = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] }); let e = '';
  c.stderr.on('data', d => { e += d; }); c.on('close', k => k === 0 ? ok() : no(new Error(cmd + ' failed:\n' + e.slice(-1800)))); });

const film = FILMS[TASK];
if (!film) { console.error(`No film for "${TASK}". Have: ${Object.keys(FILMS).join(', ')}`); process.exit(1); }

const frames = join(OUT, 'frames');
await rm(frames, { recursive: true, force: true }); await mkdir(frames, { recursive: true });
const [server, url] = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const errs = []; page.on('pageerror', e => errs.push(String(e)));
await page.goto(url + '#' + TASK, { waitUntil: 'domcontentloaded' });
await page.waitForFunction('self.__film && self.__film.ready()', null, { timeout: 90000 });
await page.addStyleTag({ content: CSS });
await page.evaluate(h => document.body.insertAdjacentHTML('beforeend', h), OVERLAY);
await page.evaluate(t => { self.__film.task(t); self.__film.wide(1.18, 16); }, TASK);
await page.waitForTimeout(700);

const dur = await page.evaluate(() => self.__film.dur());
const speed = await page.evaluate(() => self.__film.speed());
console.log(`${film.name}: the run is ${dur.toFixed(1)} s of model time, shown at ${speed}x`);

// Each frame: set the moment, redraw the overlay from the page's own numbers, turn the camera by a fixed step, shoot.
let n = 0, state = 'A healthy brain';
const shoot = async (t, card) => {
  await page.evaluate(([t, card, state, mark]) => {
    self.__film.seek(t);
    const p = self.__film.phase(), f = id => document.getElementById(id);
    f('f-task').textContent = self.__film.title(); f('f-state').textContent = state;
    f('f-title').textContent = p.title; f('f-text').textContent = p.text;
    f('f-clock').textContent = t.toFixed(2) + ' s';
    f('f-bars').innerHTML = self.__film.bars().map(b =>
      `<div class="row"><span>${b.name}</span><div class="t"><i style="width:${(b.cut >= 0.999 ? 0 : b.a * 100).toFixed(1)}%;${b.cut ? 'background:#7c8ba0' : ''}"></i></div></div>`).join('');
    const c = f('f-card'); c.hidden = !card;
    if (card) { f('f-ct').textContent = card[0]; f('f-cs').textContent = card[1]; }
    if (mark) self.__film.spin(mark);
  }, [t, card || null, state, 360 / (FPS * 48)]);      // one turn every 48 seconds: enough to feel, not enough to distract
  await page.screenshot({ path: join(frames, String(n++).padStart(5, '0') + '.png') });
};

for (const shot of film.shots) {
  if (shot.set && shot.set.lesion) await page.evaluate(l => self.__film.lesion(l[0], l[1]), shot.set.lesion);
  if (shot.label) state = shot.label;
  if (shot.play) { const N = Math.round(dur * FPS / speed);
    for (let i = 0; i <= N; i++) await shoot(i / N * dur, null);
    console.log(`  ${shot.label}: ${N + 1} frames`); }
  else { const N = Math.round(shot.hold * FPS), t = shot.at === 'end' ? dur : shot.at;
    for (let i = 0; i < N; i++) await shoot(t, shot.card);
    console.log(`  card "${shot.card[0]}": ${N} frames`); }
}
await browser.close(); server.close();
if (errs.length) { console.error('the page reported errors:\n' + errs.join('\n')); process.exit(1); }

const mp4 = join(OUT, `${TASK}.mp4`);
await run('ffmpeg', ['-y', '-framerate', String(FPS), '-i', join(frames, '%05d.png'),
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
await writeFile(join(OUT, `${TASK}.txt`), `${film.name}\n${n} frames at ${FPS} a second, ${(n / FPS).toFixed(1)} seconds\n`);
console.log(`\n${n} frames, ${(n / FPS).toFixed(1)} s -> ${mp4}`);
