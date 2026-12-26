// Assembles site/ : the page, its modules, the packed atlas and three.js. No bundler.
// The three simulators copied from the other branch are written for Node, so they are wrapped in the module scope they expect.
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
const root = new URL('.', import.meta.url).pathname, out = join(root, 'site');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
const put = (to, text) => { mkdirSync(dirname(join(out, to)), { recursive: true }); writeFileSync(join(out, to), text); };
put('index.html', readFileSync(join(root, 'src/page.html'), 'utf8'));
const walk = (dir, pre = '') => readdirSync(join(root, dir)).flatMap(f => { const p = join(root, dir, f);
  return statSync(p).isDirectory() ? walk(join(dir, f), pre + f + '/') : [[join(dir, f), pre + f]]; });
for (const [from, rel] of walk('src')) { if (rel === 'page.html') continue; put('src/' + rel, readFileSync(join(root, from), 'utf8')); }
for (const [from, rel] of walk('models')) { if (!rel.endsWith('.js')) continue;
  const text = readFileSync(join(root, from), 'utf8');
  put('models/' + rel, rel.startsWith('from-simulators/')
    ? `// Wrapped for the browser: the original is written for Node and is otherwise unchanged.\nconst __m = { exports: {} }, module = __m, exports = __m.exports;\n${text}\nexport default __m.exports;\n`
    : text); }
cpSync(join(root, 'vendor'), join(out, 'vendor'), { recursive: true });
cpSync(join(root, 'data/brain.json'), join(out, 'data/brain.json'), { recursive: false, force: true, mkdir: true });
const size = p => (statSync(p).size / 1e6).toFixed(2);
console.log(`site/ built: index.html, ${walk('src').length - 1} modules, ${walk('models').filter(([, r]) => r.endsWith('.js')).length} model files, atlas ${size(join(out, 'data/brain.json'))} MB`);
