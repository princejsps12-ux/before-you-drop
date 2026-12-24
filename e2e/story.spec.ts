import { expect, test, type Page } from '@playwright/test';
import { dropButton, expectAccessible, expectNoSideScroll, panel } from './helpers.ts';

const guide = (page: Page) => page.getByRole('region', { name: 'Nina’s story' });
const next = (page: Page, name: string) => guide(page).getByRole('button', { name }).click();

test('the story leads from the classes to the email in five steps', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'See Nina’s story' }).click();
  await expect(guide(page)).toContainText('Step 1 of 5');
  await next(page, 'Next');
  await expect(guide(page)).toContainText('Step 2 of 5');
  await next(page, 'Click Drop on Chemistry');
  await expect(guide(page)).toContainText('$1,285 is lost now. $1,230 more is only a risk');
  await expect(panel(page).getByText('$2,515', { exact: true })).toBeVisible();
  await next(page, 'Show the best option');
  await expect(guide(page)).toContainText('from $2,515 to $240');
  await expect(panel(page).getByRole('heading', { name: 'Swap Chemistry' })).toBeInViewport({ ratio: 1 });
  await expect(panel(page).getByRole('heading', { name: 'Dropping Chemistry today' })).toBeInViewport({ ratio: 1 });
  await next(page, 'See the email');
  await expect(guide(page)).toContainText('Step 5 of 5');
  await expect(page.getByRole('heading', { name: 'Email your aid office' })).toBeInViewport();
  await expect(panel(page)).toHaveCount(0);
  await guide(page).getByRole('link', { name: 'Start again' }).click();
  await expect(guide(page)).toContainText('Step 1 of 5');
  await expect(dropButton(page, 'Chemistry')).toBeVisible();
});

test('the story takes well under a minute to read', async ({ page }) => {
  let words = 0;
  const count = async (step: number): Promise<void> => {
    await expect(guide(page)).toContainText(`Step ${step} of 5`);
    words += (await guide(page).innerText()).split(/\s+/).length;
  };
  await page.goto('/story');
  await count(1);
  for (const [i, name] of ['Next', 'Click Drop on Chemistry', 'Show the best option', 'See the email'].entries()) {
    await next(page, name);
    await count(i + 2);
  }
  // People read about 200 words a minute on a screen.
  expect(words).toBeLessThan(170);
});

test('the visitor can click for themselves, choose, and reach the email', async ({ page }) => {
  await page.goto('/story');
  await dropButton(page, 'Chemistry').click();
  await expect(guide(page)).toContainText('Step 3 of 5');
  await panel(page).getByRole('button', { name: 'Choose this option' }).click();
  await expect(guide(page)).toContainText('Step 5 of 5');
  await expect(guide(page)).toContainText('Nothing is dropped yet');
});

test('start again goes back to the first step from inside the panel', async ({ page }) => {
  await page.goto('/story');
  await dropButton(page, 'Chemistry').click();
  await guide(page).getByRole('button', { name: 'Start again' }).click();
  await expect(panel(page)).toHaveCount(0);
  await expect(guide(page)).toContainText('Step 1 of 5');
});

test('skip leaves for the normal page, where nothing has changed', async ({ page }) => {
  await page.goto('/story');
  await dropButton(page, 'Chemistry').click();
  await guide(page).getByRole('link', { name: 'Skip' }).click();
  await expect(page).toHaveURL(/\/students\/nina$/);
  await expect(panel(page)).toHaveCount(0);
  await expect(guide(page)).toHaveCount(0);
  await expect(page.getByText('12 credits', { exact: true })).toBeVisible();
});

test('drop anyway still works in the story, and ends it honestly', async ({ page }) => {
  await page.goto('/story');
  await dropButton(page, 'Chemistry').click();
  await panel(page).getByRole('button', { name: 'Drop anyway' }).click();
  await expect(guide(page)).toContainText('The class is dropped. “Drop anyway” always works.');
  await guide(page).getByRole('button', { name: 'Start again' }).click();
  await expect(dropButton(page, 'Chemistry')).toBeVisible();
});

test('the story does not touch what a visitor did on the normal page', async ({ page }) => {
  await page.goto('/students/nina');
  await dropButton(page, 'English').click();
  await panel(page).getByRole('button', { name: 'Drop anyway' }).click();
  await page.goto('/story');
  await expect(dropButton(page, 'English')).toBeVisible();
  await page.goto('/students/nina');
  await expect(dropButton(page, 'English')).toHaveCount(0);
});

test('every step is accessible and fits the screen', async ({ page }) => {
  await page.goto('/story');
  await expectAccessible(page);
  await expectNoSideScroll(page);
  await dropButton(page, 'Chemistry').click();
  await expect(guide(page)).toContainText('Step 3 of 5');
  await expectAccessible(page);
  for (const name of ['See all options', 'Drop anyway', 'Cancel']) await expect(panel(page).getByRole('button', { name })).toBeInViewport({ ratio: 1 });
  await page.goto('/story/email');
  await expectAccessible(page);
  await expectNoSideScroll(page);
});
