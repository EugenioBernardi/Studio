// Concatenates src/ and refs/ into one self-contained page: dist/index.html
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('..', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');
const parts = [
  read('src/model.js'),
  `const ANATOMY = ${json(JSON.parse(read('src/anatomy.json')))};`,
  `const REFS = ${json(JSON.parse(read('refs/refs.json')).refs)};`,
  read('src/ui.js'),
];
if (parts.some(p => p.includes('</script'))) throw new Error('a source contains </script');
const page = read('src/page.html');
if (!page.includes('<!--SCRIPTS-->')) throw new Error('page.html has no <!--SCRIPTS--> marker');
const html = page.replace('<!--SCRIPTS-->', () => `<script>\n${parts.join('\n')}\n</script>`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/index.html', root), html);
console.log(`dist/index.html ${(html.length / 1024).toFixed(0)} KB`);
