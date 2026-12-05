import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { pilotInvestor } from './pilot-fixture.ts';

// App screenshots are written beside the board captures (docs/design/verification/boards), named
// `<board>-<width>-<theme>.jpg`, so each pair can be checked against its checklist (issue #35).
const out = path.resolve(import.meta.dirname, '../docs/design/verification/app');
const day = '?day=2026-12-02';

/** Board name → the app page that must match it, and the widths the board is drawn at. */
const signedIn: [board: string, path: string, widths: number[]][] = [
  ['today', '/today' + day, [1440]],
  ['today-phone', '/today' + day, [390]],
  ['holdings', '/holdings' + day, [1440, 390]],
  ['activity', '/activity' + day, [1440, 390]],
  ['accounts', '/accounts' + day, [1440, 390]],
  ['settings', '/settings', [1440, 390]],
];
const signedOut: [board: string, path: string, widths: number[]][] = [
  ['sample-today', '/sample/today' + day, [1440, 390]],
  ['sign-in', '/sign-in', [1440, 390]],
];

async function shoot(page: Page, board: string, target: string, width: number, theme: 'light' | 'dark') {
  await page.setViewportSize({ width, height: width < 600 ? 844 : 900 });
  await page.emulateMedia({ colorScheme: theme });
  await page.goto(target);
  await expect(page.locator('h1').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(out, `${board}-${width}-${theme}.jpg`), fullPage: true, type: 'jpeg', quality: 82, animations: 'disabled' });
}

test('pilot screens fit desktop and phone in both palettes', async ({ page, request }) => {
  test.setTimeout(180000);
  const investor = await pilotInvestor('Screen review', 'portfolio');
  try {
    await investor.login(page, request, '/settings');
    for (const width of [1440, 390, 330])
      for (const colorScheme of ['light', 'dark'] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        for (const target of ['/today', '/holdings', '/activity', '/accounts', '/settings']) {
          await page.goto(target);
          await expect(page.locator('h1').first()).toBeVisible();
          expect(await page.evaluate(() => document.documentElement.scrollWidth), target).toBeLessThanOrEqual(width);
        }
      }
    for (const [board, target, widths] of signedIn)
      for (const width of widths) for (const theme of ['light', 'dark'] as const) await shoot(page, board, target, width, theme);
  } finally {
    await investor.remove();
  }
});

test('signed-out screens: the sample and sign-in, paired with their boards', async ({ page }) => {
  test.setTimeout(120000);
  for (const [board, target, widths] of signedOut)
    for (const width of [...widths, 330])
      for (const theme of ['light', 'dark'] as const) {
        if (widths.includes(width)) await shoot(page, board, target, width, theme);
        else {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(target);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth), target).toBeLessThanOrEqual(width);
      }
});
