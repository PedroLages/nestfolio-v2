import { expect, test } from '@playwright/test';
import { pilotInvestor } from './pilot-fixture.ts';

test('pilot screens fit desktop and phone in both palettes', async ({ page, request }, info) => {
  test.setTimeout(120000);
  const investor = await pilotInvestor('Screen review', 'portfolio');
  try {
    await investor.login(page, request, '/settings');
    for (const width of [1440, 390, 330])
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        for (const path of ['/today', '/holdings', '/activity', '/accounts', '/settings', '/sign-in']) {
          await page.goto(path);
          await expect(page.getByRole('main').locator('h1')).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(
            width,
          );
          await page.screenshot({
            path: info.outputPath(path.slice(1) + '-' + width + '-' + colorScheme + '.png'),
            fullPage: true,
          });
        }
      }
  } finally {
    await investor.remove();
  }
});
