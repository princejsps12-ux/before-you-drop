import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';

export const dropButton = (page: Page, name: string): Locator => page.getByRole('button', { name: `Drop ${name}` });
export const panel = (page: Page): Locator => page.getByRole('dialog');

/** Opens a student's classes and clicks Drop. Returns the panel once its numbers are ready. */
export async function openPanel(page: Page, student = 'nina', name = 'Chemistry'): Promise<Locator> {
  await page.goto(`/students/${student}`);
  await dropButton(page, name).click();
  await expect(panel(page).getByRole('heading', { name: 'today could cost you' })).toBeVisible();
  return panel(page);
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra).toBeLessThanOrEqual(0);
}
