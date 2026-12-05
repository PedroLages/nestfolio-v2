import { expect, test, type Page } from '@playwright/test';
import { sql } from './db.ts';

// Expected figures are the v4 board's (spec #15, Testing Decisions), not recomputed here.

const hero = (page: Page) => page.getByRole('region', { name: 'Net investment gain' });

test('the sample opens on Wed 2 Dec with the gain first, then the closing value', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('read-only sample', { exact: false }).first()).toBeVisible();
  await expect(hero(page)).toContainText('Wednesday 2 December 2026');
  await expect(hero(page).getByTestId('gain')).toHaveText('+€422.80');
  await expect(hero(page).getByTestId('time-weighted-return')).toHaveText('+0.55%');
  await expect(hero(page)).toContainText('time-weighted');
  await expect(hero(page).getByTestId('closing-value')).toHaveText('€77,928.40');
});

test('the cash-flow sentence and "how it adds up" keep the deposit out of the gain', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');

  await expect(hero(page)).toContainText(
    'Your balance rose €1,422.80, by more than the gain, because of a €1,000.00 deposit.',
  );
  const sum = page.getByRole('group', { name: 'How it adds up' });
  // As seen: € figures with + and =; the hidden words make it read the same aloud.
  await expect(sum).toHaveText(
    /Opening value\s*€76,505\.60\s*\+\s*plus\s*Money in\s*€1,000\.00\s*\+\s*plus\s*Investment gain\s*€422\.80\s*=\s*equals\s*Closing value\s*€77,928\.40/,
  );
  await expect(sum).toHaveAccessibleName('How it adds up');
});

test('1 Dec: the transfer between the two accounts is not money in or out', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-01');

  await expect(hero(page).getByTestId('gain')).toHaveText('+€291.40');
  await expect(hero(page).getByTestId('time-weighted-return')).toHaveText('+0.38%');
  await expect(hero(page)).toContainText("A transfer between your own accounts isn't money in or out.");
  await expect(page.getByRole('group', { name: 'How it adds up' })).toContainText('Transfers, net');
});

test('before the next close is ready, Today shows the latest completed day with its date', async ({ page }) => {
  const [revision] = await sql<{ id: string }>(`select market_data_revision_id as id from workspaces where kind = 'sample'`);
  await sql(
    `insert into market_sessions values ($1, '2026-12-03', now() + interval '1 hour')`,
    [revision.id],
  );
  try {
    await page.goto('/sample/today');
    await expect(hero(page)).toContainText('Wednesday 2 December 2026');
    await expect(hero(page).getByTestId('gain')).toHaveText('+€422.80');

    // Once the 3 Dec close is ready, Today moves to it. Its prices aren't seeded, so nothing is estimated.
    await sql(
      `update market_sessions set close_ready_at = now() - interval '1 minute' where market_data_revision_id = $1 and day = '2026-12-03'`,
      [revision.id],
    );
    await page.goto('/sample/today');
    const pending = page.getByRole('region', { name: 'Gain pending' });
    await expect(pending).toContainText('Thursday 3 December 2026');
    await expect(pending.getByTestId('gain')).toHaveCount(0);
  } finally {
    await sql(`delete from market_sessions where market_data_revision_id = $1 and day = '2026-12-03'`, [revision.id]);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page shows the same server-calculated figures', async ({ page }) => {
    await page.goto('/sample/today');
    await expect(hero(page).getByTestId('gain')).toHaveText('+€422.80');
    await expect(page.getByRole('group', { name: 'How it adds up' })).toContainText('€77,928.40');
  });
});

test('the browser receives finished figures, not inputs to calculate them', async ({ page }) => {
  const payloads: string[] = [];
  page.on('response', async response => {
    if (response.request().resourceType() === 'document' || response.url().includes('.data')) {
      payloads.push(await response.text());
    }
  });
  await page.goto('/sample/today?day=2026-12-02');
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(hero(page).getByTestId('gain')).toHaveText('+€422.80');
  const sent = payloads.join('\n');
  expect(sent).toContain('+€422.80');
  // No prices, quantities or exact amounts reach the browser.
  expect(sent).not.toContain('625.00');
  expect(sent).not.toContain('35.06494');
  expect(sent).not.toContain('467.6000152');
});

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 390, 330]) {
    test(`no sideways scroll at ${width} px in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(hero(page).getByTestId('gain')).toHaveText('+€422.80');
      await expect(hero(page).getByTestId('closing-value')).toHaveText('€77,928.40');
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      expect(background).toBe(scheme === 'dark' ? 'rgb(14, 16, 19)' : 'rgb(242, 243, 239)');
    });
  }
}

test('reading order follows the v4 board: date and scope, gain, return, closing value, sentence, sum', async ({ page }) => {
  await page.goto('/sample/today');
  await expect(hero(page)).toMatchAriaSnapshot(`
    - region "Net investment gain":
      - paragraph:
        - time: Wednesday 2 December 2026
        - text: /All accounts/
      - text: Verified close
      - heading "Net investment gain" [level=1]
      - paragraph: +€422.80
      - paragraph: /\\+0\\.55% time-weighted return for the day/
      - paragraph: Closing value €77,928.40
      - paragraph: /^Your balance rose €1,422\\.80/
      - group "How it adds up":
        - paragraph: How it adds up
        - text: Opening value €76,505.60 plus Money in €1,000.00 plus Investment gain €422.80 equals Closing value €77,928.40
  `);
});

test('keyboard focus moves from the header to the review in board order', async ({ page }) => {
  await page.goto('/sample/today');
  const order: string[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
  }
  // Sign in joins after Today once #3 adds it, as on the board's sample header.
  expect(order).toEqual(['Skip to the review', 'Nestfolio', 'Today']);
});

test('opening the app with a saved reporting day keeps the selection', async ({ page }) => {
  await page.goto('/?day=2026-12-01&accounts=retirement');
  await expect(page).toHaveURL(/\/sample\/today\?day=2026-12-01&accounts=retirement$/);
  await expect(hero(page)).toContainText('Tuesday 1 December 2026');
});
