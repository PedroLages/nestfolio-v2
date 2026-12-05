import assert from 'node:assert/strict';
import test from 'node:test';
import { amsterdamDate, latestCompletedDay, previousReportingDay } from './reporting-day.ts';

const sessions = [
  { day: '2026-11-30', closeReadyAt: new Date('2026-11-30T22:30:00+01:00') },
  { day: '2026-12-01', closeReadyAt: new Date('2026-12-01T22:30:00+01:00') },
  { day: '2026-12-02', closeReadyAt: new Date('2026-12-02T22:30:00+01:00') },
  { day: '2026-12-03', closeReadyAt: new Date('2026-12-03T22:30:00+01:00') },
];

test('reporting days follow the Europe/Amsterdam civil date, not UTC', () => {
  assert.equal(amsterdamDate(new Date('2026-12-02T23:30:00Z')), '2026-12-03');
  assert.equal(amsterdamDate(new Date('2026-07-01T22:30:00Z')), '2026-07-02'); // CEST
  assert.equal(amsterdamDate(new Date('2026-12-02T22:59:59Z')), '2026-12-02');
});

test('before the next close is ready, the latest completed day is the previous close', () => {
  assert.equal(latestCompletedDay(new Date('2026-12-03T10:00:00+01:00'), sessions), '2026-12-02');
  assert.equal(latestCompletedDay(new Date('2026-12-03T22:29:00+01:00'), sessions), '2026-12-02');
  assert.equal(latestCompletedDay(new Date('2026-12-03T22:30:00+01:00'), sessions), '2026-12-03');
});

test('days after the last published close stay on that close', () => {
  assert.equal(latestCompletedDay(new Date('2026-12-05T09:00:00+01:00'), sessions.slice(0, 3)), '2026-12-02');
  assert.equal(latestCompletedDay(new Date('2026-11-01T09:00:00+01:00'), sessions), null);
});

test('the previous reporting day is the previous session, skipping days without prices', () => {
  const days = ['2026-11-25', '2026-11-27', '2026-11-30'];
  assert.equal(previousReportingDay('2026-11-30', days), '2026-11-27');
  assert.equal(previousReportingDay('2026-11-27', days), '2026-11-25');
  assert.equal(previousReportingDay('2026-11-25', days), null);
});
