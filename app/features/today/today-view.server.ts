/**
 * Turns the daily review into Today's headline: finished strings only. The component renders
 * these and never does arithmetic (spec #15, ADR 0001).
 */
import { decimal } from '../../domain/decimal.ts';
import type { Metric } from '../../domain/daily-result.ts';
import { formatDayLong, formatDayShort, formatEur, formatPercent } from '../../domain/format.ts';
import type { DailyReview, ReviewAccount } from '../../server/review.server.ts';

export type Tone = 'gain' | 'loss' | 'neutral';
export type EquationTerm = { label: string; value: string; operator: '+' | '−' | '=' | null; operatorWord: string | null; tone: Tone | 'moved' | 'total' };

export type TodayView = {
  day: { iso: string; short: string; long: string; isLatest: boolean };
  scopeName: string;
  badge: string;
  hero:
    | {
        kind: 'result';
        title: string;
        gain: string;
        tone: Tone;
        timeWeightedReturn: string | null;
        timeWeightedLabel: string;
        closingValue: string;
        coverage: string | null;
        sentence: string;
        equation: EquationTerm[] | null;
      }
    | { kind: 'start'; title: string; closingValue: string; sentence: string }
    | { kind: 'unavailable'; title: string; closingValue: string | null; coverage: string | null; sentence: string };
};

const toneOf = (amount: string): Tone => {
  const value = decimal(amount);
  return value.isZero() ? 'neutral' : value.isNegative() ? 'loss' : 'gain';
};

function coverageLabel(metric: Metric, accounts: ReviewAccount[]): string | null {
  if (metric.status === 'complete') return null;
  const missing = accounts.filter(a => !metric.coverage.accountIds.includes(a.id)).map(a => a.name);
  const across = metric.coverage.accountIds.length
    ? `Across ${metric.coverage.accountIds.length} of ${metric.coverage.of} accounts`
    : `Supported by 0 of ${metric.coverage.of} accounts`;
  return `${across}. Waiting for ${missing.join(' and ')}.`;
}

function cashFlowSentence(review: DailyReview): string {
  const { result } = review;
  const flow = decimal(result.netExternalCashFlow.amount ?? '0');
  const change = decimal(result.changeInValue.amount ?? '0');
  const crossing = result.activity.filter(row => row.treatment === 'external_cash_flow');
  const internal = result.activity.filter(row => row.treatment === 'internal_transfer');
  const moved = change.isNegative() ? 'fell' : 'rose';
  const changeText = formatEur(change.abs().toFixed());

  if (!flow.isZero()) {
    const deposits = crossing.every(row => row.kind === 'deposit');
    const withdrawals = crossing.every(row => row.kind === 'withdrawal');
    const flowText = formatEur(flow.abs().toFixed());
    const cause = flow.isPositive()
      ? deposits ? `a ${flowText} deposit` : `${flowText} of money in`
      : withdrawals ? `a ${flowText} withdrawal` : `${flowText} of money out`;
    const compared = flow.isPositive() ? 'by more than the gain' : 'by less than the gain';
    const notPerformance = flow.isPositive() ? 'Money you add is not performance.' : 'Money you take out is not a loss.';
    return `Your balance ${moved} ${changeText}, ${compared}, because of ${cause}. ${notPerformance}`;
  }
  if (internal.length) {
    return `Your balance ${moved} ${changeText}, all of it from the market. A transfer between your own accounts isn't money in or out.`;
  }
  return `Your balance ${moved} ${changeText}, all of it from the market. No money moved.`;
}

function equation(review: DailyReview): EquationTerm[] | null {
  const { openingValue, netExternalCashFlow, netInvestmentGain, closingValue } = review.result;
  if (netInvestmentGain.status !== 'complete' || closingValue.status !== 'complete') return null;
  const flow = decimal(netExternalCashFlow.amount!);
  const gain = decimal(netInvestmentGain.amount!);
  const hasInternal = review.result.activity.some(row => row.treatment === 'internal_transfer');
  const flowLabel = flow.isZero() ? (hasInternal ? 'Transfers, net' : 'No money moved') : flow.isPositive() ? 'Money in' : 'Money out';
  return [
    { label: 'Opening value', value: formatEur(openingValue.amount!), operator: null, operatorWord: null, tone: 'neutral' },
    {
      label: flowLabel,
      value: formatEur(flow.abs().toFixed()),
      operator: flow.isNegative() ? '−' : '+',
      operatorWord: flow.isNegative() ? 'minus' : 'plus',
      tone: flow.isZero() ? 'neutral' : 'moved',
    },
    {
      label: gain.isNegative() ? 'Investment loss' : 'Investment gain',
      value: formatEur(gain.abs().toFixed()),
      operator: gain.isNegative() ? '−' : '+',
      operatorWord: gain.isNegative() ? 'minus' : 'plus',
      tone: toneOf(gain.toFixed()),
    },
    { label: 'Closing value', value: formatEur(closingValue.amount!), operator: '=', operatorWord: 'equals', tone: 'total' },
  ];
}

export function todayView(review: DailyReview): TodayView {
  const { result } = review;
  const all = review.scope.length === review.accounts.length;
  const day = {
    iso: review.day,
    short: formatDayShort(review.day),
    long: formatDayLong(review.day),
    isLatest: review.day === review.latestCompletedDay,
  };
  const scopeName = all ? 'All accounts' : review.scope.map(a => a.name).join(', ');
  const closing = result.closingValue.amount === null ? null : formatEur(result.closingValue.amount);

  if (result.previousDay === null && closing) {
    return {
      day, scopeName, badge: 'Verified baseline',
      hero: {
        kind: 'start',
        title: 'Starting value',
        closingValue: closing,
        sentence: 'Tracking starts here. Gains are measured from this value.',
      },
    };
  }

  const gain = result.netInvestmentGain;
  if (gain.amount === null) {
    return {
      day, scopeName, badge: 'Waiting for evidence',
      hero: {
        kind: 'unavailable',
        title: 'Gain pending',
        closingValue: closing,
        coverage: coverageLabel(result.closingValue, review.scope),
        sentence: 'Nothing is estimated, so the gain waits until every input for the day is in.',
      },
    };
  }

  const tone = toneOf(gain.amount);
  const twr = result.timeWeightedReturn.value;
  return {
    day, scopeName, badge: gain.status === 'complete' ? 'Verified close' : 'Partial close',
    hero: {
      kind: 'result',
      title: tone === 'loss' ? 'Net investment loss' : 'Net investment gain',
      gain: formatEur(gain.amount, { signed: true }),
      tone,
      timeWeightedReturn: twr === null ? null : formatPercent(twr),
      timeWeightedLabel: decimal(result.netExternalCashFlow.amount ?? '0').isZero()
        ? 'time-weighted return for the day'
        : 'time-weighted return for the day, adjusted for money moved',
      closingValue: closing ?? '—',
      coverage: coverageLabel(gain, review.scope),
      sentence: cashFlowSentence(review),
      equation: equation(review),
    },
  };
}
