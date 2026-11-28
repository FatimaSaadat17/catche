import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import postcss from 'postcss';
import tailwind from '@tailwindcss/postcss';

const root = new URL('../', import.meta.url);
const ui = new URL('chatgpt/ui/', root);
const output = new URL('chatgpt/dist/', root);
const entryCss = new URL('index.css', ui);
const [original, font, bundle] = await Promise.all([
  readFile(entryCss, 'utf8'),
  readFile(new URL('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', root)),
  build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: ['chatgpt/ui/main.tsx'],
    bundle: true,
    jsx: 'automatic',
    loader: { '.css': 'text' },
    platform: 'browser',
    format: 'iife',
    legalComments: 'inline',
    target: 'chrome119',
    minify: true,
    write: false,
  }),
]);

const styling = await postcss([tailwind({ base: fileURLToPath(ui), optimize: true })]).process(original, {
  from: fileURLToPath(entryCss),
});
const fontFace = `@font-face{font-family:Inter;font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${font.toString('base64')}) format('woff2')}`;
const script = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
await mkdir(output, { recursive: true });
await writeFile(new URL('catche.html', output), `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Catche</title>
    <style>${fontFace}\n${styling.css}</style>
  </head>
  <body>
    <div id="root"></div>
    <script type="module">${script}</script>
  </body>
</html>`);
