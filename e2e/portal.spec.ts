import { expect, test, type Locator, type Page } from '@playwright/test';
import { dropButton, expectAccessible, expectNoSideScroll, openPanel, panel } from './helpers.ts';

test('the first page names the product and has one main button', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('banner')).toHaveText('Before You Drop');
  await expect(page.getByRole('link', { name: 'See Nina’s story' })).toBeVisible();
  await page.getByRole('link', { name: /Nina Brooks/ }).click();
  await expect(page.getByRole('banner')).toContainText('Demo College Portal Fictional. Not a real college.');
});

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
  await expect(p).toContainText('Depends on your school. We assume you go to Psychology (late start) at least one day');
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
  await page.getByLabel('Today’s date in the demo').selectOption('Thu, Sep 10, 2026');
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

test('the panel says "Estimated" right beside the big number', async ({ page }) => {
  const p = await openPanel(page);
  const total = await p.getByText('$2,515', { exact: true }).boundingBox();
  const label = await p.getByText('Estimated', { exact: true }).boundingBox();
  if (!total || !label) throw new Error('The number or its label is not drawn');
  expect(label.x).toBeGreaterThan(total.x + total.width - 1);
  expect(label.y).toBeGreaterThan(total.y);
  expect(label.y + label.height).toBeLessThan(total.y + total.height + 1);
});

test('the panel says why the scholarship is lost, and that refunds differ', async ({ page }) => {
  const p = await openPanel(page);
  await expect(p).toContainText('needs 12 credits. Dropping leaves you with 9.');
  await expect(p).toContainText('If you stay at 12 credits or more, dropping a class does not cost you this scholarship.');
  await expect(p.getByRole('listitem').filter({ hasText: '$240 back' })).toContainText('Refund rules and dates differ by college.');
});

test('the hard words open by tap and by keyboard, in the panel and on the pages', async ({ page, hasTouch }) => {
  const meaning = 'Money from the US government for students with financial need.';
  const words = (inside: Page | Locator) => ({ title: inside.getByText('What these words mean'), text: inside.getByText(meaning) });
  const press = (target: Locator) => (hasTouch ? target.tap() : target.click());
  const p = words(await openPanel(page));
  await expect(p.text).toBeHidden();
  await p.title.focus();
  await page.keyboard.press('Enter');
  await expect(p.text).toBeVisible();
  await expectAccessible(page);
  for (const path of ['/students/nina', '/students/nina/results']) {
    await page.goto(path);
    const here = words(page);
    await press(here.title);
    await expect(here.text).toBeVisible();
    await press(here.title);
    await expect(here.text).toBeHidden();
  }
});

test('newcomers get a line about credits and an easy way to the story', async ({ page }) => {
  await page.goto('/students/maya');
  await expect(page.getByText('New to US credits? 12 credits is usually full-time, about 4 classes.')).toBeVisible();
  for (const path of ['/students/maya', '/students/maya/results']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'See Nina’s story' })).toBeInViewport({ ratio: 1 });
  }
  await page.getByRole('link', { name: 'See Nina’s story' }).click();
  await expect(page.getByRole('region', { name: 'Nina’s story' })).toContainText('Step 1 of 5');
});

for (const choice of ['Choose this option', 'Drop anyway']) {
  test(`after "${choice}", the next step is the aid office, with the email ready`, async ({ page }) => {
    const p = await openPanel(page);
    await p.getByRole('button', { name: choice }).click();
    await expect(page.getByRole('status')).toContainText('Next: ask your aid office before you decide.');
    await page.getByRole('status').getByRole('link', { name: 'Open the ready-made email' }).click();
    await expect(page.getByRole('heading', { name: 'Email your aid office' })).toBeInViewport();
    await expect(page.getByLabel('Message')).toHaveValue(/drop Chemistry/);
  });
}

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

test('dates are always in words, whatever the device uses', async ({ browser }) => {
  for (const locale of ['en-GB', 'en-IN', 'de-DE', 'ja-JP']) {
    const page = await browser.newPage({ locale });
    await page.goto('/students/nina');
    await expect(page.getByLabel('Today’s date in the demo').locator('option:checked')).toHaveText('Thu, Sep 10, 2026');
    await expect(page.locator('input[type=date]')).toHaveCount(0);
    await page.close();
  }
});

test('the panel adds what borrowing could cost, with credit to GradBuddy', async ({ page }) => {
  const p = await openPanel(page);
  // The stand-in server charges $1.25 for each borrowed dollar: $1,285 becomes $1,606.
  await expect(p).toContainText('If borrowed, the $1,285 lost now could add $1,606 to what you repay. (Test server, not a real estimate.) Estimate by GradBuddy');
});

test('the panel never waits for GradBuddy, and hides the line when it is down', async ({ page }) => {
  let answer = (): void => undefined;
  const asked = new Promise<void>((resolve) => { answer = resolve; });
  await page.route('**/api/debt', async (route) => { await asked; await route.abort(); });
  const p = await openPanel(page);
  await expect(p.getByRole('button', { name: 'Choose this option' })).toBeVisible();
  const failed = page.waitForEvent('requestfailed', (r) => r.url().endsWith('/api/debt'));
  answer();
  await failed;
  await expect(p).not.toContainText('If borrowed');
  await expect(p).not.toContainText('GradBuddy');
});

test('changed details are not sent anywhere when the panel opens', async ({ page }) => {
  let asked = 0;
  page.on('request', (r) => { if (r.url().endsWith('/api/debt')) asked += 1; });
  await page.goto('/students/nina');
  await page.getByText('Edit the student’s details').click();
  await page.getByLabel('Chemistry: expected grade').selectOption('D');
  await page.getByRole('button', { name: 'Save details' }).click();
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByRole('button', { name: 'Choose this option' })).toBeVisible();
  expect(asked).toBe(0);
});

test('changing today changes the price, and survives a reload', async ({ page }) => {
  await page.goto('/students/maya');
  await page.getByLabel('Today’s date in the demo').selectOption('Tue, Sep 15, 2026');
  await page.reload();
  await dropButton(page, 'Chemistry').click();
  await expect(panel(page).getByText('$240', { exact: true }).first()).toBeVisible();
  await expect(panel(page)).toContainText('Cash back now$240');
});

test('a wrong detail is explained, not guessed', async ({ page }) => {
  await page.goto('/students/nina');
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
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectAccessible(page);
  });
}

test('the panel is accessible and fits the screen', async ({ page }) => {
  await openPanel(page, 'maya');
  await expectAccessible(page);
  await expectNoSideScroll(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectAccessible(page);
  for (const name of ['See all options', 'Drop anyway', 'Cancel']) await expect(panel(page).getByRole('button', { name })).toBeInViewport({ ratio: 1 });
});

test('the panel sits in the middle of the screen', async ({ page }) => {
  const box = await (await openPanel(page)).boundingBox();
  const width = page.viewportSize()?.width ?? 0;
  expect(Math.abs((box?.x ?? 0) - (width - (box?.width ?? 0)) / 2)).toBeLessThanOrEqual(1);
});
