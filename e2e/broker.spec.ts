import { expect, test } from '@playwright/test';
import { writeFile, mkdtemp, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pilotInvestor } from './pilot-fixture.ts';

test('consent and local synthetic Flex report reach an independently reconciled close', async ({
  page,
  request,
}) => {
  const investor = await pilotInvestor('Broker workspace');
  const dir = await mkdtemp(path.join(tmpdir(), 'nestfolio-broker-'));
  const xml = path.join(dir, 'cash.xml');
  const date = '2026-12-02';
  const empty = [
    'AccountInformation',
    'StmtFunds',
    'OpenPositions',
    'Trades',
    'TradeTransfers',
    'CorporateActions',
    'Transfers',
    'SecuritiesInfo',
  ]
    .map((n) => `<${n}/>`)
    .join('');
  await writeFile(
    xml,
    `<FlexQueryResponse type="AF"><FlexStatements count="1"><FlexStatement accountId="TEST" fromDate="20261202" toDate="20261202" whenGenerated="20261203;063000">${empty}<CashTransactions/><CashReport><CashReportCurrency accountId="TEST" currency="EUR" levelOfDetail="Currency" fromDate="20261202" toDate="20261202" startingCash="100" endingCash="100"/></CashReport></FlexStatement></FlexStatements></FlexQueryResponse>`,
  );
  const config = path.resolve('.stack/e2e-ibkr.json');
  await writeFile(
    config,
    JSON.stringify({
      workspaceId: investor.workspaceId,
      syntheticReportFile: xml,
      accountId: 'TEST',
      accountName: 'Synthetic IBKR',
      from: date,
      to: date,
      opening: {
        day: '2026-12-01',
        readyAt: '2026-12-01T22:30:00+01:00',
        cash: { EUR: '100' },
        quantities: {},
      },
      closing: { day: date, readyAt: '2026-12-02T22:30:00+01:00', cash: { EUR: '100' }, quantities: {} },
    }),
    { flag: 'wx' },
  );
  try {
    await investor.login(page, request, '/settings');
    await page.getByRole('link', { name: 'Add your first account' }).click();
    await page.getByRole('link', { name: 'Connect Interactive Brokers' }).click();
    await page.getByRole('link', { name: 'Continue to IBKR setup' }).click();
    await page.getByLabel('Allow this read-only connection').check();
    await page.getByRole('button', { name: 'Connect and sync' }).click();
    await expect(page).toHaveURL(/\/today/);
    await expect(page.getByTestId('closing-value')).toHaveText('€100.00');
    await page.getByRole('link', { name: 'Accounts', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Synthetic IBKR' })).toBeVisible();
    await expect(page.getByRole('main')).toContainText('€100.00');
  } finally {
    await unlink(config);
    await unlink(xml);
    await investor.remove();
  }
});
