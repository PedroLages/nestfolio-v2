import { D } from '../../domain/decimal.ts';
import { formatDayShort } from '../../domain/format.ts';
import type { DailyReview } from '../../server/review.server.ts';

export function selectionView(review: DailyReview) {
  return {
    day: review.day,
    scope: review.accounts.length === review.scope.length ? 'all' : review.scope.map((a) => a.slug).join(','),
    accounts: review.accounts.map(({ slug, name }) => ({ slug, name })),
    days: review.history.map(({ day, netInvestmentGain }) => {
      const gain = netInvestmentGain.amount === null ? null : new D(netInvestmentGain.amount);
      const sign = gain?.isNegative() ? '▼' : '▲';
      return { day, label: formatDayShort(day), result: gain ? `${sign} €${gain.abs().toFixed(0)}` : '—' };
    }),
    pendingDays:
      review.illustrative && review.latestCompletedDay === '2026-12-02'
        ? [...new Set([...review.pendingDays, '2026-12-03'])]
        : review.pendingDays,
  };
}
