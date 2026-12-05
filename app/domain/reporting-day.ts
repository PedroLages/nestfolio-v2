/**
 * Reporting calendar: Europe/Amsterdam civil dates. A reporting day is completed once its close
 * is ready in the pinned market data revision (every closing price and rate is in, so numbers
 * never change after the investor has seen them).
 */
export const REPORTING_TIME_ZONE = 'Europe/Amsterdam';

const civil = new Intl.DateTimeFormat('en-CA', {
  timeZone: REPORTING_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** The Europe/Amsterdam civil date of an instant, as YYYY-MM-DD. */
export function amsterdamDate(instant: Date): string {
  return civil.format(instant);
}

export type MarketSession = { day: string; closeReadyAt: Date };

/** The latest day whose close is ready at `now`, or null before the first close. */
export function latestCompletedDay(now: Date, sessions: MarketSession[]): string | null {
  const today = amsterdamDate(now);
  let latest: string | null = null;
  for (const session of sessions) {
    if (session.closeReadyAt.getTime() > now.getTime() || session.day > today) continue;
    if (latest === null || session.day > latest) latest = session.day;
  }
  return latest;
}

/** The reporting day before `day` among the days with a close, or null at the first. */
export function previousReportingDay(day: string, sessionDays: string[]): string | null {
  let previous: string | null = null;
  for (const candidate of sessionDays) {
    if (candidate < day && (previous === null || candidate > previous)) previous = candidate;
  }
  return previous;
}

const ISO_DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** True for a real calendar date written as YYYY-MM-DD. */
export function isIsoDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return date.toISOString().slice(0, 10) === value;
}
