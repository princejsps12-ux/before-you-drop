import { expect, test } from '@playwright/test';
import { dropButton, expectAccessible, expectNoSideScroll, openPanel, panel } from './helpers.ts';

test('pick a student, click Drop, and see the cost before anything happens', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: /Nina Brooks/ }).click();
  await dropButton(page, 'Chemistry').click();
  const p = panel(page);
  await expect(p).toContainText('Nothing is dropped yet');
  await expect(p.getByRole('heading', { name: 'Dropping Chemistry today could cost you' })).toBeVisible();
  await expect(p.getByText('$2,515', { exact: true })).toBeVisible();
  await expect(p).toContainText('Cash lost now$1,285');
  await expect(p).toContainText('At risk later, not certain$1,230');
  await expect(p).toContainText('Assumes you still need these 3 credits');
  await expect(p.getByRole('heading', { name: 'Swap Chemistry for Psychology (late start) today' })).toBeVisible();
  await expect(p).toContainText('Ask your aid office');
  await expect(p).toContainText('This is an estimate, not financial advice');
  await expect(p.getByRole('link', { name: /Pell recalculation/ }).first()).toHaveAttribute('href', /^https:\/\/fsapartners\.ed\.gov\//);
  await expect(page.getByText('12 credits', { exact: true })).toBeAttached();
});

test('choose the better option', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Choose this option' }).click();
  await expect(p).toBeHidden();
  await expect(page.getByRole('status')).toContainText('Chemistry dropped on Sep 10, 2026. You joined Psychology (late start)');
  await expect(page.getByText('12 credits', { exact: true })).toBeVisible();
  await expect(dropButton(page, 'Chemistry')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(dropButton(page, 'Chemistry')).toBeVisible();
});

test('a better option on a later date becomes a plan, and nothing is dropped', async ({ page }) => {
  // Without a late-start class to join, waiting is the best option for Maya.
  await page.goto('/students/maya');
  await page.getByLabel('Today’s date in the demo').fill('2026-09-10');
  await page.evaluate(() => {
    const host = document.querySelector('[data-byd-scenario]');
    const data = JSON.parse(host?.getAttribute('data-byd-scenario') ?? '{}') as { school: { lateClasses: unknown[] } };
    data.school.lateClasses = [];
    host?.setAttribute('data-byd-scenario', JSON.stringify(data));
  });
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByRole('heading', { name: 'Wait until Sep 15, 2026, then drop Chemistry' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Choose this option' }).click();
  await expect(page.getByRole('status')).toContainText('Nothing is dropped yet. Your plan: drop Chemistry on Sep 15, 2026');
  await expect(dropButton(page, 'Chemistry')).toBeVisible();
});

test('drop anyway always works', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Drop anyway' }).click();
  await expect(page.getByRole('status')).toContainText('Chemistry dropped on Sep 10, 2026');
  await expect(page.getByText('9 credits', { exact: true })).toBeVisible();
  // A second drop is priced together with the first one.
  await dropButton(page, 'English').click();
  await expect(panel(page).getByRole('heading', { name: 'Dropping Chemistry and English today' })).toBeVisible();
  await panel(page).getByRole('button', { name: 'Drop anyway' }).click();
  await expect(page.getByText('6 credits', { exact: true })).toBeVisible();
});

test('drop anyway works even when the page data is broken', async ({ page }) => {
  await page.goto('/students/nina');
  await page.evaluate(() => { document.querySelector('[data-byd-scenario]')?.setAttribute('data-byd-scenario', '{"student":'); });
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByRole('heading', { name: 'We could not work out the cost' })).toBeVisible();
  await expect(panel(page)).not.toContainText('$');
  await panel(page).getByRole('button', { name: 'Drop anyway' }).click();
  await expect(page.getByRole('status')).toContainText('Chemistry dropped');
});

