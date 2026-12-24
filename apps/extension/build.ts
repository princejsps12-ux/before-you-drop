/*
 * Builds the extension into dist/. By default it runs on the local demo portal only.
 * PORTAL_ORIGIN=https://demo.example npm run build   makes one for a hosted copy of the demo.
 */
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const here = import.meta.dirname;
const out = path.join(here, 'dist');

const origin = new URL(process.env['PORTAL_ORIGIN'] ?? 'http://localhost:3000');
if (origin.pathname !== '/' || !(origin.protocol === 'https:' || origin.hostname === 'localhost')) {
  throw new Error('PORTAL_ORIGIN must be one https address, or localhost.');
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await build({
  entryPoints: [path.join(here, 'src/content.ts')],
  outfile: path.join(out, 'content.js'),
  bundle: true,
  format: 'iife',
  target: 'chrome120',
  // Readable on purpose, so anyone can check what the extension does.
  minify: false,
});

const manifest = JSON.parse(await readFile(path.join(here, 'manifest.json'), 'utf8')) as { content_scripts: { matches: string[] }[] };
for (const script of manifest.content_scripts) script.matches = [`${origin.origin}/*`];
await writeFile(path.join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
await cp(path.join(here, 'icons'), path.join(out, 'icons'), { recursive: true });
console.log(`Built ${path.relative(process.cwd(), out)} for ${origin.origin}`);
