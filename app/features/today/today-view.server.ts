/**
 * Turns the daily review into Today as drawn on the v4 Today board: finished strings and plotting
 * coordinates only. Components render these and never do arithmetic on money (spec #15, ADR 0001).
 */
import { D, decimal, type Dec } from '../../domain/decimal.ts';
import { scopedDailyResult, type ActivityRow, type Metric, type ScopedDailyResult } from '../../domain/daily-result.ts';
import { formatDayShort, formatEur, formatPercent } from '../../domain/format.ts';
import { usMarketHoliday } from '../../domain/market-calendar.ts';
import type { DailyReview, ReviewAccount } from '../../server/review.server.ts';
import { holdingMark, type HoldingMark } from '../review/logos.ts';
import { selectionView } from '../review/selection-view.server.ts';

export type Tone = 'gain' | 'loss' | 'neutral';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const utc = (day: string) => new Date(`${day}T12:00:00Z`);
const shift = (day: string, n: number) => {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** "Wednesday 2 December" — the board's long day, without the year. */
export const dayLong = (day: string) => {
  const d = utc(day);
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};
/** "2 Dec" — chart axis labels. */
const dayAxis = (day: string) => `${utc(day).getUTCDate()} ${MONTHS[utc(day).getUTCMonth()].slice(0, 3)}`;

const money = (amount: string | Dec, signed = false) => formatEur(typeof amount === 'string' ? amount : amount.toFixed(), { signed });
const toneOf = (value: Dec): Tone => (value.isZero() ? 'neutral' : value.isNegative() ? 'loss' : 'gain');
const arrow = (value: Dec) => (value.isNegative() ? '▼' : value.isPositive() ? '▲' : '');
/** "▲ +€422.80" — a market result always carries its arrow (board vocabulary). */
const result = (value: Dec) => `${value.isNegative() ? '▼' : '▲'} ${money(value, true)}`;
const pct = (ratio: Dec) => formatPercent(ratio.toFixed());

/** Daily time-weighted return as the board shows it: gain ÷ (opening value + half the day's flow). */
function dayReturn(r: ScopedDailyResult): Dec | null {
  return r.timeWeightedReturn.value === null ? null : new D(r.timeWeightedReturn.value);
}

function counterpartAccount(review: DailyReview, row: ActivityRow): ReviewAccount | undefined {
  const event = review.inputs.ledger.find((e) => e.eventId === row.eventId);
  const other = event?.counterpartEventId ? review.inputs.ledger.find((e) => e.eventId === event.counterpartEventId) : undefined;
  return other ? review.accounts.find((a) => a.id === other.accountId) : undefined;
}

export type ReconTerm = { label: string; value: string; operator: string; operatorWord: string; tone: Tone | 'moved' | 'muted' | 'total' };
export type CalendarCell = {
  day: string;
  n: number;
  kind: 'closed' | 'start' | 'closing' | 'holiday' | 'weekend' | 'none' | 'future';
  pickable: boolean;
  tone: Tone;
  sub: string;
  subHidden: string;
  label: string;
  labelHidden: string;
  title: string;
  noteHead: string;
  noteHeadHidden: string;
  noteBody: string;
};
export type MoverRow = HoldingMark & {
  symbol: string;
  name: string;
  accounts: string;
  price: string;
  priceTone: Tone;
  value: string;
  weight: string;
  weightBar: string;
  contribution: string;
  tone: Tone;
};
export type FieldHolding = HoldingMark & {
  symbol: string;
  name: string;
  side: 'gain' | 'loss';
  amount: string;
  move: string;
  share: string;
  aria: string;
  open: string;
  heldIn: string;
  /** Contribution width, % of the track (each side spans 50%). */
  width: number;
  /** By cause: width is the position at the open, height the price move (% of the track). */
  causeWidth: number;
  causeHeight: number;
};

function accountResult(review: DailyReview, accountId: string, day: string, previousDay: string | null) {
  return scopedDailyResult({ ...review.inputs, day, previousDay, scope: [accountId] });
}

function reconciliation(review: DailyReview, r: ScopedDailyResult) {
  const flow = decimal(r.netExternalCashFlow.amount ?? '0');
  const gain = decimal(r.netInvestmentGain.amount ?? '0');
  const internal = r.activity.filter((row) => row.treatment === 'internal_transfer');
  const transferLegs = r.activity.filter((row) => row.kind === 'transfer' && row.treatment === 'external_cash_flow');
  const isTransfer = transferLegs.length > 0 || internal.length > 0;
  const tone = toneOf(gain);
  const terms: ReconTerm[] = [
    { label: 'Opening value', value: money(r.openingValue.amount ?? '0'), operator: '', operatorWord: '', tone: 'neutral' },
    {
      label: isTransfer ? (flow.isZero() ? 'Transfers, net' : 'Money you moved · transfer') : flow.isZero() ? 'No money moved' : 'Money you moved',
      value: money(flow.abs()) + (flow.isPositive() ? ' in' : flow.isNegative() ? ' out' : ''),
      operator: flow.isNegative() ? '−' : '+',
      operatorWord: flow.isNegative() ? 'minus' : 'plus',
      tone: flow.isZero() ? 'muted' : 'moved',
    },
    { label: 'Market result', value: money(gain.abs()), operator: gain.isNegative() ? '−' : '+', operatorWord: gain.isNegative() ? 'minus' : 'plus', tone },
    { label: 'Closing value', value: money(r.closingValue.amount ?? '0'), operator: '=', operatorWord: 'equals', tone: 'total' },
  ];

  // The signed bar: violet is money moved, green/vermilion the market, hatched the part of a deposit the market took back.
  let a = new D(0), b = new D(0), c = new D(0);
  if (!gain.isNegative()) { a = flow.abs(); b = gain; }
  else if (flow.isPositive()) { c = D.min(gain.abs(), flow); a = flow.minus(c); b = gain.abs().minus(c); }
  else { a = flow.abs(); b = gain.abs(); }
  const span = a.plus(b).plus(c);
  const width = (v: Dec) => (span.isZero() ? 0 : v.div(span).times(100).toDecimalPlaces(2).toNumber());
  const bar = [
    { role: 'moved', width: width(a), gap: false },
    { role: 'taken', width: width(c), gap: !c.isZero() && !a.isZero() },
    { role: tone === 'loss' ? 'loss' : 'gain', width: width(b), gap: !b.isZero() && !(a.isZero() && c.isZero()) },
  ];
  const transferAmount = money(internal[0] ? decimal(internal[0].amount).abs() : transferLegs[0] ? decimal(transferLegs[0].amount).abs() : '0');
  let note = "The bar is the day's change in value. Violet is money you moved; it never counts as performance.";
  if (!c.isZero()) note += ' Hatched is the part the market took back.';
  if (flow.isZero())
    note = internal.length && tone !== 'loss'
      ? `The bar is the day's change in value: all of it from the market. The ${transferAmount} transfer between your accounts nets to zero.`
      : "The bar is the day's change in value: all of it from the market. No money moved.";
  if (!flow.isZero() && transferLegs.length) {
    const other = counterpartAccount(review, transferLegs[0]);
    note = `The bar is the day's change in value. Violet is the transfer ${flow.isPositive() ? 'from' : 'to'} ${other?.name ?? 'another account'}; it never counts as performance.`;
  }
  const returnLabel = flow.isZero()
    ? 'Return'
    : transferLegs.length
      ? `Return, adjusted for the transfer ${flow.isPositive() ? 'in' : 'out'}`
      : `Return, adjusted for the money you moved ${flow.isPositive() ? 'in' : 'out'}`;
  return { terms, bar, note, returnLabel };
}

function story(review: DailyReview, r: ScopedDailyResult, isAll: boolean): string {
  const flow = decimal(r.netExternalCashFlow.amount ?? '0');
  const internal = r.activity.filter((row) => row.treatment === 'internal_transfer' && decimal(row.amount).isNegative());
  const legs = r.activity.filter((row) => row.kind === 'transfer' && row.treatment === 'external_cash_flow');
  if (internal.length && isAll) {
    const gains = r.accounts.map((a) => ({ name: review.accounts.find((x) => x.id === a.accountId)!.name, gain: decimal(a.netInvestmentGain.amount ?? '0') }));
    const verb = gains.every((g) => !g.gain.isNegative()) ? 'rose' : gains.every((g) => g.gain.isNegative()) ? 'fell' : 'moved apart';
    const who = gains.length === 2 ? 'Both accounts' : `All ${gains.length} accounts`;
    const from = review.accounts.find((a) => a.id === internal[0].accountId)!.name;
    const to = counterpartAccount(review, internal[0])?.name ?? 'another account';
    return `${who} ${verb}: ${gains.map((g) => `${g.name} ${money(g.gain, true)}`).join(', ')}. You moved ${money(decimal(internal[0].amount).abs())} from ${from} to ${to}; a transfer between your own accounts isn't money in or out.`;
  }
  const gain = decimal(r.netInvestmentGain.amount ?? '0');
  if (legs.length && review.scope.length === 1) {
    const leg = legs[0];
    const amount = money(decimal(leg.amount).abs());
    const other = counterpartAccount(review, leg)?.name ?? 'another account';
    const earned = `${review.scope[0].name} ${gain.isNegative() ? 'lost' : 'earned'} ${money(gain, true)}.`;
    return decimal(leg.amount).isPositive()
      ? `${earned} The ${amount} that arrived from ${other} is a transfer, not performance.`
      : `${earned} The ${amount} sent to ${other} is a transfer, not a loss.`;
  }
  const named = r.contributions
    .filter((c) => c.gain !== null)
    .map((c) => ({ name: review.inputs.instruments.find((i) => i.id === c.instrumentId)!.name!, gain: new D(c.gain!) }));
  const ups = named.filter((n) => n.gain.isPositive()).sort((x, y) => y.gain.cmp(x.gain));
  const downs = named.filter((n) => n.gain.isNegative()).sort((x, y) => x.gain.cmp(y.gain));
  let text: string;
  if (!gain.isNegative())
    text = ups[0] ? `${ups[0].name} led the day at ${money(ups[0].gain, true)}${downs[0] ? `, while ${downs[0].name} gave back ${money(downs[0].gain.abs())}` : ''}.` : 'No holding moved.';
  else
    text = downs.length > 1
      ? `${downs[0].name} (${money(downs[0].gain, true)}) and ${downs[1].name} (${money(downs[1].gain, true)}) outweighed ${ups[0]?.name ?? 'the gains'}${ups[0] ? ` (${money(ups[0].gain, true)})` : ''}.`
      : `${downs[0]?.name ?? 'The market'} took ${money(gain.abs())} off the day.`;
  text += flow.isZero()
    ? ' No money moved in or out.'
    : ` The ${money(flow.abs())} you ${flow.isPositive() ? 'added' : 'took out'} is money you moved ${flow.isPositive() ? 'in' : 'out'}, not performance.`;
  return text;
}

function coverage(metric: Metric, scope: ReviewAccount[], review: DailyReview) {
  if (metric.status === 'complete') return null;
  const missing = scope.filter((a) => !metric.coverage.accountIds.includes(a.id));
  const reasons = metric.missing.map((m) => {
    const account = scope.find((a) => a.id === m.accountId)?.name ?? 'An account';
    const instrument = review.inputs.instruments.find((i) => i.id === m.instrumentId);
    if (m.input === 'closing_price') return `${account}: no close for ${instrument?.name ?? 'a holding'} on ${formatDayShort(m.day)}`;
    if (m.input === 'fx_rate') return `${account}: no ${m.currency ?? 'USD'}/EUR rate for ${formatDayShort(m.day)}`;
    if (m.input === 'unclassified_cash_movement') return `${account}: a cash movement waits for you to say what it is`;
    if (m.input === 'previous_close' || m.input === 'activity_coverage') return `${account}: not confirmed through ${formatDayShort(m.day)}`;
    return `${account}: ${m.input.replaceAll('_', ' ')} for ${formatDayShort(m.day)}`;
  });
  return {
    across: `across ${metric.coverage.accountIds.length} of ${metric.coverage.of} accounts`,
    waiting: missing.map((a) => a.name),
    reasons: [...new Set(reasons)],
  };
}

const dayMonth = (day: string) => `${Number(day.slice(8))} ${MONTHS[utc(day).getUTCMonth()].slice(0, 3)}`;

export function todayView(review: DailyReview) {
  const { result: r, scope, accounts, history } = review;
  const isAll = scope.length === accounts.length;
  const days = history.map((h) => h.day);
  const index = days.indexOf(review.day);
  const first = days[0];
  const latest = review.latestCompletedDay;
  const isBase = r.previousDay === null;
  const short = formatDayShort(review.day);
  const pendingDays = selectionView(review).pendingDays;
  const pendingAfter = pendingDays.filter((d) => d > latest).sort();
  const scopeName = isAll ? 'All accounts' : scope.map((a) => a.name).join(', ');
  const scopeMono = isAll ? 'ALL' : scope.length === 1 ? scope[0].monogram : String(scope.length);

  // ---- hero
  const gain = r.netInvestmentGain.amount === null ? null : new D(r.netInvestmentGain.amount);
  const closing = r.closingValue.amount === null ? null : new D(r.closingValue.amount);
  const recon = isBase || gain === null ? null : reconciliation(review, r);
  const ret = dayReturn(r);
  const gainCoverage = isBase ? null : coverage(r.netInvestmentGain, scope, review);
  const hero = {
    kind: isBase ? ('start' as const) : gain === null ? ('pending' as const) : ('result' as const),
    title: isBase ? 'Starting value' : gain === null ? 'Market result pending' : review.day === latest ? 'Market result today' : `Market result · ${short}`,
    arrow: gain && !isBase ? arrow(gain) : '',
    figure: isBase ? (closing ? money(closing) : '—') : gain ? money(gain, true) : closing ? money(closing) : '—',
    tone: isBase || gain === null ? ('neutral' as Tone) : toneOf(gain),
    ret: !isBase && ret ? `${arrow(gain!)} ${pct(ret)}`.trim() : null,
    retLabel: recon?.returnLabel ?? 'Return',
    story: isBase
      ? `Tracking starts here. Every holding and cash balance was confirmed at the ${short} close, so market results are measured from this value.`
      : gain === null
        ? 'Nothing is estimated, so the market result waits until every input for the day is in.'
        : story(review, r, isAll),
    baseNote: isBase && days[1] ? `From ${formatDayShort(days[1])}, every day reads as one sum: opening value + money you moved + market result = closing value.` : null,
    recon: recon?.terms ?? null,
    bar: recon?.bar ?? null,
    barNote: recon?.note ?? null,
    coverage: gainCoverage
      ? {
          supported: gain ? `${result(gain)} ${gainCoverage.across}` : null,
          waiting: gainCoverage.waiting.length ? `Waiting for ${gainCoverage.waiting.join(' and ')}.` : null,
          reasons: gainCoverage.reasons,
        }
      : null,
    badge: isBase ? 'Confirmed baseline' : r.netInvestmentGain.status === 'complete' ? 'Confirmed close' : gain === null ? 'Waiting for evidence' : 'Partial close',
    badgeWaiting: !isBase && r.netInvestmentGain.status !== 'complete',
  };

  // ---- what the numbers rest on
  const priced = r.contributions.length;
  const missingPrices = r.closingValue.missing.filter((m) => m.input === 'closing_price').length;
  const fx = review.inputs.marketData.fxRates.find((f) => f.day === review.day && f.base === 'USD');
  const usesUsd = review.inputs.instruments.some((i) => i.currency === 'USD' && r.contributions.some((c) => c.instrumentId === i.id));
  const sourceDetail = (a: ReviewAccount) =>
    a.sourceKind === 'connection' ? `${isAll ? a.name + ' synced' : 'Read-only connection synced'}` : `${isAll ? a.name + ' CSV' : 'CSV import'} covers ${short}`;
  const stale = scope.filter((a) => !a.confirmedThrough || a.confirmedThrough < review.day);
  const flows = r.activity.filter((row) => row.treatment === 'external_cash_flow' && row.kind !== 'transfer');
  const transfers = r.activity.filter((row) => row.kind === 'transfer' && decimal(row.amount).isNegative());
  const unclassified = r.activity.filter((row) => row.treatment === 'pending');
  type Check = { title: string; detail: string; ok: boolean };
  const checks: Check[] = isBase
    ? [
        { title: 'Holdings confirmed', detail: `Every position matched to its source at the ${short} close`, ok: true },
        { title: 'Cash confirmed', detail: isAll ? `${scope.map((a) => a.name).join(' and ')} balances` : `${scope[0].name} balance`, ok: true },
        { title: 'Starting value set', detail: 'Market results are measured from this value', ok: true },
      ]
    : [
        missingPrices
          ? { title: `${priced - missingPrices} of ${priced} closing prices`, detail: gainCoverage?.reasons.join(' · ') ?? `Missing closes for ${short}`, ok: false }
          : { title: `${priced} closing prices`, detail: `Regular-session closes for ${short}`, ok: true },
        ...(usesUsd
          ? [fx
              ? { title: `USD → EUR ${new D(fx.rate).toFixed(4)}`, detail: `${short} fixing, applied to every US listing`, ok: true }
              : { title: 'USD → EUR rate missing', detail: `No ${short} fixing yet, so US listings can't be valued`, ok: false }]
          : []),
        stale.length
          ? { title: `${stale.map((a) => a.name).join(' and ')} not up to date`, detail: stale.map((a) => `${a.name} confirmed through ${a.confirmedThrough ? formatDayShort(a.confirmedThrough) : 'no close yet'}`).join(' · '), ok: false }
          : { title: scope.length > 1 ? (scope.length === 2 ? 'Both sources up to date' : 'Every source up to date') : `${scope[0].name} up to date`, detail: scope.map(sourceDetail).join(' · '), ok: true },
        unclassified.length
          ? { title: 'Cash movement not confirmed', detail: `${money(decimal(unclassified[0].amount).abs())} in ${accounts.find((a) => a.id === unclassified[0].accountId)?.name}: is it money you moved? The market result waits.`, ok: false }
          : transfers.length
            ? { title: 'Transfer matched across accounts', detail: `${money(decimal(transfers[0].amount).abs())} out of ${accounts.find((a) => a.id === transfers[0].accountId)?.name} and into ${counterpartAccount(review, transfers[0])?.name ?? 'another account'}, kept out of the market result`, ok: true }
            : flows.length
              ? { title: `${flows[0].kind === 'withdrawal' ? 'Withdrawal' : 'Deposit'} confirmed as money you moved`, detail: `${money(decimal(flows[0].amount).abs())} moved ${decimal(flows[0].amount).isPositive() ? 'into' : 'out of'} ${accounts.find((a) => a.id === flows[0].accountId)?.name}, kept out of the market result`, ok: true }
              : { title: 'No cash movements', detail: `Confirmed for ${short}`, ok: true },
      ];
  const rest = {
    title: isBase ? 'What the starting value rests on' : review.day === latest ? "What today's numbers rest on" : `What ${short.slice(4)}'s numbers rest on`,
    checks,
    closingNote: pendingAfter[0] ? { day: formatDayShort(pendingAfter[0]), text: ' is still closing. It publishes once every closing price and rate is in, so numbers never change after you\'ve seen them.' } : null,
  };

  // ---- day stepper and calendar
  const pickable = new Set(days);
  const prev = days[index - 1] ?? null;
  const next = days[index + 1] ?? null;
  const resultFor = (day: string) => history[days.indexOf(day)];
  const kindOf = (day: string): CalendarCell['kind'] => {
    if (pickable.has(day)) return day === first ? 'start' : 'closed';
    if (pendingDays.includes(day)) return 'closing';
    const dow = utc(day).getUTCDay();
    if (dow === 0 || dow === 6) return 'weekend';
    if (usMarketHoliday(day)) return 'holiday';
    if (day > latest) return 'future';
    return 'none';
  };
  const describe = (day: string) => {
    const k = kindOf(day);
    const s = formatDayShort(day);
    if (k === 'closed') {
      const g = resultFor(day).netInvestmentGain.amount;
      const v = g === null ? null : new D(g);
      return {
        head: v ? `${s} · ${result(v)}` : `${s} · Market result pending`,
        headHidden: v ? `${s} · ${arrow(v) || '▲'} € ••••••` : `${s} · Market result pending`,
        body: day === latest ? 'Latest closed day, with every detail.' : 'Closed and confirmed.',
        aria: v ? `${v.isNegative() ? 'loss' : 'gain'} ${money(v.abs())}` : 'market result pending',
        ariaHidden: v ? `${v.isNegative() ? 'loss' : 'gain'} hidden` : 'market result pending',
      };
    }
    const plain = (head: string, body: string, aria: string) => ({ head: `${s} · ${head}`, headHidden: `${s} · ${head}`, body, aria, ariaHidden: aria });
    if (k === 'start') return plain('Tracking starts', 'Starting value confirmed at the close. No market result is claimed on the first day.', 'tracking starts, starting value');
    if (k === 'closing') return plain('Still closing', 'It publishes once every closing price and rate is in, so its numbers never change after you see them.', 'still closing, not available yet');
    if (k === 'holiday') return plain('US markets closed', `${usMarketHoliday(day)}. No prices, so there is nothing to review.`, `US markets closed for ${usMarketHoliday(day)}, not available`);
    if (k === 'weekend') return plain('Weekend', 'Markets were closed and nothing was priced.', 'weekend, nothing priced, not available');
    if (k === 'future') return plain('Not closed yet', 'Nothing to review until the day closes.', 'not closed yet, not available');
    return plain('No history', `Your Nestfolio history starts on ${formatDayShort(first)}.`, 'no history, not available');
  };
  const monthsFrom = (from: string, to: string) => {
    const out: string[] = [];
    let m = from.slice(0, 7) + '-01';
    while (m <= to) {
      out.push(m);
      const d = utc(m);
      d.setUTCMonth(d.getUTCMonth() + 1);
      m = d.toISOString().slice(0, 10);
    }
    return out;
  };
  const lastDay = [latest, ...pendingDays].sort().at(-1)!;
  const months = monthsFrom(first, lastDay).map((start) => {
    const d = utc(start);
    const length = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    const lead = (d.getUTCDay() + 6) % 7;
    const cells: (CalendarCell | null)[] = Array.from({ length: lead }, () => null);
    for (let n = 1; n <= length; n++) {
      const day = shift(start, n - 1);
      const kind = kindOf(day);
      const info = describe(day);
      const g = kind === 'closed' ? resultFor(day).netInvestmentGain.amount : null;
      const v = g === null ? null : new D(g);
      cells.push({
        day,
        n,
        kind,
        pickable: kind === 'closed' || kind === 'start',
        tone: v ? (v.isNegative() ? 'loss' : 'gain') : 'neutral',
        sub: kind === 'closed' ? (v ? `${v.isNegative() ? '▼' : '▲'} ${v.abs().toDecimalPlaces(0, D.ROUND_HALF_EVEN).toNumber().toLocaleString('en-IE')}` : '—') : kind === 'start' ? 'start' : kind === 'closing' ? 'closing' : kind === 'holiday' ? 'holiday' : '',
        subHidden: kind === 'closed' ? (v ? `${v.isNegative() ? '▼' : '▲'} •••` : '—') : kind === 'start' ? 'start' : kind === 'closing' ? 'closing' : kind === 'holiday' ? 'holiday' : '',
        label: `${dayLong(day)}, ${info.aria}`,
        labelHidden: `${dayLong(day)}, ${info.ariaHidden}`,
        title: kind === 'closed' || kind === 'start' ? '' : `${info.head.split(' · ')[1]}. ${info.body}`,
        noteHead: info.head + '.',
        noteHeadHidden: info.headHidden + '.',
        noteBody: info.body,
      });
    }
    while (cells.length % 7) cells.push(null);
    const weeks: (CalendarCell | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return { id: start.slice(0, 7), name: `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`, weeks };
  });
  const calendar = {
    day: review.day,
    short,
    long: dayLong(review.day),
    latest,
    scopeName,
    months,
    prev: prev ? { day: prev, label: `Previous day, ${dayLong(prev)}`, title: formatDayShort(prev) } : null,
    next: next ? { day: next, label: `Next day, ${dayLong(next)}`, title: formatDayShort(next) } : null,
    prevUnavailable: `Previous day, not available: tracking starts on ${formatDayShort(first)}`,
    prevUnavailableTitle: `Tracking starts on ${formatDayShort(first)}`,
    nextUnavailable: pendingAfter[0]
      ? `Next day, not available: ${formatDayShort(pendingAfter[0])} is still closing`
      : `Next day, not available: ${short} is the latest closed day`,
    nextUnavailableTitle: pendingAfter[0] ? `${formatDayShort(pendingAfter[0])} is still closing` : 'Latest closed day',
    firstMonthTitle: `Your history starts in ${MONTHS[utc(first).getUTCMonth()]}`,
    lastMonthTitle: `Nothing after ${MONTHS[utc(lastDay).getUTCMonth()]} yet`,
    /** The phone statement card's footer (Phone board): ‹ previous · dots · next ›. */
    card: {
      prevText: prev ? dayMonth(prev) : '',
      nextText: next ? dayMonth(next) : pendingAfter[0] ? `${dayMonth(pendingAfter[0])} closing` : '',
      dots: days.slice(Math.max(0, index - 4), index + 1).map((d) => d === review.day),
    },
  };

  // ---- accounts (each account's own result for the day)
  const allClose = history[index].closingValue.amount; // scope-independent total needs every account:
  const everyAccount = scopedDailyResult({ ...review.inputs, day: review.day, previousDay: r.previousDay, scope: accounts.map((a) => a.id) });
  const totalClose = everyAccount.closingValue.amount ?? allClose;
  const accountCards = accounts.map((a) => {
    const own = accountResult(review, a.id, review.day, r.previousDay);
    const value = own.closingValue.amount === null ? null : new D(own.closingValue.amount);
    const g = own.netInvestmentGain.amount === null ? null : new D(own.netInvestmentGain.amount);
    const flow = decimal(own.netExternalCashFlow.amount ?? '0');
    const leg = own.activity.find((row) => row.kind === 'transfer');
    const shareText = value && totalClose && !new D(totalClose).isZero() ? value.div(totalClose).times(100).toFixed(1) + '%' : '—';
    const selected = scope.length === 1 && scope[0].id === a.id;
    const ownRet = dayReturn(own);
    return {
      slug: a.slug,
      name: a.name,
      monogram: a.monogram,
      source: a.sourceKind === 'connection' ? `${a.sourceLabel} · synced` : `${a.sourceLabel} · through ${a.confirmedThrough ? formatDayShort(a.confirmedThrough) : '—'}`,
      value: value ? money(value) : '—',
      gain: isBase ? 'Starting value' : g ? `${result(g)}${ownRet ? ` (${pct(ownRet)})` : ''}` : 'Market result pending',
      tone: isBase || !g ? ('neutral' as Tone) : g.isNegative() ? ('loss' as Tone) : ('gain' as Tone),
      share: shareText,
      flowNote: flow.isZero() ? '' : ` · ${money(flow.abs())}${leg ? (flow.isPositive() ? ` moved in from ${counterpartAccount(review, leg)?.name}` : ` moved out to ${counterpartAccount(review, leg)?.name}`) : flow.isPositive() ? ' in' : ' out'}`,
      selected,
      action: selected ? 'Show all accounts' : 'Show only this',
      target: selected ? 'all' : a.slug,
    };
  });
  const allGain = everyAccount.netInvestmentGain.amount === null ? null : new D(everyAccount.netInvestmentGain.amount);
  const allRet = dayReturn(everyAccount);
  const picker = [
    {
      slug: 'all', name: 'All accounts', monogram: 'ALL', source: `${accounts.length} accounts`,
      value: everyAccount.closingValue.amount === null ? '—' : money(everyAccount.closingValue.amount),
      gain: isBase ? 'Starting value' : allGain ? `${result(allGain)}${allRet ? ` (${pct(allRet)})` : ''}` : 'Market result pending',
      tone: isBase || !allGain ? ('neutral' as Tone) : allGain.isNegative() ? ('loss' as Tone) : ('gain' as Tone),
      selected: isAll,
    },
    ...accountCards.map((a) => ({ slug: a.slug, name: a.name, monogram: a.monogram, source: a.source, value: a.value, gain: a.gain, tone: a.tone, selected: a.selected })),
  ];
  const invested = r.contributions.reduce<Dec | null>((n, c) => (n && c.closingValue !== null ? n.plus(c.closingValue) : null), new D(0));
  const cash = closing && invested ? closing.minus(invested) : null;

  // ---- value against money invested
  const series = history.map((h, i) => ({ day: h.day, value: h.closingValue.amount === null ? null : new D(h.closingValue.amount), i }));
  let principal: Dec | null = series[0]?.value ?? null;
  const invest = history.map((h, i) => {
    if (i > 0) principal = principal && h.netExternalCashFlow.amount !== null ? principal.plus(h.netExternalCashFlow.amount) : null;
    return principal;
  });
  const all = [...series.map((s) => s.value), ...invest].filter((v): v is Dec => v !== null);
  let lo = all.length ? D.min(...all) : new D(0), hi = all.length ? D.max(...all) : new D(1);
  const pad = hi.minus(lo).times('0.14');
  if (hi.eq(lo)) { lo = lo.minus(1); hi = hi.plus(1); } else { lo = lo.minus(pad); hi = hi.plus(pad); }
  const n = Math.max(1, series.length - 1);
  const X = (i: number) => (series.length === 1 ? 500 : 12 + (i * 976) / n);
  const Y = (v: Dec) => new D(250).minus(v.minus(lo).div(hi.minus(lo)).times(236)).toNumber();
  const f1 = (v: number) => v.toFixed(1);
  const path = (values: (Dec | null)[], step = false) => {
    let d = '';
    values.forEach((v, i) => {
      if (!v) return;
      d += d ? (step ? `H${f1(X(i))}V${f1(Y(v))}` : `L${f1(X(i))},${f1(Y(v))}`) : `M${f1(X(i))},${f1(Y(v))}`;
    });
    return d;
  };
  let fill = '';
  if (series.every((s) => s.value) && invest.every((v) => v)) {
    fill = series.map((s, i) => `${i ? 'L' : 'M'}${f1(X(i))},${f1(Y(s.value!))}`).join('');
    for (let i = series.length - 1; i >= 0; i--) fill += `L${f1(X(i))},${f1(Y(invest[i]!))}` + (i > 0 ? `H${f1(X(i - 1))}` : '');
    fill += 'Z';
  }
  const flowMarks = history.flatMap((h, i) => {
    const f = h.netExternalCashFlow.amount === null || i === 0 ? new D(0) : new D(h.netExternalCashFlow.amount);
    if (f.isZero()) return [];
    const x = X(i);
    return [f.isPositive() ? `M${f1(x - 7)},258L${f1(x)},244L${f1(x + 7)},258Z` : `M${f1(x - 7)},244L${f1(x)},258L${f1(x + 7)},244Z`];
  });
  const since = series[index].value && invest[index] ? series[index].value!.minus(invest[index]!) : null;
  const returns = history.slice(1, index + 1).map((h) => h.timeWeightedReturn.value);
  const sinceRet = returns.includes(null) ? null : returns.reduce<Dec>((acc, v) => acc.times(new D(v!).plus(1)), new D(1)).minus(1);
  const step = hi.minus(lo).div(4);
  const chart = {
    subtitle: `The gap between the lines is the market result since ${formatDayShort(first)}.`,
    since: since ? `${arrow(since)} ${money(since, true)}`.trim() : '—',
    sinceTone: since ? toneOf(since) : ('neutral' as Tone),
    sinceReturn: `Return ${since ? arrow(since) : ''} ${sinceRet ? pct(sinceRet) : '—'} ${review.day === first ? 'on the first day' : review.day === latest ? `since ${formatDayShort(first)}` : `from ${formatDayShort(first)} to ${short}`}, time-weighted`.replace(/\s+/g, ' '),
    value: path(series.map((s) => s.value)),
    invested: path(invest, true),
    fill,
    flowMarks,
    grid: [1, 2, 3].map((k) => f1(Y(lo.plus(step.times(k))))),
    mark: f1(X(index)),
    axis: series.map((s, i) => ({ label: dayAxis(s.day), minor: series.length > 4 && i % 2 === 1 && i !== series.length - 1 })),
    label: `${scopeName}: closing value from ${dayAxis(first)} to ${dayAxis(days.at(-1)!)}, ending at ${series.at(-1)?.value ? money(series.at(-1)!.value!) : '—'}. Marked day ${dayLong(review.day)}, with a market result of ${since ? money(since, true) : '—'} since ${formatDayShort(first)}.`,
    note: `Before ${formatDayShort(first)}, activity isn't confirmed, so no market result is claimed.`,
  };

  // ---- holdings: "What moved" and the biggest movers
  const instrument = (id: string) => review.inputs.instruments.find((i) => i.id === id)!;
  const closeOf = (id: string, day: string | null) => (day ? review.inputs.marketData.closes.find((c) => c.instrumentId === id && c.day === day) : undefined);
  const moveOf = (id: string) => {
    const c = closeOf(id, review.day), p = closeOf(id, r.previousDay);
    return c && p && !new D(p.price).isZero() ? new D(c.price).div(p.price).minus(1) : null;
  };
  const accountNames = (c: ScopedDailyResult['contributions'][number]) =>
    c.accounts.filter((x) => !new D(x.quantity).isZero() || (x.gain && !new D(x.gain).isZero())).map((x) => accounts.find((a) => a.id === x.accountId)!.name);
  const contributions = r.contributions.filter((c) => c.gain !== null && c.closingValue !== null);
  const totalGains = contributions.reduce((s, c) => (new D(c.gain!).isPositive() ? s.plus(c.gain!) : s), new D(0));
  const totalLosses = contributions.reduce((s, c) => (new D(c.gain!).isNegative() ? s.minus(c.gain!) : s), new D(0));
  const side = D.max(totalGains, totalLosses);
  const opens = contributions.map((c) => new D(c.closingValue!).minus(c.gain!));
  const openGains = contributions.reduce((s, c, i) => (new D(c.gain!).isPositive() ? s.plus(opens[i]) : s), new D(0));
  const openLosses = contributions.reduce((s, c, i) => (new D(c.gain!).isNegative() ? s.plus(opens[i]) : s), new D(0));
  const openSide = D.max(openGains, openLosses, 1);
  const maxMove = D.max(new D('0.0001'), ...contributions.map((c) => moveOf(c.instrumentId)?.abs() ?? new D(0)));
  const holdings: FieldHolding[] = contributions
    .map((c, i) => {
      const inst = instrument(c.instrumentId);
      const g = new D(c.gain!);
      const isGain = g.isPositive();
      const move = moveOf(c.instrumentId);
      const share = side.isZero() ? '0.0' : g.abs().div(isGain ? totalGains : totalLosses).times(100).toFixed(1);
      const names = accountNames(c);
      return {
        ...holdingMark(inst.symbol!),
        symbol: inst.symbol!,
        name: inst.name!,
        side: isGain ? ('gain' as const) : ('loss' as const),
        amount: money(g, true),
        move: move ? pct(move) : '—',
        share: `${share}% of the day's ${isGain ? 'gains' : 'losses'}`,
        aria: `${inst.name}, ${money(g, true)}, ${share}% of the day's ${isGain ? 'gains' : 'losses'}`,
        open: `${money(opens[i])} at the open × ${move ? pct(move) : '—'} price`,
        heldIn: 'Held in ' + names.join(' and '),
        width: side.isZero() ? 0 : g.abs().times(50).div(side).toNumber(),
        causeWidth: opens[i].times(50).div(openSide).toNumber(),
        causeHeight: Math.max(6, (move?.abs() ?? new D(0)).div(maxMove).times(100).toNumber()),
        _g: g,
      };
    })
    .filter((h) => !h._g.isZero())
    .sort((a, b) => (a.side === b.side ? b._g.abs().cmp(a._g.abs()) : a.side === 'gain' ? -1 : 1))
    .map(({ _g, ...h }) => h);
  const net = totalGains.minus(totalLosses);
  const offset = net.isNegative() ? totalGains : totalLosses;
  const field = gain === null || isBase ? null : {
    net: result(net),
    netAria: `Net ${result(net)}. Replay how the losses offset part of the gains.`,
    gains: result(totalGains),
    gainsPlain: money(totalGains, true),
    losses: result(totalLosses.negated()),
    lossesPlain: money(totalLosses.negated(), true),
    lossesWidth: side.isZero() ? 0 : totalLosses.times(50).div(side).toNumber(),
    gainsWidth: side.isZero() ? 0 : totalGains.times(50).div(side).toNumber(),
    netWidth: side.isZero() ? 0 : net.abs().times(50).div(side).toNumber(),
    netIsGain: !net.isNegative(),
    offsetWidth: side.isZero() ? 0 : offset.times(50).div(side).toNumber(),
    offset: money(offset),
    offsetText: `${money(offset)} of ${!net.isNegative() ? 'gains offset by losses' : 'losses offset by gains'}`,
    offsetCard: !net.isNegative()
      ? `Your losses of ${money(totalLosses.negated(), true)} offset this much of the ${money(totalGains, true)} in gains.`
      : `Your gains of ${money(totalGains, true)} offset this much of the ${money(totalLosses.negated(), true)} in losses.`,
    offsetNet: `Not any one holding: it's the total. What's left uncovered, ${result(net)}, is the day's net.`,
    hasOffset: !offset.isZero(),
    holdings,
    // Groups of small tiles for the wide and compact tracks, with their sums (finished strings).
    groups: Object.fromEntries((['wide', 'compact'] as const).map((mode) => {
      const trackWidth = mode === 'wide' ? 1168 : 326;
      const out: Record<'gain' | 'loss', { symbols: string[]; sum: string; aria: string; zoom: string; share: string; widths: Record<string, number> } | null> = { gain: null, loss: null };
      for (const key of ['gain', 'loss'] as const) {
        const items = holdings.filter((h) => h.side === key);
        let tail: FieldHolding[] = [];
        for (let i = items.length - 1; i >= 0; i--) {
          const w = items[i].width;
          if (w / 50 < 0.06 || (w / 100) * trackWidth < 56) tail.unshift(items[i]);
          else break;
        }
        if (tail.length < 2) continue;
        const sum = tail.reduce((s, h) => s.plus(contributions.find((c) => instrument(c.instrumentId).symbol === h.symbol)!.gain!), new D(0));
        const sumWidth = tail.reduce((s, h) => s + h.width, 0);
        out[key] = {
          symbols: tail.map((h) => h.symbol),
          sum: money(sum, true),
          aria: `${tail.length} smaller ${key === 'gain' ? 'gains' : 'losses'}, ${money(sum, true)} together. Press Enter to zoom in.`,
          zoom: `The ${tail.length} smallest ${key === 'gain' ? 'gains' : 'losses'}, ${money(sum, true)} together`,
          share: `${sum.abs().div(key === 'gain' ? totalGains : totalLosses).times(100).toFixed(1)}% of the day's ${key === 'gain' ? 'gains' : 'losses'} together`,
          widths: Object.fromEntries(tail.map((h) => [h.symbol, (h.width / sumWidth) * 92])),
        };
      }
      return [mode, out];
    })) as Record<'wide' | 'compact', Record<'gain' | 'loss', { symbols: string[]; sum: string; aria: string; zoom: string; share: string; widths: Record<string, number> } | null>>,
  };

  const total = closing;
  const movers: MoverRow[] = contributions
    .map((c) => {
      const inst = instrument(c.instrumentId);
      const g = new D(c.gain!);
      const v = new D(c.closingValue!);
      const move = moveOf(c.instrumentId);
      const weight = total && !total.isZero() ? v.div(total).times(100) : new D(0);
      return {
        ...holdingMark(inst.symbol!),
        symbol: inst.symbol!,
        name: inst.name!,
        accounts: accountNames(c).join(', '),
        price: move ? `${arrow(move)} ${pct(move)}`.trim() : '—',
        priceTone: move ? toneOf(move) : ('neutral' as Tone),
        value: money(v),
        weight: weight.toFixed(1) + '%',
        weightBar: D.min(100, D.max(0, weight.times('2.5'))).toFixed(1) + '%',
        contribution: `${arrow(g)} ${money(g, true)}`.trim(),
        tone: toneOf(g),
        _rank: g.abs(),
      };
    })
    .sort((a, b) => b._rank.cmp(a._rank))
    .map(({ _rank, ...row }) => row);
  const cashRow: MoverRow | null = cash
    ? {
        logo: null, pad: '0', fit: 'cover', monogram: '€',
        symbol: 'EUR',
        name: 'Cash',
        accounts: scope.map((a) => {
          const own = accountResult(review, a.id, review.day, r.previousDay);
          const held = own.contributions.reduce<Dec | null>((s, c) => (s && c.closingValue !== null ? s.plus(c.closingValue) : null), new D(0));
          return `${a.name} ${own.closingValue.amount && held ? money(new D(own.closingValue.amount).minus(held)) : '—'}`;
        }).join(' · '),
        price: '—',
        priceTone: 'neutral',
        value: money(cash),
        weight: total && !total.isZero() ? cash.div(total).times(100).toFixed(1) + '%' : '—',
        weightBar: total && !total.isZero() ? D.max(0, cash).div(total).times(250).toFixed(1) + '%' : '0%',
        contribution: money('0'),
        tone: 'neutral',
      }
    : null;

  return {
    day: { iso: review.day, short, long: dayLong(review.day), isLatest: review.day === latest, isBase },
    scopeName,
    scopeMono,
    hero,
    rest,
    calendar,
    accounts: accountCards,
    picker,
    scope: isAll ? 'all' : scope.map((a) => a.slug).join(','),
    cash: cash ? money(cash) : '—',
    chart,
    field,
    movers: { rows: movers, cash: cashRow, total: movers.length, closing: closing ? money(closing) : '—' },
  };
}

export type TodayView = ReturnType<typeof todayView>;
