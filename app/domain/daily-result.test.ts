import assert from 'node:assert/strict';
import test from 'node:test';
import { scopedDailyResult } from './daily-result.ts';
import { D } from './decimal.ts';
import { portfolioSample } from '../sample/portfolio.ts';
import { dailyResultInput } from '../sample/input.ts';

// Expected figures are the v4 board's and the spec's (#15 Testing Decisions), not recomputed here.
const sample = portfolioSample();
/** Display precision: the board's figures are rounded once to cents; the core keeps exact values. */
const cents = (amount: string | null) => (amount === null ? null : new D(amount).toFixed(2));
const result = (day: string, scope = ['brokerage', 'retirement']) =>
  scopedDailyResult(dailyResultInput(sample, day, scope));

test('2 Dec across all accounts: the €1,000.00 deposit reconciles and is not counted as gain', () => {
  const r = result('2026-12-02');
  assert.equal(r.openingValue.amount, '76505.6');
  assert.equal(r.netExternalCashFlow.amount, '1000');
  assert.equal(r.netInvestmentGain.amount, '422.8');
  assert.equal(r.closingValue.amount, '77928.4');
  assert.equal(r.changeInValue.amount, '1422.8');
  assert.equal(r.closingValue.status, 'complete');
  assert.deepEqual(r.netInvestmentGain.coverage, { accountIds: ['brokerage', 'retirement'], of: 2 });
});

test('2 Dec time-weighted return is +0.55% after removing the deposit', () => {
  const twr = result('2026-12-02').timeWeightedReturn;
  assert.equal(twr.status, 'complete');
  // (77,928.40) / (76,505.60 + 1,000.00) − 1
  assert.equal(twr.value!.slice(0, 8), '0.005455');
});

test('1 Dec: the €300.00 Retirement → Brokerage transfer is internal across all accounts', () => {
  const r = result('2026-12-01');
  assert.equal(r.netInvestmentGain.amount, '291.4');
  assert.equal(r.netExternalCashFlow.amount, '0');
  assert.deepEqual(
    r.activity.map((row) => [row.accountId, row.amount, row.treatment]),
    [
      ['retirement', '-300', 'internal_transfer'],
      ['brokerage', '300', 'internal_transfer'],
    ],
  );
});

test('the transfer is money in or out in either single-account view', () => {
  assert.equal(result('2026-12-01', ['brokerage']).netExternalCashFlow.amount, '300');
  assert.equal(result('2026-12-01', ['retirement']).netExternalCashFlow.amount, '-300');
  assert.equal(result('2026-12-01', ['brokerage']).activity[0].treatment, 'external_cash_flow');
});

test('2 Dec per account: Brokerage €42,034.00 +€467.60, Retirement €35,894.40 −€44.80', () => {
  const r = result('2026-12-02');
  assert.deepEqual(
    r.accounts.map((a) => [a.accountId, cents(a.closingValue.amount), cents(a.netInvestmentGain.amount)]),
    [
      ['brokerage', '42034.00', '467.60'],
      ['retirement', '35894.40', '-44.80'],
    ],
  );
});

test('contributions are grouped by instrument and add up to the gain', () => {
  const r = result('2026-12-02');
  const nvidia = r.contributions.find((c) => c.instrumentId === 'NVDA')!;
  const tesla = r.contributions.find((c) => c.instrumentId === 'TSLA')!;
  assert.equal(nvidia.gain, '240');
  assert.equal(tesla.gain, '-184.8');
  const voo = r.contributions.find((c) => c.instrumentId === 'VOO')!;
  assert.deepEqual(
    voo.accounts.map((a) => a.accountId),
    ['brokerage', 'retirement'],
  );
});

test('a missing close withholds the account and labels the supported subtotal with its coverage', () => {
  const input = dailyResultInput(sample, '2026-12-02', ['brokerage', 'retirement']);
  input.marketData.closes = input.marketData.closes.filter(
    (close) => !(close.instrumentId === 'AAPL' && close.day === '2026-12-02'),
  );
  const r = scopedDailyResult(input);
  assert.equal(r.closingValue.status, 'partial');
  assert.equal(r.closingValue.amount, '42034');
  assert.deepEqual(r.closingValue.coverage, { accountIds: ['brokerage'], of: 2 });
  assert.deepEqual(r.closingValue.missing, [
    { accountId: 'retirement', input: 'closing_price', instrumentId: 'AAPL', day: '2026-12-02' },
  ]);
  assert.equal(cents(r.netInvestmentGain.amount), '467.60');
  assert.equal(r.timeWeightedReturn.status, 'partial');
  // The withheld account's positions keep their quantities but get no value.
  assert.ok(r.contributions.every((c) => c.accounts.every((a) => a.accountId === 'brokerage')));
  assert.deepEqual(
    r.unvalued.map((u) => u.instrumentId).sort(),
    ['AAPL', 'AVGO', 'MU', 'PLTR', 'TSM', 'VOO'],
  );
  assert.ok(r.unvalued.every((u) => u.accountId === 'retirement'));
  assert.equal(r.unvalued.find((u) => u.instrumentId === 'AAPL')?.quantity, '50');
  assert.deepEqual(result('2026-12-02').unvalued, []);
});

