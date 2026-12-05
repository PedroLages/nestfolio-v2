import { expect, test, type Page } from '@playwright/test';
import { seedSample } from '../scripts/seed.ts';

// Expected figures and copy are the v4 Holdings board's, not recomputed here.

const URL = '/sample/holdings?day=2026-12-02&accounts=all';
const positions = (page: Page) => page.getByRole('table', { name: 'Positions' });
const rowOf = (page: Page, ticker: string) => positions(page).getByRole('row').filter({ has: page.getByText(ticker, { exact: true }) });
const holdingButton = (page: Page, ticker: string) => rowOf(page, ticker).getByRole('button').first();

test('the sample holdings match the board', async ({ page }) => {
  await page.goto(URL);
  const main = page.getByRole('main');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('€77,928.40');
  await expect(main).toContainText('11 positions and cash · closing prices Wed 2 Dec · USD/EUR 0.80');
  const summary = page.getByRole('region', { name: 'Summary' });
  for (const text of ['€74,178.40', '95.2% of the portfolio', '€3,750.00', '+€422.80', 'the deposit isn’t counted', '+€714.20', 'time-weighted'])
    await expect(summary).toContainText(text);
  await expect(main).toContainText('in your top three: VOO, MSFT and AAPL');
  await expect(main).toContainText('a 1% move in USD/EUR ≈ €740');

  const rows = positions(page).getByRole('row');
  // header, 11 holdings, cash, total
  await expect(rows).toHaveCount(14);
  await expect(rows.nth(1)).toContainText('VOO');
  await expect(rows.nth(1)).toContainText('€25,000.00');
  await expect(rows.nth(1)).toContainText('32.1%');
  await expect(rows.last()).toContainText('€77,928.40');
  await expect(rows.last()).toContainText('+€714.20');
});

test('sort, type filter and search narrow the positions', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('button', { name: /^Holding/ }).click();
  await expect(positions(page).getByRole('row').nth(1)).toContainText('AAPL');
  await page.getByRole('radio', { name: 'ETFs' }).click();
  await expect(positions(page).getByRole('row')).toHaveCount(3);
  await expect(positions(page).getByRole('row').last()).toContainText('Shown');
  await page.getByRole('radio', { name: 'All' }).click();
  await page.getByRole('searchbox').fill('nvidia');
  await expect(positions(page).getByRole('row')).toHaveCount(3);
  await page.getByRole('searchbox').fill('zzz');
  await expect(positions(page)).toContainText('Nothing matches “zzz”');
});

test('a holding in both accounts expands in place with evidence and its account breakdown', async ({ page }) => {
  await page.goto(URL);
  const voo = holdingButton(page, 'VOO');
  await voo.click();
  await expect(voo).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const panel = page.getByRole('region', { name: 'Vanguard S&P 500 ETF details' });
  for (const text of [
    'Held in',
    'Brokerage · 35.06494 sh',
    '€17,532.47',
    'Retirement · 14.93506 sh',
    '€7,467.53',
    'Together ▲ +€154.00 on Wed 2 Dec: Brokerage +€108.00, Retirement +€46.00',
    '50 × $625.00 × 0.80 = €25,000.00',
    'Close $625.00 on Wed 2 Dec',
    'USD/EUR 0.80 on Wed 2 Dec',
    'Cost basis isn\'t imported yet',
  ])
    await expect(panel).toContainText(text);
  await expect(panel.getByRole('button', { name: 'Add cost basis' })).toHaveCount(0);
  await voo.click();
  await expect(panel).toHaveCount(0);
});

test('selecting a holding in "Where your money sits" opens its row', async ({ page }) => {
  await page.goto(URL);
  await page.getByRole('group', { name: 'Legend' }).getByRole('button', { name: /^MSFT/ }).click();
  await expect(page.getByRole('region', { name: 'Microsoft details' })).toBeVisible();
  await page.getByRole('group', { name: 'Legend' }).getByRole('button', { name: /7 more/ }).click();
  await expect(page.getByRole('group', { name: '7 more holdings' })).toContainText('NVDA');
});

test('an expected missing price is explained in its row', async ({ page }) => {
  try {
    await seedSample(process.env.DATABASE_URL!, 'quote');
    await page.goto(URL);
    const aapl = rowOf(page, 'AAPL');
    await expect(aapl).toContainText('No close');
    await holdingButton(page, 'AAPL').click();
    await expect(page.getByRole('region', { name: 'Apple details' })).toContainText(
      "No closing price for AAPL on Wed 2 Dec: the market data hasn't published it, so its value and market result wait. Nothing is estimated.",
    );
    // The total is the supported amount, labelled with what it covers; nothing is estimated for Retirement.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('€42,034.00');
    await expect(page.getByRole('main')).toContainText('across 1 of 2 accounts · Retirement waits for Apple\'s close on Wed 2 Dec');
    await expect(rowOf(page, 'VOO')).toContainText('€17,532.47');
    await expect(rowOf(page, 'VOO')).toContainText('Brokerage only');
    await expect(rowOf(page, 'TSM')).toContainText('16');
    await holdingButton(page, 'VOO').click();
    await expect(page.getByRole('region', { name: 'Vanguard S&P 500 ETF details' })).toContainText(
      "Retirement can't be valued for Wed 2 Dec until Apple's close arrives, so VOO there waits. Nothing is estimated.",
    );
    await expect(positions(page).getByRole('row').last()).toContainText('Total across 1 of 2 accounts');
  } finally {
    await seedSample(process.env.DATABASE_URL!);
  }
});

for (const [width, weight] of [
  [1440, true],
  [1100, false],
  [861, false],
  [390, false],
  [330, false],
] as const)
  test(`columns at ${width} px, without sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL);
    const head = positions(page).getByRole('row').first();
    await expect(head.getByRole('columnheader', { name: 'Weight' })).toBeVisible({ visible: weight });
    await expect(head.getByRole('columnheader', { name: /^Since/ })).toBeVisible({ visible: weight });
    await expect(head.getByRole('columnheader', { name: /^Value/ })).toBeVisible();
    await holdingButton(page, 'VOO').click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
