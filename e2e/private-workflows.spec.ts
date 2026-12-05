import { expect, test } from '@playwright/test';
import { pilotInvestor } from './pilot-fixture.ts';
import { withReader } from '../app/server/db.server.ts';
import { sql } from './db.ts';

test('unclassified cash can be reviewed and classified with its prior revision preserved', async ({
  page,
  request,
}) => {
  const investor = await pilotInvestor('Cash review', 'flows');
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await investor.login(page, request, '/today?day=2026-12-02&accounts=all');
    await expect(page.getByRole('heading', { name: 'Gain pending' })).toBeVisible();
    await expect(page.getByTestId('closing-value')).toHaveText('€77,928.40');
    await page.getByRole('link', { name: 'Activity', exact: true }).click();
    await page.getByRole('heading', { name: 'Activity', exact: true }).waitFor();
    await page.locator('summary').filter({ hasText: 'Unclassified cash movement' }).click();
    await page.getByRole('link', { name: 'Review classification and revisions' }).first().click();
    await page.getByRole('button', { name: 'Review answer' }).click();
    await page.getByRole('button', { name: 'Save classification' }).click();
    await page.getByRole('link', { name: 'Today', exact: true }).click();
    await expect(page.getByTestId('gain')).toHaveText('+€422.80');
    const revisions = await sql(
      'select reason,kind from ledger_revisions where workspace_id=$1 and revision=2',
      [investor.workspaceId],
    );
    expect(revisions).toMatchObject([{ kind: 'deposit' }]);
  } finally {
    await investor.remove();
  }
});

test('CSV previews, receipts and repeat uploads stay in their private workspace', async ({
  page,
  request,
  browser,
}) => {
  const one = await pilotInvestor('Import test');
  const two = await pilotInvestor('Other investor', 'portfolio');
  const other = await browser.newPage();
  try {
    await one.login(page, request, '/settings');
    const file = {
      name: 'illustrative.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from(
        'Action,Time,ID,Total,Currency (Total)\nDeposit,2026-12-02 12:00:00,pilot-cash-1,1000,EUR\n',
      ),
    };
    async function upload() {
      await page.goto('/add-account');
      await page.getByLabel('Activity CSV').setInputFiles(file);
      await page.getByRole('button', { name: 'Preview import' }).click();
    }
    await upload();
    await expect(page.getByRole('main')).toContainText('pilot-cash-1 · New');
    await page.getByRole('button', { name: 'Confirm import' }).click();
    await expect(page.getByRole('main')).toContainText('pilot-cash-1 · Posted');
    const receiptUrl = page.url();
    const event = await page.getByRole('link', { name: 'Ledger event and revisions' }).getAttribute('href');
    await upload();
    await expect(page.getByRole('main')).toContainText('pilot-cash-1 · Duplicate');
    await page.getByRole('button', { name: 'Confirm import' }).click();
    await expect(page.getByRole('main')).toContainText('pilot-cash-1 · Duplicate');
    await two.login(other, request, '/settings');
    const receipt = await other.goto(receiptUrl);
    expect(receipt?.status()).toBe(404);
    expect((await other.goto(new URL(event!, receiptUrl).href))?.status()).toBe(404);
    const foreignId = new URL(receiptUrl).searchParams.get('receipt');
    const rows = await withReader({ kind: 'user', userId: two.uid }, (db) =>
      db.query('select id from import_receipts where id=$1', [foreignId]),
    );
    expect(rows.rowCount).toBe(0);
  } finally {
    await other.close();
    await one.remove();
    await two.remove();
  }
});

test('profile image and typed deletion apply to the invited workspace', async ({ page, request }) => {
  const investor = await pilotInvestor('Disposable settings workspace');
  try {
    await investor.login(page, request, '/settings');
    await page.getByLabel('Profile picture').setInputFiles('public/holding-logos/apple.png');
    await page.getByRole('button', { name: 'Save profile' }).click();
    await expect(page.getByRole('status')).toHaveText('Profile saved.');
    await expect(page.getByRole('img', { name: 'Profile' })).toBeVisible();
    const confirmation = page.getByLabel(/to permanently delete this workspace/);
    await confirmation.fill('wrong name');
    await page.getByRole('button', { name: 'Delete workspace' }).click();
    await expect(page.getByRole('status')).toContainText('confirm deletion');
    await confirmation.fill('Disposable settings workspace');
    await page.getByRole('button', { name: 'Delete workspace' }).click();
    await expect(page).toHaveURL(/sign-in/);
    await page.goto('/settings');
    await expect(page).toHaveURL(/sign-in/);
  } finally {
    await investor.remove();
  }
});
