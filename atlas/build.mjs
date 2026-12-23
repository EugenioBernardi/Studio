// Joins the models, content and page code into one readable, self-contained file: dist/index.html
import { readFileSync as read, writeFileSync, mkdirSync } from 'node:fs';
import { Script } from 'node:vm';
import katex from 'katex';
import { MODELS } from './src/content.js';

const at = p => new URL(p, import.meta.url), ids = Object.keys(MODELS);
const files = ['models/rng.js', ...ids.map(id => `models/${id}.js`), 'src/content.js', 'src/levels.js', 'src/plot.js'];
const strip = s => s.replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
const data = v => JSON.stringify(v, null, 1).replace(/</g, '\\u003c');
const EQ = Object.fromEntries(ids.map(id => [id, MODELS[id].eq.map(([tex]) => katex.renderToString(tex, { output: 'mathml', displayMode: true, throwOnError: true }))]));
const RMD = Object.fromEntries(ids.map(id => [id, read(at(`companions/${id}.Rmd`), 'utf8')]));
const js = `{\n'use strict';\n${files.map(f => `// ---- ${f} ----\n${strip(read(at(f), 'utf8'))}`).join('\n')}
// ---- equations (rendered from TeX) and R Markdown companions ----
const EQ = ${data(EQ)};\nconst RMD = ${data(RMD)};
// ---- src/app.js ----\n${read(at('src/app.js'), 'utf8')}}\n`;
new Script(js); // stops the build on a syntax error or a clashing name
if (/<\/script/i.test(js)) throw new Error('A closing script tag would end the page early');
mkdirSync(at('dist'), { recursive: true });
const html = read(at('src/page.html'), 'utf8').replace('/*BUNDLE*/', () => js);
writeFileSync(at('dist/index.html'), html);
console.log(`dist/index.html, ${(html.length / 1024).toFixed(0)} KB, ${ids.length} models`);
