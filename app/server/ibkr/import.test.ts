import test from 'node:test';
import assert from 'node:assert/strict';
import { reconcileCashReport } from './import.server.ts';

const identity = { accountId: 'SYNTHETIC', from: '2026-12-02', to: '2026-12-02' };
const opening = { day: '2026-12-01', cash: { EUR: '500' }, quantities: {} };
const closing = { day: '2026-12-02', cash: { EUR: '600' }, quantities: {} };
const xml = `<FlexQueryResponse type="AF"><FlexStatements count="1"><FlexStatement accountId="SYNTHETIC" fromDate="20261202" toDate="20261202" whenGenerated="20261203;070000">
<AccountInformation/><CashReport><CashReportCurrency accountId="SYNTHETIC" currency="EUR" levelOfDetail="Currency" fromDate="20261202" toDate="20261202" startingCash="500" endingCash="600"/></CashReport>
<StmtFunds/><OpenPositions/><Trades/><TradeTransfers/><CorporateActions/>
<CashTransactions><CashTransaction accountId="SYNTHETIC" type="Deposits/Withdrawals" transactionID="illustrative-01" reportDate="20261202" amount="100" currency="EUR"/></CashTransactions>
<Transfers/><SecuritiesInfo/></FlexStatement></FlexStatements></FlexQueryResponse>`;
test('read-only report matches independent opening and closing trade-date cash', () => {
  assert.deepEqual(reconcileCashReport(xml, identity, opening, closing), [
    { reference: 'illustrative-01', currency: 'EUR', amount: '100', day: '2026-12-02' },
  ]);
  assert.throws(() => reconcileCashReport(xml, identity, opening, { ...closing, cash: { EUR: '601' } }));
  assert.throws(() => reconcileCashReport(xml, { ...identity, accountId: 'ANOTHER' }, opening, closing));
});

test('a synthetic execution reconciles its commission and independent position', () => {
  const execution =
    '<Trade accountId="SYNTHETIC" assetCategory="STK" levelOfDetail="EXECUTION" multiplier="1" conid="123" currency="EUR" ibExecID="test-exec" tradeDate="20261202" ibCommissionCurrency="EUR" quantity="2" tradePrice="50" proceeds="-100" ibCommission="-1" taxes="0" netCash="-101"/>';
  const position =
    '<OpenPosition accountId="SYNTHETIC" levelOfDetail="SUMMARY" assetCategory="STK" multiplier="1" reportDate="20261202" conid="123" currency="EUR" position="2"/>';
  const report = xml
    .replace('<Trades/>', '<Trades>' + execution + '</Trades>')
    .replace('<OpenPositions/>', '<OpenPositions>' + position + '</OpenPositions>')
    .replace('endingCash="600"', 'endingCash="499"');
  const config = { ...identity, listings: { '123': { listing: 'EXAMPLE:TEST', currency: 'EUR' } } };
  const independent = { ...closing, cash: { EUR: '499' }, quantities: { '123': '2' } };
  assert.equal(reconcileCashReport(report, config, opening, independent)[1].amount, '-101');
  assert.throws(
    () => reconcileCashReport(report, config, opening, { ...independent, quantities: { '123': '3' } }),
    /Position controls/,
  );
});
test('a report cannot advance coverage over unreported days', () => {
  assert.throws(
    () => reconcileCashReport(xml, identity, { ...opening, day: '2026-11-28' }, closing),
    /date is unsupported/,
  );
});
