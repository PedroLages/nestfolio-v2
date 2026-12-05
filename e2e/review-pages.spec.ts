import { expect, test } from '@playwright/test';
import { seedSample } from '../scripts/seed.ts';

for (const width of [1440, 390, 330])
  for (const colorScheme of ['light', 'dark'] as const) {
    test(`review pages reconcile and preserve evidence at ${width} in ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme });
      await page.goto('/?day=2026-12-02&accounts=all');
      await page.getByRole('button', { name: /more holdings/ }).click();
      const holding = page.getByRole('link', { name: /Vanguard S&P/ });
      await holding.click();
      await expect(page.getByRole('dialog')).toContainText('0.8000');
      await expect(page.getByRole('dialog')).toContainText('Brokerage');
      await expect(page.getByRole('dialog')).toContainText('Retirement');
      await page.getByRole('button', { name: 'Back to review' }).click();
      await expect(holding).toBeFocused();
      for (const [name, value] of [
        ['Holdings', '€77,928.40'],
        ['Activity', '€714.20'],
        ['Accounts', '€42,034.00'],
      ]) {
        await page.getByRole('link', { name, exact: true }).click();
        await expect(page.getByRole('main')).toContainText(value);
        await expect(page).toHaveURL(/day=2026-12-02&accounts=all/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
    });
  }
for (const [scenario, reason] of [
  ['stale', 'activity coverage'],
  ['quote', 'closing price'],
  ['fx', 'fx rate'],
]) {
  test(`coverage names the missing input for ${scenario}`, async ({ page }) => {
    try {
      await seedSample(process.env.DATABASE_URL!, scenario);
      await page.goto('/');
      await expect(page.getByRole('main')).toContainText(reason);
      if (scenario !== 'fx') await expect(page.getByTestId('closing-value')).toHaveText('€42,034.00');
      await page.getByRole('link', { name: 'Open source evidence' }).click();
      await expect(page.getByRole('main')).toContainText(reason);
    } finally {
      await seedSample(process.env.DATABASE_URL!);
    }
  });
}

test('each account keeps its own transfer reference and signed amount', async ({ page }) => {
  await page.goto('/sample/accounts?day=2026-12-02&accounts=all');
  for (const [name, value] of [
    ['Brokerage', '€300.00'],
    ['Retirement', '−€300.00'],
  ]) {
    const card = page
      .locator('section.review-card')
      .filter({ has: page.getByRole('heading', { name, exact: true }) });
    await card.locator('summary').click();
    await expect(card.locator('details')).toContainText(value);
  }
  await expect(page.getByRole('row', { name: /Total/ })).toContainText('€0.00');
});
