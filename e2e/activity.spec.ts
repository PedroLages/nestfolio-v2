import { expect, test, type Page } from '@playwright/test';
import { seedSample } from '../scripts/seed.ts';

// Expected figures and copy are the v4 Activity board's, not recomputed here.

const URL = '/sample/activity?day=2026-12-02&accounts=all';
const ledger = (page: Page) => page.getByRole('region', { name: 'Everything that happened' });
const item = (page: Page, title: string | RegExp) => ledger(page).getByRole('button', { name: title });

test('the sample activity shows the board figures in every section', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You added €1,000.00. The market added ▲ €714.20.');
  await expect(page.getByRole('main')).toContainText(
    '€76,214.20 at the Mon 30 Nov close, €77,928.40 at the Wed 2 Dec close. Return ▲ +0.93%, time-weighted. 58% of the growth is your own money, not returns.',
  );

  const bars = page.getByRole('list', { name: 'Change in value, by day' }).getByRole('listitem');
  await expect(bars).toHaveCount(3);
  await expect(bars.nth(0)).toContainText('+€1,714.20');
  await expect(bars.nth(1)).toContainText('Deposit');
  await expect(bars.nth(1)).toContainText('+€1,422.80');
  await expect(bars.nth(2)).toContainText('Transfer between accounts');
  await expect(bars.nth(2)).toContainText('+€291.40');
  await expect(page.getByRole('main')).toContainText('The €300.00 moved from Retirement to Brokerage on Tue 1 Dec stays out of both');

  const totals = page.getByRole('region', { name: 'Totals since Mon 30 Nov' });
  for (const text of ['Money you moved in', '+€1,000.00', 'no withdrawals', 'Between your accounts', '1 transfer, matched', '▲ +€714.20', 'Return ▲ +0.93%', 'none in the imported activity'])
    await expect(totals).toContainText(text);

  const cash = page.getByRole('table', { name: 'Cash after each close' });
  for (const text of ['−€1,382.47', '−€1,082.47', '−€82.47', '€4,132.47', '€3,832.47', '+€1,000.00', '−€300.00']) await expect(cash).toContainText(text);
  await expect(page.getByRole('main')).toContainText('Brokerage cash is below zero all three days; the deposit brought it to −€82.47. Violet figures are money moved.');

  const rules = page.getByRole('region', { name: 'How Nestfolio counts it' });
  await expect(rules).toContainText("Money you moved raises or lowers the balance. It's never a gain or a loss.");
  await expect(rules).toContainText('Market result is what prices and the USD/EUR rate did, and nothing else.');
  await expect(rules).toContainText("Between your accounts nets to zero when you view all accounts, so it's neither.");

  await expect(ledger(page)).toContainText('Thu 3 Dec · still closing');
  await expect(ledger(page)).toContainText('Value +€1,422.80 · closed at €77,928.40');
  await expect(page.getByRole('radio', { name: 'All, 5' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Money you moved, 2' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Day results, 3' })).toBeVisible();
});

test('ledger events carry the right tags', async ({ page }) => {
  await page.goto(URL);
  await expect(item(page, /Deposit into Brokerage/)).toContainText('Not a gain');
  await expect(item(page, /Transfer · Retirement → Brokerage/)).toContainText('Between your accounts');
  await expect(item(page, /Transfer · Retirement → Brokerage/)).toContainText('nets to €0.00');

  // Seen from Brokerage alone, the same transfer is money in.
  await page.goto('/sample/activity?day=2026-12-02&accounts=brokerage');
  const transfer = item(page, /Transfer in from Retirement/);
  await expect(transfer).toContainText('Not a gain');
  await expect(transfer).toContainText('+€300.00');
});

test('expanding a day shows its biggest moves', async ({ page }) => {
  await page.goto(URL);
  const latest = page.getByRole('region', { name: 'Wed 2 Dec result details' });
  await expect(latest).toBeVisible();
  await expect(latest).toContainText('€76,505.60 + €1,000.00 moved + €422.80 market = €77,928.40');
  for (const text of ['NVDA', '+€240.00', 'VOO', 'ALAB', 'TSLA', '−€184.80']) await expect(latest).toContainText(text);

  const tuesday = item(page, /^Market result.*\+€291\.40/);
  await tuesday.click();
  await expect(tuesday).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Tue 1 Dec result details' })).toContainText('Biggest moves that day');
  await expect(latest).toHaveCount(0);

  await page.getByRole('radio', { name: /Money you moved/ }).click();
  await expect(ledger(page).getByRole('button', { name: /Market result/ })).toHaveCount(0);
  await expect(item(page, /Deposit into Brokerage/)).toBeVisible();
});

test('an unclassified cash movement is unverified and withholds the gain; the sample has none', async ({ page }) => {
  await page.goto(URL);
  await expect(ledger(page)).not.toContainText('Not yet confirmed');
  try {
    await seedSample(process.env.DATABASE_URL!, 'flows');
    await page.goto(URL);
    const movement = item(page, /Money into Brokerage/);
    await expect(movement).toContainText('Not yet confirmed');
    await expect(movement).toContainText('Wed 2 Dec · LINK-042 · not yet confirmed');
    await movement.click();
    await expect(page.getByRole('region', { name: 'Unconfirmed cash details' })).toContainText(
      "Until you say, Wed 2 Dec's result for Brokerage stays unsplit. The closing value is still shown.",
    );
    const result = item(page, /^Market result.*Waits/);
    await expect(result).toContainText('Brokerage waits until its cash is confirmed, so the day stays unsplit');
    await expect(ledger(page)).toContainText('Wed 2 Dec · waiting for you');
    await expect(ledger(page)).not.toContainText('+€422.80');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Value rose €1,714.20 since Mon 30 Nov.');
  } finally {
    await seedSample(process.env.DATABASE_URL!);
  }
});

test('the empty state appears for a scope with no activity', async ({ page }) => {
  await page.goto('/sample/activity?day=2026-11-30&accounts=all');
  await expect(page.getByRole('heading', { name: 'No activity yet' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Connect an account' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Everything that happened' })).toHaveCount(0);
});

for (const width of [1440, 390, 330])
  test(`no sideways scroll at ${width} px with a row open`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(URL);
    await item(page, /Transfer · Retirement → Brokerage/).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
