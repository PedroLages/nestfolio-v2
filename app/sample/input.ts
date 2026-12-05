/**
 * Builds the financial core's input straight from a sample definition, with readable ids
 * (account slugs, symbols, source event ids). Used by core tests; the app loads the same shape
 * from the database (app/server/review.server.ts).
 */
import type { DailyResultInput } from '../domain/daily-result.ts';
import { previousReportingDay } from '../domain/reporting-day.ts';
import type { Sample } from './portfolio.ts';

export function dailyResultInput(sample: Sample, day: string, scope: string[]): DailyResultInput {
  const eventId = new Map(sample.ledger.map(e => [`${e.account}|${e.sourceEventId}`, e.sourceEventId]));
  return {
    day,
    previousDay: previousReportingDay(day, sample.marketData.sessions.map(s => s.day)),
    reportingCurrency: 'EUR',
    scope,
    accounts: sample.accounts.map(account => {
      const boundary = sample.openingBoundaries.find(b => b.account === account.slug);
      return {
        id: account.slug,
        openingBoundary: boundary
          ? {
              day: boundary.day,
              holdings: boundary.holdings.map(h => ({ instrumentId: h.symbol, quantity: h.quantity })),
              cash: boundary.cash,
            }
          : null,
      };
    }),
    instruments: sample.instruments.map(i => ({ id: i.symbol, currency: i.currency })),
    ledger: sample.ledger.map(e => ({
      eventId: eventId.get(`${e.account}|${e.sourceEventId}`)!,
      revisionId: `rev:${e.sourceEventId}`,
      accountId: e.account,
      kind: e.kind,
      day: e.day,
      cashAmount: e.cashAmount,
      currency: e.currency,
      counterpartEventId: e.counterpart,
    })),
    marketData: {
      closes: sample.marketData.closes.map(c => ({
        id: `close:${c.symbol}:${c.day}`, instrumentId: c.symbol, day: c.day, price: c.price, currency: c.currency,
      })),
      fxRates: sample.marketData.fxRates.map(r => ({
        id: `fx:${r.base}:${r.quote}:${r.day}`, base: r.base, quote: r.quote, day: r.day, rate: r.rate,
      })),
    },
  };
}
