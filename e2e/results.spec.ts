import { expect, test, type Page } from '@playwright/test';
import { expectAccessible, expectNoSideScroll } from './helpers.ts';

const debt = (page: Page) => page.getByRole('region', { name: 'What it could do to student debt' });

/** Income picks how the stand-in server behaves. See mock-gradbuddy.ts. */
async function setProfile(page: Page, field: string, value: string): Promise<void> {
  await page.goto('/students/nina');
  await page.getByText('Edit the student’s details').click();
  await page.getByLabel(field).fill(value);
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByRole('status')).toContainText('Details saved');
  await page.getByRole('link', { name: 'See every option' }).click();
}

test('shows the idea, the best option, every option, the dates and the open questions', async ({ page }) => {
  await page.goto('/students/maya/results');
  await expect(page.getByRole('article').first()).toContainText('$2,364.37');
  await expect(page.getByRole('article').nth(1)).toContainText('About $2,124.37 less than your idea');
  await expect(page.getByText('estimated at $240, which is $2,124.37 less than today')).toBeVisible();
  await expect(page.getByRole('row', { name: /Sep 15 to Sep 18/ })).toContainText('$240 back');
  await expect(page.getByRole('region', { name: 'Ask your aid office' })).toContainText('do you still charge the $240');
  await page.getByRole('button', { name: 'Show all 30 options' }).click();
  await expect(page.getByText(/^30\. /)).toBeVisible();
});

test('the idea can be changed, and an empty idea is explained', async ({ page }) => {
  await page.goto('/students/nina/results');
  await page.getByRole('checkbox', { name: 'English' }).check();
  await expect(page.getByRole('heading', { name: 'Drop Chemistry and English today' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'English' }).uncheck();
  await page.getByRole('checkbox', { name: 'Chemistry' }).uncheck();
  await expect(page.getByText('Pick at least one class')).toBeVisible();
});

test('choosing the best option here updates the classes', async ({ page }) => {
  await page.goto('/students/nina/results');
  await page.getByRole('button', { name: 'Choose this option' }).click();
  await expect(page.getByRole('status')).toContainText('You joined Psychology (late start)');
});

test('compares debt before and after, with links, and labels the test server', async ({ page }) => {
  await page.goto('/students/nina/results');
  await expect(debt(page)).toContainText('Test server. These are not real GradBuddy numbers.');
  // $775 + $750 - $240 is lost once, not once per year.
  await expect(debt(page).getByRole('row', { name: /After your idea/ })).toContainText('+$1,285');
  await expect(debt(page).getByRole('row', { name: /After the best option/ })).toContainText('+$240');
  await expect(debt(page).getByRole('link', { name: /Open the plan on GradBuddy/ })).toHaveCount(3);
});

for (const [what, income] of [['down', '1'], ['too slow', '2'], ['sending nonsense', '3'], ['ignoring our change', '4']] as const) {
  test(`GradBuddy ${what}: the page still works and shows no debt number`, async ({ page }) => {
    await setProfile(page, 'Family income per year ($)', income);
    // The details were changed, so we ask before sending them.
    await expect(debt(page)).not.toContainText('unavailable');
    await debt(page).getByRole('button', { name: 'Send and get the estimate' }).click();
    await expect(debt(page)).toContainText('Debt estimate unavailable.');
    await expect(debt(page)).not.toContainText('$');
    await expect(page.getByRole('article').nth(1)).toContainText('$240');
    await expect(debt(page).getByRole('button', { name: 'Try again' })).toBeVisible();
  });
}

test('our own server unreachable: same clear message', async ({ page }) => {
  await page.route('**/api/debt', (route) => route.abort());
  await page.goto('/students/nina/results');
  await expect(debt(page)).toContainText('Debt estimate unavailable.');
});

test('an unknown college gets a suggestion', async ({ page }) => {
  await setProfile(page, 'Real college to use for costs', 'Nowhere College');
  await debt(page).getByRole('button', { name: 'Send and get the estimate' }).click();
  await expect(debt(page)).toContainText('GradBuddy does not know this college');
  await expect(debt(page)).toContainText('Somewhere College');
});

test('the email is ready to copy', async ({ page, browserName }) => {
  await page.goto('/students/nina/results');
  await expect(page.getByLabel('Message')).toHaveValue(/Is Sep 14, 2026 the date you use/);
  await page.getByRole('button', { name: 'Copy email' }).click();
  await expect(page.getByRole('status')).toContainText(/Copied|selected/);
  if (browserName === 'chromium') {
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('Subject: Before I drop Chemistry on Sep 10, 2026');
  }
});

test('the debt address checks its input', async ({ request }) => {
  const send = (data: unknown) => request.post('/api/debt', { data });
  expect((await send('nonsense')).status()).toBe(400);
  expect((await send({ profile: {}, changes: [] })).status()).toBe(400);
  expect((await send({ filler: 'x'.repeat(5000) })).status()).toBe(413);
  expect((await request.post('/api/debt', { data: {}, headers: { 'sec-fetch-site': 'cross-site' } })).status()).toBe(403);
});

test('the results page is accessible and fits the screen', async ({ page }) => {
  await page.goto('/students/maya/results');
  await expect(debt(page).getByRole('table')).toBeVisible();
  await expectAccessible(page);
  await expectNoSideScroll(page);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expectAccessible(page);
});

test('quick links jump to each part of the page', async ({ page }) => {
  await page.goto('/students/nina/results');
  const links = page.getByRole('navigation', { name: 'On this page' }).getByRole('link');
  await expect(links).toHaveText(['Best option', 'Dates', 'All options', 'Debt', 'Email']);
  for (const [link, part] of [['Email', 'Email your aid office'], ['Dates', 'The date changes the price'], ['All options', 'All options, cheapest first'], ['Debt', 'What it could do to student debt'], ['Best option', 'Swap Chemistry for Psychology (late start) today']] as const) {
    await links.filter({ hasText: link }).click();
    await expect(page.getByRole('heading', { name: part, exact: true })).toBeInViewport({ ratio: 1 });
  }
});

test('every date shows its full price without scrolling sideways', async ({ page }) => {
  await page.goto('/students/maya/results');
  const estimate = page.getByRole('region', { name: 'The date changes the price' }).locator('.estimate').first();
  await expect(estimate).toHaveText('$2,364.37');
  await estimate.scrollIntoViewIfNeeded();
  await expect(estimate).toBeInViewport({ ratio: 1 });
});
