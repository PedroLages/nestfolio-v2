/**
 * Display formatting, run on the server so the browser receives finished strings and does no
 * arithmetic. Amounts round once, half-even, from the exact decimal result.
 * One format for every page: EUR totals and percentages to two places (spec #15, Formatting).
 */
import { D } from './decimal.ts';

const MINUS = '−';

function grouped(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatEur(amount: string, options: { signed?: boolean } = {}): string {
  const rounded = new D(amount).toDecimalPlaces(2, D.ROUND_HALF_EVEN);
  const [whole, fraction] = rounded.abs().toFixed(2).split('.');
  const sign = rounded.isZero() ? '' : rounded.isNegative() ? MINUS : options.signed ? '+' : '';
  return `${sign}€${grouped(whole)}.${fraction}`;
}

/** A ratio (0.005455) as a signed percentage (+0.55%). */
export function formatPercent(ratio: string): string {
  const rounded = new D(ratio).times(100).toDecimalPlaces(2, D.ROUND_HALF_EVEN);
  const sign = rounded.isZero() ? '' : rounded.isNegative() ? MINUS : '+';
  return `${sign}${rounded.abs().toFixed(2)}%`;
}

const shortDay = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const longDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const noon = (day: string) => new Date(`${day}T12:00:00Z`);

/** "Wed 2 Dec" */
export function formatDayShort(day: string): string {
  return shortDay.format(noon(day)).replace(',', '');
}

/** "Wednesday 2 December 2026" */
export function formatDayLong(day: string): string {
  return longDay.format(noon(day)).replace(',', '');
}
