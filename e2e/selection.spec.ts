import { expect, test } from '@playwright/test';

// The day stepper, calendar and account picker as drawn on the v4 Today board.

for (const width of [1440, 390, 330]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`review selection at ${width}px in ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      const gain = page.getByTestId('gain');

      // The header stepper on desktop; the day chip above the card on phones (Phone board).
      await page.getByRole('button', { name: 'Day: Wednesday 2 December. Open calendar' }).first().click();
      const calendar = page.getByRole('dialog', { name: 'December 2026' });
      await expect(calendar.getByRole('button', { name: /Thursday 3 December, still closing/ })).toHaveAttribute('aria-disabled', 'true');
      await expect(calendar).toContainText('Wed 2 Dec · ▲ +€422.80');
      await calendar.getByRole('button', { name: /Tuesday 1 December, gain/ }).click();
      await expect(calendar).toBeHidden();
      await expect(gain).toHaveText(/\+€291\.40$/);

      await page.getByRole('combobox', { name: 'Accounts: All accounts' }).click();
      await page.getByRole('listbox', { name: 'Accounts' }).getByRole('option', { name: /^Retirement/ }).click();
      await expect(page.getByRole('main')).toContainText('The €300.00 sent to Brokerage is a transfer, not a loss.');

      await page.getByRole('link', { name: 'Next day, Wednesday 2 December' }).click();
      await expect(gain).toHaveText(/−€44\.80$/);
      await page.reload();
      await expect(page.getByTestId('closing-value')).toHaveText('€35,894.40');
      await page.keyboard.press('[');
      await expect(gain).toHaveText(/\+€467\.60$/);
      await page.goBack();
      await expect(gain).toHaveText(/−€44\.80$/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}

test('the calendar is a keyboard grid that returns focus to its trigger', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  const trigger = page.getByRole('banner').getByRole('button', { name: /Open calendar/ });
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  const calendar = page.getByRole('dialog', { name: 'December 2026' });
  await expect(calendar.getByRole('button', { name: /Wednesday 2 December, gain .*selected/ })).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(calendar.getByRole('button', { name: /Tuesday 1 December/ })).toBeFocused();
  await expect(calendar).toContainText('Tue 1 Dec · ▲ +€291.40');
  await page.keyboard.press('Escape');
  await expect(calendar).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByTestId('gain')).toHaveText(/\+€291\.40$/);
});

test('the account picker is a listbox with type-ahead and Escape', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  const picker = page.getByRole('combobox', { name: 'Accounts: All accounts' });
  await picker.focus();
  await page.keyboard.press('Enter');
  const list = page.getByRole('listbox', { name: 'Accounts' });
  await expect(list.getByRole('option')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();
  await expect(picker).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.type('b');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Accounts: Brokerage' })).toBeVisible();
  await expect(page.getByTestId('gain')).toHaveText(/\+€467\.60$/);
});
