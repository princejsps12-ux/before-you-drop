/*
 * npm run build      makes dist/, for the demo on this computer.
 * npm run release    makes release/before-you-drop-extension.zip, for the live demo.
 * Each one runs on that single site and nowhere else.
 */
import { execFileSync } from 'node:child_process';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { build } from 'esbuild';

const live = process.argv.includes('--live');
const site = live ? 'https://before-you-drop.vercel.app' : 'http://localhost:3000';
const here = import.meta.dirname;
const out = path.join(here, live ? 'release/files' : 'dist');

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
for (const script of manifest.content_scripts) script.matches = [`${site}/*`];
await writeFile(path.join(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
await cp(path.join(here, 'icons'), path.join(out, 'icons'), { recursive: true });
if (live) {
  const zip = path.join(here, 'release/before-you-drop-extension.zip');
  await rm(zip, { force: true });
  // The files sit at the top of the zip, so the unzipped folder can be loaded as it is.
  execFileSync('zip', ['-qrX', zip, '.'], { cwd: out });
}
console.log(`Built ${path.relative(process.cwd(), out)} for ${site}`);
