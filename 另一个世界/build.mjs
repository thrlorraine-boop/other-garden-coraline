import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';

const root = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const threeRoot = path.resolve(path.dirname(require.resolve('three')), '..');
const result = await build({
  entryPoints: [path.join(root, 'src/main.js')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
  legalComments: 'inline'
});

const [page, css, threeLicense] = await Promise.all([
  readFile(path.join(root, 'src/page.html'), 'utf8'),
  readFile(path.join(root, 'src/style.css'), 'utf8'),
  readFile(path.join(threeRoot, 'LICENSE'), 'utf8')
]);

const bookFonts = [
  ['IM Fell English', 'im-fell-english-latin-400-normal.woff2', 400],
  ['Alegreya', 'alegreya-latin-400-normal.woff2', 400],
  ['Alegreya', 'alegreya-latin-600-normal.woff2', 600],
  ['LXGW WenKai', 'lxgw-wenkai-ui.woff2', 400]
];

const fontStyle = (await Promise.all(
  bookFonts.map(async ([family, file, weight]) =>
    `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${(await readFile(path.join(root, 'vendor/fonts', file))).toString('base64')}) format('woff2');font-weight:${weight};font-style:normal;font-display:swap}`
  )
)).join('\n');

const html = page
  .replace('/* APP_STYLE */', () => fontStyle + '\n' + css)
  .replace('/* APP_SCRIPT */', () => result.outputFiles[0].text.replaceAll('</script', '<\\/script'));

await writeFile(path.join(root, 'index.html'), html);

const bookLicenses = await Promise.all(
  ['im-fell-english', 'alegreya', 'lxgw-wenkai'].map(async name =>
    `${name}\n${await readFile(path.join(root, 'vendor/fonts', name + '-LICENSE.txt'), 'utf8')}`
  )
);

await writeFile(
  path.join(root, 'THIRD_PARTY_NOTICES.txt'),
  `Three.js (including addons)\n${threeLicense}\n${bookLicenses.join('\n')}\n`
);

console.log(`Built 另一个世界/index.html (${Math.round(Buffer.byteLength(html) / 1024)} KB). Fully offline.`);
