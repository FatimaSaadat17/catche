import { mkdir, readFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const { version } = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
const artifacts = new URL('artifacts/', root);
const archive = new URL(`catche-${version}.zip`, artifacts);
await mkdir(artifacts, { recursive: true });
await rm(archive, { force: true });
execFileSync('zip', ['-qr', fileURLToPath(archive), 'manifest.json', 'content.js', 'background.js', 'icons'], {
  cwd: new URL('dist/', root),
});
console.log(fileURLToPath(archive));
