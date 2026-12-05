import { expect, test, type Page } from '@playwright/test';
import { sql } from './db.ts';

// Expected figures and copy are the v4 Today board's (17:02 revision), not recomputed here.

const statement = (page: Page) => page.getByRole('region', { name: /^(Market result|Starting value)/ });

test('the sample opens on Wed 2 Dec with the market result first, then the sum to the closing value', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByText('read-only sample', { exact: false }).first()).toBeVisible();
  await expect(statement(page)).toContainText('Wednesday 2 December');
  await expect(statement(page).getByRole('heading', { level: 1 })).toHaveText('Market result today');
  await expect(statement(page).getByTestId('gain')).toHaveText(/^▲\s*\+€422\.80$/);
  await expect(statement(page).getByTestId('time-weighted-return')).toHaveText('▲ +0.55%');
  await expect(statement(page)).toContainText('Return, adjusted for the money you moved in');
  await expect(statement(page).getByTestId('closing-value')).toHaveText('€77,928.40');
  await expect(statement(page)).toContainText('Confirmed close');
});

test('the story and "how it adds up" keep the deposit out of the market result', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');

  await expect(statement(page)).toContainText(
    'Nvidia led the day at +€240.00, while Tesla gave back €184.80. The €1,000.00 you added is money you moved in, not performance.',
  );
  const sum = page.getByRole('group', { name: 'How it adds up' });
  await expect(sum).toContainText('Opening value');
  await expect(sum).toContainText('€76,505.60');
  await expect(sum).toContainText('Money you moved');
  await expect(sum).toContainText('€1,000.00 in');
  await expect(sum).toContainText('Market result');
  await expect(sum.getByTestId('closing-value')).toHaveText('€77,928.40');
  await expect(statement(page)).toContainText('Violet is money you moved; it never counts as performance.');
});

test('1 Dec: the transfer between the two accounts is not money in or out', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-01');

  await expect(statement(page).getByRole('heading', { level: 1 })).toHaveText('Market result · Tue 1 Dec');
  await expect(statement(page).getByTestId('gain')).toHaveText(/\+€291\.40$/);
  await expect(statement(page).getByTestId('time-weighted-return')).toHaveText('▲ +0.38%');
  await expect(statement(page)).toContainText("a transfer between your own accounts isn't money in or out.");
  await expect(page.getByRole('group', { name: 'How it adds up' })).toContainText('Transfers, net');
});

test('30 Nov is the starting value: no market result is claimed and nothing waits', async ({ page }) => {
  await page.goto('/sample/today?day=2026-11-30');

  await expect(statement(page).getByRole('heading', { level: 1 })).toHaveText('Starting value');
  await expect(statement(page)).toContainText('Confirmed baseline');
  await expect(statement(page).getByTestId('gain')).toHaveCount(0);
  await expect(statement(page)).not.toContainText('Waiting for');
  await expect(page.getByRole('heading', { name: 'Nothing moved yet on Mon 30 Nov' })).toBeVisible();
});