test('cancel and Escape change nothing and give the focus back', async ({ page }) => {
  const p = await openPanel(page);
  await p.getByRole('button', { name: 'Cancel' }).click();
  await expect(p).toBeHidden();
  await expect(dropButton(page, 'Chemistry')).toBeFocused();
  await dropButton(page, 'Chemistry').click();
  await page.keyboard.press('Escape');
  await expect(p).toBeHidden();
  await expect(dropButton(page, 'Chemistry')).toBeFocused();
  await expect(page.getByText('12 credits', { exact: true })).toBeVisible();
});

test('works with the keyboard only', async ({ page }) => {
  await page.goto('/students/nina');
  await dropButton(page, 'Chemistry').focus();
  await page.keyboard.press('Enter');
  const p = panel(page);
  await expect(p.getByRole('button', { name: 'Choose this option' })).toBeVisible();
  await p.getByRole('button', { name: 'Drop anyway' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('Chemistry dropped');
});

test('see all options opens the results for the same class', async ({ page }) => {
  const p = await openPanel(page, 'maya', 'English');
  await p.getByRole('button', { name: 'See all options' }).click();
  await expect(page).toHaveURL(/\/students\/maya\/results\?drop=english$/);
  await expect(page.getByRole('heading', { name: 'Drop English today' })).toBeVisible();
});

test('switched off, Drop works at once like on most sites', async ({ page }) => {
  await page.goto('/students/nina');
  await page.getByRole('switch', { name: 'Try without installing' }).click();
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Chemistry dropped');
});

test('changing today changes the price, and survives a reload', async ({ page }) => {
  await page.goto('/students/maya');
  await page.getByLabel('Today’s date in the demo').fill('2026-09-15');
  await page.reload();
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByText('$240', { exact: true }).first()).toBeVisible();
  await expect(panel(page)).toContainText('Cash back now$240');
});

test('a wrong date or detail is explained, not guessed', async ({ page }) => {
  await page.goto('/students/nina');
  await page.getByLabel('Today’s date in the demo').fill('2027-01-05');
  await expect(page.getByText('Today must be inside the term.')).toBeVisible();
  await page.getByText('Edit the student’s details').click();
  await page.getByLabel('Pell Grant for the full year ($)').fill('9000');
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByText('above the 2026-27 maximum of $7,395')).toBeVisible();
  await page.getByLabel('Pell Grant for the full year ($)').fill('4,000');
  await page.getByLabel('Chemistry: expected grade').selectOption('B');
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByRole('status')).toContainText('Details saved');
  await dropButton(page, 'Chemistry').click();
  // 25% of $2,000 a term.
  await expect(panel(page)).toContainText('$500');
  await expect(panel(page).getByRole('heading', { name: 'Keep every class' })).toBeVisible();
});

test('leaving every class shows an empty schedule', async ({ page }) => {
  await page.goto('/students/sam');
  await page.getByRole('switch').click();
  for (const name of ['Nursing Basics', 'Anatomy', 'Ethics (online)']) await dropButton(page, name).click();
  await expect(page.getByText('You have no classes left this term')).toBeVisible();
});

test('an unknown student gets a clear page', async ({ page }) => {
  const response = await page.goto('/students/nobody');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'There is no such page' })).toBeVisible();
});

for (const path of ['/', '/students/nina']) {
  test(`${path} is accessible and fits the screen`, async ({ page }) => {
    await page.goto(path);
    if (path !== '/') await page.getByText('Edit the student’s details').click();
    await expectAccessible(page);
    await expectNoSideScroll(page);
  });
}

test('the panel is accessible and fits the screen', async ({ page }) => {
  await openPanel(page, 'maya');
  await expectAccessible(page);
  await expectNoSideScroll(page);
  for (const name of ['See all options', 'Drop anyway', 'Cancel']) await expect(panel(page).getByRole('button', { name })).toBeInViewport({ ratio: 1 });
});

test('the panel sits in the middle of the screen', async ({ page }) => {
  const box = await (await openPanel(page)).boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect(Math.abs((box?.x ?? 0) - (width - (box?.width ?? 0)) / 2)).toBeLessThanOrEqual(1);
});
