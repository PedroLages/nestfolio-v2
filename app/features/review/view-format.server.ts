import { D, type Dec } from '../../domain/decimal.ts';
import { formatDayShort, formatEur, formatPercent } from '../../domain/format.ts';
import type { ReviewAccount } from '../../server/review.server.ts';

/** Display helpers shared by the v4 page view models. They produce finished strings only. */

export type Tone = 'gain' | 'loss' | 'neutral';

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const utc = (day: string) => new Date(`${day}T12:00:00Z`);
/** "Wednesday 2 December" */
export const dayLong = (day: string) => `${WEEKDAYS[utc(day).getUTCDay()]} ${utc(day).getUTCDate()} ${MONTHS[utc(day).getUTCMonth()]}`;
/** "Wed 2 Dec" */
export const dayShort = formatDayShort;
/** "2 Dec" */
export const dayMonth = (day: string) => `${utc(day).getUTCDate()} ${MONTHS[utc(day).getUTCMonth()].slice(0, 3)}`;

export const dec = (value: string | Dec | null | undefined) => (value == null ? null : new D(value));
export const money = (amount: string | Dec, signed = false) => formatEur(typeof amount === 'string' ? amount : amount.toFixed(), { signed });
export const toneOf = (value: Dec | null): Tone => (!value || value.isZero() ? 'neutral' : value.isNegative() ? 'loss' : 'gain');
export const arrow = (value: Dec | null) => (!value ? '' : value.isNegative() ? '▼' : value.isPositive() ? '▲' : '');
/** "▲ +€422.80"; zero reads "€0.00" without an arrow. */
export const signedMoney = (value: Dec) => (value.isZero() ? money(value) : `${arrow(value)} ${money(value, true)}`);
/** "▲ +0.55%" */
export const signedPct = (ratio: Dec) => (ratio.isZero() ? formatPercent('0') : `${arrow(ratio)} ${formatPercent(ratio.toFixed())}`);
/** "32.1%" */
export const share = (part: Dec, whole: Dec) => (whole.isZero() ? '—' : `${part.div(whole).times(100).toFixed(1)}%`);
export const usd = (price: string | Dec, currency = 'USD') => {
  const n = new D(price);
  const symbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : `${currency} `;
  const [whole, cents] = n.abs().toFixed(2).split('.');
  return `${n.isNegative() ? '−' : ''}${symbol}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${cents}`;
};
/** Quantity as the board writes it: whole shares plainly, fractions up to five places. */
export const quantity = (value: Dec) => {
  const fixed = value.toFixed(5).replace(/\.?0+$/, '');
  const [whole, frac] = fixed.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (frac ? '.' + frac : '');
};

/** "Read-only connection · synced" or "CSV import · confirmed through Wed 2 Dec" */
export const accountSource = (account: ReviewAccount, confirmed = true) =>
  account.sourceKind === 'connection'
    ? `${account.sourceLabel} · synced`
    : `${account.sourceLabel} · ${confirmed ? 'confirmed ' : ''}through ${account.confirmedThrough ? formatDayShort(account.confirmedThrough) : '—'}`;
