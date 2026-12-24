/*
 * Takes the six 3:2 pictures for the Devpost gallery. Five come from the live site.
 *   npm run gallery        They land in ../before-you-drop-submission/images.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Page } from '@playwright/test';
import { architecture } from './video/cards.ts';

const site = 'https://before-you-drop.vercel.app';
const out = path.join(import.meta.dirname, '../../before-you-drop-submission/images');
await mkdir(out, { recursive: true });
const browser = await chromium.launch();

async function picture(name: string, prepare: (page: Page) => Promise<void>, size = { width: 1200, height: 800 }): Promise<void> {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2, colorScheme: 'light', locale: 'en-US' });
  await prepare(page);
  await page.evaluate('document.fonts.ready');
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  await page.close();
}
/** Opens the results page and puts one part of it at the top, under the quick links. */
const results = (part: string) => async (page: Page): Promise<void> => {
  await page.goto(`${site}/students/nina/results?drop=chem`, { waitUntil: 'networkidle' });
  await page.getByText('+$1,600').waitFor();
  await page.evaluate(`document.querySelector(${JSON.stringify(part)}).scrollIntoView()`);
};

await Promise.all([
  picture('1-home', async (page) => { await page.goto(site, { waitUntil: 'networkidle' }); }),
  picture('2-drop-panel', async (page) => {
    await page.goto(`${site}/students/nina`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Drop Chemistry' }).click();
    await page.getByRole('dialog').getByText('If borrowed').waitFor();
  }),
  picture('3-dates', results('#dates')),
  picture('4-all-options', results('#options')),
  picture('5-debt', results('#debt')),
  picture('6-architecture', async (page) => { await page.setContent(architecture('none', 'image')); }, { width: 1500, height: 1000 }),
]);
await browser.close();
console.log(`Saved six pictures in ${path.normalize(out)}`);
