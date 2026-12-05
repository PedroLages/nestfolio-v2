import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usMarketHoliday, usMarketHolidays } from './market-calendar.ts';

test('2026 US market holidays match the exchange calendar', () => {
  assert.deepEqual([...usMarketHolidays(2026).keys()], [
    '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25',
    '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26', '2026-12-25',
  ]);
});

test('Thanksgiving 2026 is a holiday; the day after is not', () => {
  assert.equal(usMarketHoliday('2026-11-26'), 'Thanksgiving');
  assert.equal(usMarketHoliday('2026-11-27'), null);
});
