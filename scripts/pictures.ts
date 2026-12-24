/*
 * Takes the share image and the README pictures from the real site, so their numbers come from the
 * engine. Needs ffmpeg and a running site:   node scripts/pictures.ts http://localhost:3000
 */
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:3000';
const root = path.join(import.meta.dirname, '..');
const app = path.join(root, 'apps/web/src/app');
const images = path.join(root, 'docs/images');

const SHARE_CSS = `
  main > section:not(.hero), .foot, .hero .lead, .hero .row { display: none; }
  .wrap { width: 1072px; }
  .product { padding-top: 40px; } .brand { font-size: 34px; gap: 16px; } .mark { width: 44px; height: 44px; }
  main { padding-top: 26px; } .hero:not(.single) { grid-template-columns: 1fr; gap: 34px; padding: 0; }
  .hero h1 { font-size: 88px; max-width: none; }
  .ticket { max-width: none; padding: 26px 34px; gap: 12px; } .ticket p:not(.small) { font-size: 30px; } .ticket strong { font-size: 60px; }
  .ticket .gain { padding-top: 16px; } .ticket .small { font-size: 20px; }`;

const browser = await chromium.launch();

const share = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
await share.goto(site);
await share.addStyleTag({ content: SHARE_CSS });
await share.screenshot({ path: path.join(app, 'opengraph-image.png') });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
// Phones round the corners themselves, so the big icon has none.
const svg = (await readFile(path.join(app, 'icon.svg'), 'utf8')).replace('rx="7"', 'rx="0"');
await icon.setContent(`<style>body { margin: 0 } svg { display: block }</style>${svg}`);
await icon.screenshot({ path: path.join(app, 'apple-icon.png') });

// The story, one frame for each step. The number is how long it stays, in seconds.
const frames = await mkdtemp(path.join(tmpdir(), 'story-'));
const story = await browser.newPage({ viewport: { width: 1000, height: 820 }, colorScheme: 'light' });
const list: string[] = [];
const frame = async (seconds: number): Promise<void> => {
  const file = path.join(frames, `${list.length}.png`);
  await story.screenshot({ path: file });
  list.push('-loop', '1', '-t', String(seconds), '-i', file);
};
const next = (): Promise<void> => story.locator('.guide button.signal').click();
await story.goto(site);
await frame(2.5);
await story.goto(`${site}/story`);
await frame(3);
await next();
await frame(2);
await next();
await story.getByText('If borrowed').waitFor();
await frame(5);
await story.screenshot({ path: path.join(images, 'panel.png') });
await next();
await frame(5);
await next();
await story.getByText('Step 5 of 5').waitFor();
await frame(4);
await browser.close();

const inputs = list.filter((word) => word === '-i').length;
execFileSync('ffmpeg', [
  '-v', 'error', '-y', ...list,
  '-filter_complex', `concat=n=${inputs}:v=1:a=0,fps=2,scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none`,
  path.join(images, 'story.gif'),
]);
await rm(frames, { recursive: true });
console.log('Saved the share image, the icon, panel.png and story.gif');
