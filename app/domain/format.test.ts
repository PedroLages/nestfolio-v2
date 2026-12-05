import assert from 'node:assert/strict';
import test from 'node:test';
import { formatDayLong, formatDayShort, formatEur, formatPercent } from './format.ts';

test('EUR amounts round once to cents with grouping and a true minus sign', () => {
  assert.equal(formatEur('77928.4'), '€77,928.40');
  assert.equal(formatEur('467.6000152', { signed: true }), '+€467.60');
  assert.equal(formatEur('-44.8000152', { signed: true }), '−€44.80');
  assert.equal(formatEur('0', { signed: true }), '€0.00');
  assert.equal(formatEur('1000'), '€1,000.00');
  assert.equal(formatEur('0.125'), '€0.12'); // half-even, as the decimal module
  assert.equal(formatEur('-1234567.895'), '−€1,234,567.90');
});

test('percentages come from a ratio, signed and to two places', () => {
  assert.equal(formatPercent('0.005455'), '+0.55%');
  assert.equal(formatPercent('-0.0012'), '−0.12%');
  assert.equal(formatPercent('0'), '0.00%');
});

test('reporting days read as on the v4 boards', () => {
  assert.equal(formatDayShort('2026-12-02'), 'Wed 2 Dec');
  assert.equal(formatDayLong('2026-12-02'), 'Wednesday 2 December 2026');
});