test('before the next close is ready, Today shows the latest completed day with its date', async ({ page }) => {
  const [revision] = await sql<{ id: string }>(`select market_data_revision_id as id from workspaces where kind = 'sample'`);
  await sql(
    `insert into market_sessions values ($1, '2026-12-03', now() + interval '1 hour')`,
    [revision.id],
  );
  try {
    await page.goto('/sample/today');
    await expect(statement(page)).toContainText('Wednesday 2 December');
    await expect(statement(page).getByTestId('gain')).toHaveText(/\+€422\.80$/);
    await expect(page.getByRole('complementary')).toContainText('Thu 3 Dec is still closing.');

    // Once the 3 Dec close is ready, Today moves to it. Its prices aren't seeded, so nothing is estimated.
    await sql(
      `update market_sessions set close_ready_at = now() - interval '1 minute' where market_data_revision_id = $1 and day = '2026-12-03'`,
      [revision.id],
    );
    await page.goto('/sample/today');
    await expect(statement(page)).toContainText('Thursday 3 December');
    await expect(statement(page)).toContainText('Waiting for evidence');
    await expect(statement(page).getByTestId('gain')).toHaveCount(0);
  } finally {
    await sql(`delete from market_sessions where market_data_revision_id = $1 and day = '2026-12-03'`, [revision.id]);
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('the page shows the same server-calculated figures and steps days through links', async ({ page }) => {
    await page.goto('/sample/today');
    await expect(statement(page).getByTestId('gain')).toHaveText(/\+€422\.80$/);
    await expect(page.getByRole('group', { name: 'How it adds up' })).toContainText('€77,928.40');
    await page.getByRole('link', { name: 'Previous day, Tuesday 1 December' }).click();
    await expect(statement(page).getByTestId('gain')).toHaveText(/\+€291\.40$/);
    await page.getByRole('link', { name: 'Show only this' }).last().click();
    await expect(statement(page)).toContainText('Retirement');
    await expect(statement(page).getByTestId('gain')).toHaveText(/\+€110\.55$/);
  });
});

test('the browser receives finished figures, not inputs to calculate them', async ({ page }) => {
  const document = await page.goto('/sample/today?day=2026-12-02');
  const html = await document!.text();
  const [navigation] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname.endsWith('.data')),
    page.getByRole('link', { name: 'Today' }).click(),
  ]);
  const sent = html + await navigation.text();
  await expect(statement(page).getByTestId('gain')).toHaveText(/\+€422\.80$/);
  expect(sent).toContain('+€422.80');
  // No prices, quantities or exact amounts reach the browser.
  expect(sent).not.toContain('35.06494');
  expect(sent).not.toContain('467.6000152');
});

for (const scheme of ['light', 'dark'] as const) {
  for (const width of [1440, 390, 330]) {
    test(`no sideways scroll at ${width} px in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await expect(statement(page).getByTestId('gain')).toHaveText(/\+€422\.80$/);
      await expect(statement(page).getByTestId('closing-value')).toHaveText('€77,928.40');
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

test('reading order follows the v4 board: date and scope, badge, result, return, story, sum, then the checks', async ({ page }) => {
  await page.goto('/sample/today');
  const text = (await page.getByRole('main').innerText()).replace(/\s+/g, ' ');
  const order = [
    'WEDNESDAY 2 DECEMBER',
    'ALL ACCOUNTS',
    'Confirmed close',
    'Market result today',
    '+€422.80',
    '+0.55%',
    'Nvidia led the day',
    'Opening value',
    'Closing value',
    "What today's numbers rest on",
    'What moved the',
    'Value against money invested',
    'Accounts',
    'Biggest movers today',
  ].map((needle) => text.indexOf(needle));
  expect(order.every((at) => at >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
});

test('what moved lists every holding by contribution and the movers search carries to Holdings', async ({ page }) => {
  await page.goto('/sample/today?day=2026-12-02');
  const field = page.getByRole('region', { name: /What moved/ }).first();
  await expect(field.getByRole('radio', { name: 'By contribution' })).toHaveAttribute('aria-checked', 'true');
  await expect(field).toContainText('€372.00 of gains offset by losses');
  await expect(field).toContainText('Net');

  const movers = page.getByRole('region', { name: 'Biggest movers today' });
  await expect(movers).toContainText('Top 5 of 11 holdings by contribution');
  await movers.getByRole('searchbox').fill('micro');
  const results = page.getByRole('region', { name: 'Holdings' });
  await expect(results).toContainText('Microsoft');
  await expect(results).toContainText('Micron Technology');
  await results.getByRole('link', { name: /All holdings/ }).click();
  await expect(page).toHaveURL(/\/sample\/holdings\?.*q=micro/);
});

test('keyboard focus moves from the header to the review in board order', async ({ page }) => {
  await page.goto('/sample/today');
  const order: string[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => document.activeElement?.textContent?.trim() ?? ''));
  }
  expect(order).toEqual(['Skip to the review', 'Nestfolio', 'Today']);
});

test('opening the app with a saved reporting day keeps the selection', async ({ page }) => {
  await page.goto('/?day=2026-12-01&accounts=retirement');
  await expect(page).toHaveURL(/\/sample\/today\?day=2026-12-01&accounts=retirement$/);
  await expect(statement(page)).toContainText('Tuesday 1 December');
  await expect(statement(page)).toContainText('Retirement');
});
