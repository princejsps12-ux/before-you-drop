import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, expect, test as base, type BrowserContext } from '@playwright/test';
import { dropButton, openPanel, panel } from './helpers.ts';

const dist = path.join(import.meta.dirname, '../apps/extension/dist');

/** A real browser with the built extension installed. */
const test = base.extend<{ context: BrowserContext }>({
  context: async ({ baseURL }, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      ...(baseURL === undefined ? {} : { baseURL }),
      args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
    });
    await use(context);
    await context.close();
  },
});

test('asks for no permissions and runs on one site only', () => {
  const manifest = JSON.parse(readFileSync(path.join(dist, 'manifest.json'), 'utf8')) as Record<string, unknown>;
  for (const key of ['permissions', 'optional_permissions', 'host_permissions', 'background', 'web_accessible_resources']) expect(manifest).not.toHaveProperty(key);
  expect(manifest['content_scripts']).toEqual([expect.objectContaining({ matches: ['http://localhost:3000/*'] })]);
});

test('contains no code that could send or store data', () => {
  const code = readFileSync(path.join(dist, 'content.js'), 'utf8');
  for (const word of ['fetch(', 'XMLHttpRequest', 'WebSocket', 'sendBeacon', 'localStorage', 'sessionStorage', 'indexedDB', 'document.cookie', 'chrome.']) expect(code).not.toContain(word);
});

test('opens one panel, and the page steps back', async ({ page }) => {
  const p = await openPanel(page);
  await expect(page.getByText('The browser extension is on.')).toBeAttached();
  await expect(p).toHaveCount(1);
  await expect(p.getByText('$2,515', { exact: true })).toBeVisible();
});

test('shows the debt line that the page sends', async ({ page }) => {
  await expect(await openPanel(page)).toContainText('If borrowed, the $1,285 lost now could add $1,606 to what you repay.');
});

test('drop anyway repeats the click, once', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Drop anyway' }).click();
  await expect(page.getByRole('status')).toContainText('Chemistry dropped');
  await expect(panel(page)).toHaveCount(0);
});

test('cancel keeps the class', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Cancel' }).click();
  await expect(dropButton(page, 'Chemistry')).toBeFocused();
});

test('the better option reaches the page', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Choose this option' }).click();
  await expect(page.getByRole('status')).toContainText('You joined Psychology (late start)');
});

test('see all options opens the results page', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'See all options' }).click();
  await expect(page).toHaveURL(/results\?drop=chem$/);
});

test('the panel leads to the ready-made email on the same site', async ({ page }) => {
  const p = await openPanel(page);
  await expect(p).toContainText('Next: ask your aid office before you decide.');
  await p.getByRole('link', { name: 'Open the ready-made email' }).click();
  await expect(page).toHaveURL('http://localhost:3000/students/nina/results?drop=chem#email');
  await expect(page.getByRole('heading', { name: 'Email your aid office' })).toBeInViewport();
});

test('sends and stores nothing', async ({ page }) => {
  await page.goto('/students/nina');
  await page.waitForLoadState('networkidle');
  const requests: string[] = [];
  page.on('request', (r) => requests.push(r.url()));
  const stored = (): Promise<string> => page.evaluate(() => JSON.stringify([Object.entries(sessionStorage), Object.entries(localStorage), document.cookie]));
  const before = await stored();
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByRole('button', { name: 'Choose this option' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Cancel' }).click();
  // The page prefetches its own links (_rsc) and asks for the debt line. The extension adds nothing.
  expect(requests.filter((url) => !url.includes('_rsc=') && !url.endsWith('/api/debt'))).toEqual([]);
  expect(await stored()).toBe(before);
});

test('does not run on any other address', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/students/nina');
  await expect(page.locator('html')).not.toHaveAttribute('data-byd-extension');
});
