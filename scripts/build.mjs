import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const path = (file) => new URL(file, root);
const manifest = JSON.parse(await readFile(path('manifest.json'), 'utf8'));
const packageInfo = JSON.parse(await readFile(path('package.json'), 'utf8'));
if (manifest.version !== packageInfo.version) throw new Error('Manifest and package versions must match.');

await rm(path('dist/'), { recursive: true, force: true });
await mkdir(path('dist/'), { recursive: true });
await Promise.all([
  build({
    absWorkingDir: root.pathname,
    entryPoints: { content: 'src/content.js', background: 'src/background.js' },
    bundle: true,
    format: 'iife',
    target: 'chrome119',
    loader: { '.css': 'text' },
    outdir: 'dist',
  }),
  cp(path('manifest.json'), path('dist/manifest.json')),
  cp(path('icons/'), path('dist/icons/'), { recursive: true }),
]);
