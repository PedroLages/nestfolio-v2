import { expect, test, type Page } from '@playwright/test';

// Today at phone widths, as drawn on the v4 Phone board.

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const card = (page: Page) => page.getByRole('region', { name: /^(Market result|Starting value)/ });

const settled = (page: Page, name: string | RegExp) =>
  expect
    .poll(() => page.getByRole('region', { name }).first().evaluate((el) => getComputedStyle(el).transform))
    .toBe('none');

async function swipe(page: Page, from: number, to: number) {
  await settled(page, /^(Market result|Starting value)/);
  const box = (await card(page).boundingBox())!;
  const y = box.y + 140;
  await page.mouse.move(box.x + from, y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(box.x + from + ((to - from) * i) / 8, y + i);
  await page.mouse.up();
}

test('swiping the card steps to the adjacent pickable day, with the board hint', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  await expect(page.getByText('Swipe the card for other days')).toBeVisible();
  await expect(card(page)).toContainText('3 Dec closing');
  await swipe(page, 60, 320);
  await expect(page).toHaveURL(/day=2026-12-01/);
  await expect(card(page).getByTestId('gain')).toHaveText(/\+€291\.40$/);
  await swipe(page, 320, 60);
  await expect(page).toHaveURL(/day=2026-12-02/);
  // Nothing after the latest closed day: the card springs back.
  await swipe(page, 320, 60);
  await expect(page).toHaveURL(/day=2026-12-02/);
});

test('the calendar opens as a bottom sheet and closes with Esc or a swipe down', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  const chip = page.getByRole('button', { name: 'Day: Wednesday 2 December. Open calendar' });
  await chip.click();
  const sheet = page.getByRole('dialog', { name: 'December 2026' });
  await expect(sheet).toBeVisible();
  await expect.poll(() => sheet.evaluate((el) => getComputedStyle(el).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const box = (await sheet.boundingBox())!;
  expect(Math.round(box.x)).toBe(0);
  expect(Math.round(box.width)).toBe(390);
  expect(Math.round(box.y + box.height)).toBe(844);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(chip).toBeFocused();

  await chip.click();
  await expect.poll(() => sheet.evaluate((el) => getComputedStyle(el).transform)).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const head = sheet.getByRole('heading', { name: 'December 2026' });
  const at = (await head.boundingBox())!;
  await page.mouse.move(at.x + 4, at.y + 4);
  await page.mouse.down();
  for (let i = 1; i <= 6; i++) await page.mouse.move(at.x + 4, at.y + 4 + i * 30);
  await page.mouse.up();
  await expect(sheet).toBeHidden();
});

test('the account picker opens as a sheet and picks a scope', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  await page.getByRole('combobox', { name: 'Accounts: All accounts' }).click();
  const list = page.getByRole('listbox', { name: 'Accounts' });
  await expect(page.getByText('Values at the Wed 2 Dec close')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await page.getByRole('combobox', { name: 'Accounts: All accounts' }).click();
  await list.getByRole('option', { name: /^Retirement/ }).click();
  await expect(page.getByRole('combobox', { name: 'Accounts: Retirement' })).toBeVisible();
  await expect(card(page).getByTestId('gain')).toHaveText(/−€44\.80$/);
});

test('what moved uses the compact field with the board figures', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  const field = page.getByRole('region', { name: /What moved/ });
  await expect(field).toHaveCount(1);
  await expect(field).toContainText('Losses');
  await expect(field).toContainText('−€372.00');
  await expect(field).toContainText('+€794.80');
  await expect(field).toContainText('€372.00 of gains offset by losses');
});

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [390, 330]) {
    test(`no sideways scroll on the phone layout at ${width} px in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/sample/today?day=2026-12-02');
      await expect(card(page).getByTestId('gain')).toHaveText(/\+€422\.80$/);
      await page.getByRole('button', { name: /Open calendar/ }).first().click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}