test('a missing exchange rate names the currency and withholds every account holding it', () => {
  const input = dailyResultInput(sample, '2026-12-02', ['brokerage', 'retirement']);
  input.marketData.fxRates = input.marketData.fxRates.filter((rate) => rate.day !== '2026-12-02');
  const r = scopedDailyResult(input);
  assert.equal(r.closingValue.status, 'unavailable');
  assert.equal(r.closingValue.amount, null);
  assert.deepEqual(
    r.closingValue.missing.map((m) => [m.accountId, m.input, m.currency]),
    [
      ['brokerage', 'fx_rate', 'USD'],
      ['retirement', 'fx_rate', 'USD'],
    ],
  );
  assert.equal(r.timeWeightedReturn.value, null);
});

test('the opening boundary day is a starting value with no gain', () => {
  const r = scopedDailyResult(dailyResultInput(sample, '2026-11-30', ['brokerage', 'retirement']));
  assert.equal(r.previousDay, null);
  assert.equal(r.closingValue.amount, '76214.2');
  assert.equal(r.netInvestmentGain.status, 'unavailable');
  assert.deepEqual(
    r.netInvestmentGain.missing.map((m) => m.input),
    ['previous_close', 'previous_close'],
  );
});

test('evidence lists the ledger revisions and market observations behind the result', () => {
  const r = result('2026-12-02');
  assert.deepEqual(r.evidence.ledgerRevisionIds, ['rev:LINK-042']);
  assert.ok(r.evidence.marketObservationIds.includes('close:NVDA:2026-12-02'));
  assert.ok(r.evidence.marketObservationIds.includes('fx:USD:EUR:2026-12-01'));
});

test('foreign deposits use their EUR value for external flows and investment gain', () => {
  const input = dailyResultInput(sample, '2026-12-02', ['brokerage', 'retirement']);
  const deposit = input.ledger.find((event) => event.kind === 'deposit' && event.day === input.day)!;
  deposit.cashAmount = '1250';
  deposit.currency = 'USD';
  const review = scopedDailyResult(input);
  assert.equal(review.netExternalCashFlow.amount, '1000');
  assert.equal(review.netInvestmentGain.amount, '422.8');
  assert.equal(review.timeWeightedReturn.value, result(input.day).timeWeightedReturn.value);
});

test('confirmed zero cash needs no exchange rate', () => {
  const input = dailyResultInput(sample, '2026-12-02', ['brokerage', 'retirement']);
  input.accounts[0].openingBoundary!.cash.push({ currency: 'JPY', amount: '0' });
  assert.equal(scopedDailyResult(input).closingValue.amount, '77928.4');
});

test('a transfer without its other leg leaves the affected gain pending', () => {
  const input = dailyResultInput(sample, '2026-12-01', ['retirement']);
  input.ledger = input.ledger.filter((event) => event.accountId === 'retirement');
  const review = scopedDailyResult(input);
  assert.equal(cents(review.closingValue.amount), '35939.20');
  assert.equal(review.netInvestmentGain.amount, null);
  assert.equal(review.activity[0].treatment, 'pending');
});

test('buying and selling changes quantity and cash without counting trade proceeds as external flow', () => {
  const input = dailyResultInput(sample, '2026-12-02', ['brokerage']);
  input.ledger.push({
    eventId: 'purchase',
    revisionId: 'purchase-r1',
    kind: 'trade',
    day: input.day,
    accountId: 'brokerage',
    currency: 'USD',
    cashAmount: '-181',
    instrumentId: 'NVDA',
    quantity: '1',
    counterpartEventId: null,
  });
  const result = scopedDailyResult(input);
  assert.equal(result.netExternalCashFlow.amount, '1000');
  // One extra share marked at USD 190.50, less USD 181 including commission, at 0.80 EUR/USD.
  assert.equal(cents(result.netInvestmentGain.amount), '475.20');
  assert.equal(cents(result.contributions.find((c) => c.instrumentId === 'NVDA')!.gain), '247.60');
});
