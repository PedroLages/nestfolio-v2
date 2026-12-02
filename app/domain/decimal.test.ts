import assert from 'node:assert/strict';
import test from 'node:test';
import { D, add, decimal, div, exactSplit, mul, str, sub, sum } from './decimal.ts';

test('preserves the original 108-digit quantity × price × FX reference', () => {
  const maximum = decimal('999999999999999999.999999999999999999');

  assert.equal(
    str(mul(mul(maximum, maximum), maximum)),
    '999999999999999999999999999999999997000000000000000000.000000000000000002999999999999999999999999999999999999',
  );
  assert.equal(str(mul(decimal('0.000000000000000001'), decimal('3000'))), '0.000000000000003');
});

test('rounds ordinary division once to 36 fractional places, including signed half-even ties', () => {
  const ties = [
    ['0.000000000000000001', '0'],
    ['0.000000000000000003', '0.000000000000000000000000000000000002'],
    ['-0.000000000000000003', '-0.000000000000000000000000000000000002'],
    ['0.000000000000000005', '0.000000000000000000000000000000000002'],
  ];

  assert.equal(str(div(decimal('1'), decimal('3'))), '0.333333333333333333333333333333333333');
  for (const [numerator, expected] of ties) {
    assert.equal(str(div(decimal(numerator), new D('2000000000000000000'))), expected);
  }
  assert.throws(() => div(decimal('1'), decimal('0')), { code: 'division_by_zero' });
});

test('accepts only plain decimal source strings within the 18+18 digit bounds', () => {
  for (const invalid of [
    '', ' 1', '1\n', '1e3', '+1', '.1', '01', '1.', '1,000', '0x10', 'Infinity',
    '1000000000000000000', '0.0000000000000000001',
  ]) {
    assert.throws(() => decimal(invalid, 'quantity'), {
      code: 'invalid_decimal',
      message: 'quantity must be a plain decimal with at most 18 integer and 18 fractional digits.',
    });
  }
  assert.throws(() => decimal(-1 as unknown as string), { code: 'invalid_decimal' });
  assert.throws(() => decimal('-1', 'price', 'nonnegative'), { code: 'invalid_sign' });
  assert.throws(() => decimal('0', 'quantity', 'positive'), { code: 'invalid_sign' });
  assert.equal(decimal('-0.00', 'quantity', 'nonnegative').isNegative(), false);
  assert.equal(str(decimal('0.017700')), '0.0177');
});

test('preserves exact balances and rejects results outside the derived envelope', () => {
  assert.equal(str(sum([decimal('0.1'), decimal('0.2'), decimal('0.0177')])), '0.3177');
  assert.equal(str(sub(decimal('301'), decimal('120.25'))), '180.75');

  const maximum = decimal('999999999999999999.999999999999999999');
  const triple = mul(mul(maximum, maximum), maximum);
  assert.throws(() => mul(triple, maximum), { code: 'derived_precision_exceeded' });

  const lastInteger = new D('9'.repeat(128));
  assert.equal(str(add(lastInteger, decimal('-1'))), '9'.repeat(127) + '8');
  assert.throws(() => add(lastInteger, decimal('1')), { code: 'derived_precision_exceeded' });
  assert.throws(() => mul(new D('1e-128'), decimal('0.1')), { code: 'derived_precision_exceeded' });
});

test('keeps split quantities exact and rejects nonrepresentable ratios', () => {
  const quantity = decimal('1');
  assert.equal(str(exactSplit(quantity, decimal('1'), decimal('40'))), '0.025');
  assert.equal(str(exactSplit(decimal('0.2'), decimal('3'), decimal('6'))), '0.1');
  assert.throws(() => exactSplit(quantity, decimal('1'), decimal('3')), {
    code: 'unresolved_split_quantity',
  });
  assert.throws(() => exactSplit(quantity, decimal('1.5'), decimal('2')), {
    code: 'invalid_split',
  });
  assert.throws(() => exactSplit(quantity, decimal('1'), decimal('0')), {
    code: 'invalid_split',
  });
});
