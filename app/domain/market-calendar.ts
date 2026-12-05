/**
 * US exchange holidays (NYSE/Nasdaq full-day closures), so the day calendar can say why a weekday
 * has no prices. Pure date arithmetic on YYYY-MM-DD strings; no time zones are involved.
 */

const iso = (year: number, month: number, day: number) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
const weekday = (year: number, month: number, day: number) => new Date(Date.UTC(year, month - 1, day)).getUTCDay();

/** The n-th given weekday (0 = Sunday) of a month; n = -1 is the last. */
function nth(year: number, month: number, dow: number, n: number): string {
  if (n > 0) {
    const first = (dow - weekday(year, month, 1) + 7) % 7 + 1;
    return iso(year, month, first + (n - 1) * 7);
  }
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return iso(year, month, lastDay - ((weekday(year, month, lastDay) - dow + 7) % 7));
}

/** A fixed-date holiday moves to Friday when it falls on Saturday and to Monday on Sunday. */
function observed(year: number, month: number, day: number): string | null {
  const dow = weekday(year, month, day);
  if (dow === 6) return month === 1 && day === 1 ? null : iso(year, month, day - 1); // NYSE skips a Friday 31 Dec
  if (dow === 0) return iso(year, month, day + 1);
  return iso(year, month, day);
}

/** Easter Sunday (anonymous Gregorian algorithm). */
function easter(year: number): [number, number] {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  return [month, ((h + l - 7 * m + 114) % 31) + 1];
}

export function usMarketHolidays(year: number): Map<string, string> {
  const [em, ed] = easter(year);
  const goodFriday = new Date(Date.UTC(year, em - 1, ed - 2)).toISOString().slice(0, 10);
  const days: [string | null, string][] = [
    [observed(year, 1, 1), "New Year's Day"],
    [nth(year, 1, 1, 3), 'Martin Luther King Jr. Day'],
    [nth(year, 2, 1, 3), "Washington's Birthday"],
    [goodFriday, 'Good Friday'],
    [nth(year, 5, 1, -1), 'Memorial Day'],
    [observed(year, 6, 19), 'Juneteenth'],
    [observed(year, 7, 4), 'Independence Day'],
    [nth(year, 9, 1, 1), 'Labor Day'],
    [nth(year, 11, 4, 4), 'Thanksgiving'],
    [observed(year, 12, 25), 'Christmas'],
  ];
  return new Map(days.filter((d): d is [string, string] => d[0] !== null));
}

/** The holiday's name when US markets are closed on this weekday, else null. */
export function usMarketHoliday(day: string): string | null {
  return usMarketHolidays(Number(day.slice(0, 4))).get(day) ?? null;
}
