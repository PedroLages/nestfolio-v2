import { expect, test } from '@playwright/test';

for (const width of [1440, 390, 330]) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`review selection at ${width}px in ${scheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/');
      await page.getByRole('button', { name: 'Choose reporting day, 2026-12-02' }).click();
      const dialog = page.getByRole('dialog', { name: 'Reporting day' });
      await expect(dialog.getByRole('button', { name: /2026-12-03, Still closing/ })).toBeDisabled();
      await dialog.getByRole('button', { name: /2026-12-01,/ }).click();
      await expect(page.getByTestId('gain')).toHaveText('+€291.40');
      await page.getByRole('button', { name: 'All accounts', exact: true }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Retirement' }).click();
      await expect(page.getByRole('main')).toContainText('€300.00 of money out');
      await page.getByRole('button', { name: 'Next reporting day' }).click();
      await expect(page.getByTestId('gain')).toHaveText('−€44.80');
      await page.reload();
      await expect(page.getByTestId('closing-value')).toHaveText('€35,894.40');
      await page.keyboard.press('[');
      await expect(page.getByTestId('gain')).toHaveText('+€467.60');
      await page.goBack();
      await expect(page.getByTestId('gain')).toHaveText('−€44.80');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    });
  }
}
