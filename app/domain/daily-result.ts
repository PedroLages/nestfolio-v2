/**
 * The scoped daily result: one portfolio scope, one reporting day, in the reporting currency.
 *
 * Pure and storage-free (ADR 0001): callers load authorized evidence and pass it in; every page,
 * and later the CSV export, renders this one result. Amounts are exact decimal strings; display
 * rounding happens once, in format.ts.
 *
 * Rules (CLAUDE.md, GLOSSARY.md):
 * - net investment gain = closing value − opening value − net external cash flow, same scope;
 * - a transfer is internal when both legs' accounts are in scope, external when only one is;
 * - value and gain have independent coverage; an account missing an input is left out of a
 *   metric and named, and the remaining accounts form a partial subtotal;
 * - the day's time-weighted return is (close + gross outflows) / (open + gross inflows) − 1
 *   over the accounts that support the gain (original Nestfolio performance.ts).
 */
import { add, decimal, div, mul, str, sub, sum, type Dec, D } from './decimal.ts';

export type Iso = string; // YYYY-MM-DD reporting day (Europe/Amsterdam)

export type LedgerRevisionInput = {
  eventId: string;
  revisionId: string;
  accountId: string;
  kind: 'deposit' | 'withdrawal' | 'transfer' | 'unclassified' | 'trade';
  day: Iso;
  cashAmount: string;
  currency: string;
  /** Ledger event id of the other leg of a transfer between the investor's accounts. */
  counterpartEventId: string | null;
  reference?: string;
  source?: string;
  instrumentId?: string;
  quantity?: string;
};

export type DailyResultInput = {
  day: Iso;
  /** The previous completed reporting day, or null when `day` is the opening boundary. */
  previousDay: Iso | null;
  reportingCurrency: 'EUR';
  scope: string[];
  accounts: {
    id: string;
    confirmedThrough?: string | null;
    openingBoundary: {
      day: Iso;
      holdings: { instrumentId: string; quantity: string }[];
      cash: { currency: string; amount: string }[];
    } | null;
  }[];
  instruments: {
    id: string;
    currency: string;
    name?: string;
    symbol?: string;
    listing?: string;
    kind?: string;
  }[];
  /** Current ledger revisions of the workspace's events (any account; the scope filters). */
  ledger: LedgerRevisionInput[];
  marketData: {
    closes: {
      id: string;
      instrumentId: string;
      day: Iso;
      price: string;
      currency: string;
      source?: string;
    }[];
    /** 1 `base` = `rate` × `quote`. */
    fxRates: { id: string; base: string; quote: string; day: Iso; rate: string; source?: string }[];
  };
};

export type MissingInput = {
  accountId: string;
  input:
    | 'opening_boundary'
    | 'previous_close'
    | 'closing_price'
    | 'fx_rate'
    | 'transfer_counterpart'
    | 'activity_coverage'
    | 'unclassified_cash_movement';
  day: Iso;
  instrumentId?: string;
  currency?: string;
};

export type Coverage = { accountIds: string[]; of: number };
export type MetricStatus = 'complete' | 'partial' | 'unavailable';
export type Metric = {
  status: MetricStatus;
  /** Supported amount: the whole scope when complete, a partial subtotal when partial. */
  amount: string | null;
  coverage: Coverage;
  missing: MissingInput[];
};

export type AccountResult = {
  accountId: string;
  openingValue: Metric;
  closingValue: Metric;
  /** Relative to this account alone: every transfer is external to it. */
  netExternalCashFlow: Metric;
  netInvestmentGain: Metric;
  cash: { currency: string; opening: string | null; closing: string }[];
};

export type Contribution = {
  instrumentId: string;
  gain: string | null;
  closingValue: string | null;
  accounts: { accountId: string; quantity: string; gain: string | null; closingValue: string | null }[];
};

export type ActivityRow = {
  eventId: string;
  revisionId: string;
  accountId: string;
  kind: LedgerRevisionInput['kind'];
  day: Iso;
  amount: string;
  currency: string;
  treatment: 'external_cash_flow' | 'internal_transfer' | 'pending' | 'investment_activity';
};

export type ScopedDailyResult = {
  day: Iso;
  previousDay: Iso | null;
  reportingCurrency: 'EUR';
  scope: string[];
  openingValue: Metric;
  closingValue: Metric;
  netExternalCashFlow: Metric;
  netInvestmentGain: Metric;
  /** closing − opening over the gain's accounts: what the balance did, including money moved. */
  changeInValue: Metric;
  timeWeightedReturn: { status: MetricStatus; value: string | null; coverage: Coverage };
  accounts: AccountResult[];
  contributions: Contribution[];
  /**
   * Positions in scope accounts whose closing value is unavailable because a price or rate is
   * missing: the quantity is known, the value is not. Never part of any amount above.
   */
  unvalued: { accountId: string; instrumentId: string; quantity: string }[];
  activity: ActivityRow[];
  evidence: { ledgerRevisionIds: string[]; marketObservationIds: string[] };
};

type Valuation =
  | { ok: true; value: Dec; positions: Map<string, { quantity: Dec; value: Dec }>; cash: Map<string, Dec> }
  | { ok: false; missing: MissingInput[]; quantities?: Map<string, Dec> };

const ZERO = new D(0);

function metric(values: Map<string, Dec>, missing: MissingInput[], scope: string[]): Metric {
  const accountIds = scope.filter((id) => values.has(id));
  const status: MetricStatus =
    accountIds.length === scope.length ? 'complete' : accountIds.length ? 'partial' : 'unavailable';
  return {
    status,
    amount: accountIds.length ? str(sum(accountIds.map((id) => values.get(id)!))) : null,
    coverage: { accountIds, of: scope.length },
    missing,
  };
}

const single = (accountId: string, value: Dec | null, missing: MissingInput[]): Metric =>
  metric(value === null ? new Map() : new Map([[accountId, value]]), missing, [accountId]);

export function scopedDailyResult(input: DailyResultInput): ScopedDailyResult {
  const { day, previousDay, scope } = input;
  const inScope = new Set(scope);
  const closes = new Map(input.marketData.closes.map((c) => [`${c.instrumentId}|${c.day}`, c]));
  const rates = new Map(input.marketData.fxRates.map((r) => [`${r.base}|${r.quote}|${r.day}`, r]));
  const observations = new Set<string>();
  const events = new Map(input.ledger.map((e) => [e.eventId, e]));

  function rate(currency: string, onDay: Iso): Dec | null {
    if (currency === input.reportingCurrency) return new D(1);
    const r = rates.get(`${currency}|${input.reportingCurrency}|${onDay}`);
    if (!r) return null;
    observations.add(r.id);
    return decimal(r.rate, 'fx rate', 'positive');
  }

  function value(accountId: string, onDay: Iso): Valuation {
    const account = input.accounts.find((a) => a.id === accountId);
    const boundary = account?.openingBoundary;
    if (!boundary || boundary.day > onDay) {
      return { ok: false, missing: [{ accountId, input: 'opening_boundary', day: onDay }] };
    }
    if (
      account?.confirmedThrough !== undefined &&
      (!account.confirmedThrough || account.confirmedThrough < onDay)
    ) {
      return { ok: false, missing: [{ accountId, day: onDay, input: 'activity_coverage' }] };
    }
    const quantities = new Map<string, Dec>();
    for (const h of boundary.holdings) {
      quantities.set(
        h.instrumentId,
        add(quantities.get(h.instrumentId) ?? ZERO, decimal(h.quantity, 'quantity')),
      );
    }
    const cash = new Map<string, Dec>();
    for (const c of boundary.cash) cash.set(c.currency, add(cash.get(c.currency) ?? ZERO, decimal(c.amount)));
    for (const e of input.ledger) {
      if (e.accountId !== accountId || e.day <= boundary.day || e.day > onDay) continue;
      cash.set(e.currency, add(cash.get(e.currency) ?? ZERO, decimal(e.cashAmount)));
      if (e.kind === 'trade' && e.instrumentId && e.quantity)
        quantities.set(e.instrumentId, add(quantities.get(e.instrumentId) ?? ZERO, decimal(e.quantity)));
    }

    const missing: MissingInput[] = [];
    const missingRates = new Set<string>();
    const positions = new Map<string, { quantity: Dec; value: Dec }>();
    for (const [instrumentId, quantity] of quantities) {
      if (quantity.isZero()) continue;
      const close = closes.get(`${instrumentId}|${onDay}`);
      if (!close) {
        missing.push({ accountId, input: 'closing_price', instrumentId, day: onDay });
        continue;
      }
      observations.add(close.id);
      const fx = rate(close.currency, onDay);
      if (!fx) {
        missingRates.add(close.currency);
        continue;
      }
      positions.set(instrumentId, {
        quantity,
        value: mul(mul(quantity, decimal(close.price, 'price', 'nonnegative')), fx),
      });
    }
    for (const [currency, amount] of cash) {
      if (amount.isZero() || currency === input.reportingCurrency) continue;
      const fx = rate(currency, onDay);
      if (!fx) missingRates.add(currency);
    }
    for (const currency of missingRates) missing.push({ accountId, input: 'fx_rate', currency, day: onDay });
    if (missing.length) return { ok: false, missing, quantities };

    let total = sum([...positions.values()].map((p) => p.value));
    for (const [currency, amount] of cash) {
      if (!amount.isZero()) total = add(total, mul(amount, rate(currency, onDay)!));
    }
    return { ok: true, value: total, positions, cash };
  }

  const dayRevisions = input.ledger.filter((e) => e.day === day && inScope.has(e.accountId));
  const matchedAccounts = new Map<string, string>();
  const euroFlows = new Map<string, Dec>();
  const flowGaps = new Map<string, MissingInput[]>();
  for (const event of dayRevisions) {
    const gaps = flowGaps.get(event.accountId) ?? [];
    if (event.kind === 'unclassified')
      gaps.push({ accountId: event.accountId, day, input: 'unclassified_cash_movement' });
    if (event.kind === 'transfer') {
      const other = events.get(event.counterpartEventId ?? '');
      if (
        other?.kind === 'transfer' &&
        other.counterpartEventId === event.eventId &&
        other.accountId !== event.accountId &&
        other.day === event.day &&
        other.currency === event.currency &&
        decimal(event.cashAmount).negated().eq(other.cashAmount)
      ) {
        matchedAccounts.set(event.eventId, other.accountId);
      } else {
        gaps.push({ accountId: event.accountId, day, input: 'transfer_counterpart' });
      }
    }
    const fx = rate(event.currency, day);
    if (fx) euroFlows.set(event.eventId, event.kind === 'trade' ? ZERO : mul(decimal(event.cashAmount), fx));
    else gaps.push({ accountId: event.accountId, day, input: 'fx_rate', currency: event.currency });
    flowGaps.set(event.accountId, gaps);
  }

  const opening = new Map<string, Dec>();
  const closing = new Map<string, Dec>();
  const gains = new Map<string, Dec>();
  const openingMissing: MissingInput[] = [];
  const closingMissing: MissingInput[] = [];
  const gainMissing: MissingInput[] = [];
  const accounts: AccountResult[] = [];
  const closeValuations = new Map<string, Valuation>();
  const openValuations = new Map<string, Valuation>();

  for (const accountId of scope) {
    const close = value(accountId, day);
    const open: Valuation = previousDay
      ? value(accountId, previousDay)
      : { ok: false, missing: [{ accountId, input: 'previous_close', day }] };
    closeValuations.set(accountId, close);
    openValuations.set(accountId, open);
    // Relative to the account alone, every cash movement on the day crosses its boundary.
    const gaps = flowGaps.get(accountId) ?? [];
    const accountFlow = gaps.length
      ? null
      : sum(dayRevisions.filter((e) => e.accountId === accountId).map((e) => euroFlows.get(e.eventId)!));

    if (close.ok) closing.set(accountId, close.value);
    else closingMissing.push(...close.missing);
    if (open.ok) opening.set(accountId, open.value);
    else openingMissing.push(...open.missing);
    if (close.ok && open.ok && accountFlow !== null) {
      gains.set(accountId, sub(sub(close.value, open.value), accountFlow));
    } else {
      gainMissing.push(...gaps, ...(open.ok ? [] : open.missing), ...(close.ok ? [] : close.missing));
    }

    const currencies = new Set([
      ...(close.ok ? close.cash.keys() : []),
      ...(open.ok ? open.cash.keys() : []),
    ]);
    accounts.push({
      accountId,
      openingValue: single(accountId, open.ok ? open.value : null, open.ok ? [] : open.missing),
      closingValue: single(accountId, close.ok ? close.value : null, close.ok ? [] : close.missing),
      netExternalCashFlow: single(accountId, open.ok && close.ok ? accountFlow : null, gaps),
      netInvestmentGain: single(
        accountId,
        gains.get(accountId) ?? null,
        gains.has(accountId) ? [] : gainMissing.filter((m) => m.accountId === accountId),
      ),
      cash: [...currencies].sort().map((currency) => ({
        currency,
        opening: open.ok ? str(open.cash.get(currency) ?? ZERO) : null,
        closing: str(close.ok ? (close.cash.get(currency) ?? ZERO) : ZERO),
      })),
    });
  }

  // Scope flows: only movements that cross the boundary of the accounts supporting the gain.
  // The combined result stays pending until the movement's scope treatment is known.
  if (dayRevisions.some((event) => event.kind === 'unclassified')) gains.clear();
  const gainAccounts = new Set(gains.keys());
  const crossing = dayRevisions.filter(
    (e) => gainAccounts.has(e.accountId) && !gainAccounts.has(matchedAccounts.get(e.eventId) ?? ''),
  );
  const scopeFlows = new Map<string, Dec>();
  for (const id of gainAccounts) {
    scopeFlows.set(id, sum(crossing.filter((e) => e.accountId === id).map((e) => euroFlows.get(e.eventId)!)));
  }
  const gainMetric = metric(gains, gainMissing, scope);
  const changes = new Map([...gainAccounts].map((id) => [id, sub(closing.get(id)!, opening.get(id)!)]));

  let twr: ScopedDailyResult['timeWeightedReturn'] = {
    status: 'unavailable',
    value: null,
    coverage: gainMetric.coverage,
  };
  if (gainAccounts.size) {
    const inflows = sum(crossing.map((e) => euroFlows.get(e.eventId)!).filter((a) => a.gt(0)));
    const outflows = sum(
      crossing
        .map((e) => euroFlows.get(e.eventId)!)
        .filter((a) => a.lt(0))
        .map((a) => a.negated()),
    );
    const startValue = add(sum([...gainAccounts].map((id) => opening.get(id)!)), inflows);
    const endValue = add(sum([...gainAccounts].map((id) => closing.get(id)!)), outflows);
    if (startValue.gt(0)) {
      twr = {
        status: gainMetric.status,
        value: str(sub(div(endValue, startValue), new D(1))),
        coverage: gainMetric.coverage,
      };
    }
  }

  const contributions = new Map<string, Contribution>();
  for (const accountId of scope) {
    const close = closeValuations.get(accountId)!;
    const open = openValuations.get(accountId)!;
    if (!close.ok) continue;
    const held = new Set([
      ...close.positions.keys(),
      ...(open.ok ? open.positions.keys() : []),
      ...dayRevisions
        .filter((e) => e.accountId === accountId && e.kind === 'trade')
        .map((e) => e.instrumentId!),
    ]);
    for (const instrumentId of held) {
      const position = close.positions.get(instrumentId) ?? { quantity: ZERO, value: ZERO };
      const before = open.ok ? open.positions.get(instrumentId) : undefined;
      const trades = dayRevisions.filter(
        (e) => e.accountId === accountId && e.instrumentId === instrumentId && e.kind === 'trade',
      );
      const tradeValues = trades.map((e) => {
        const fx = rate(e.currency, day);
        return fx ? mul(decimal(e.cashAmount), fx) : null;
      });
      const gain =
        open.ok && !tradeValues.includes(null)
          ? add(sub(position.value, before?.value ?? ZERO), sum(tradeValues as Dec[]))
          : null;
      const group = contributions.get(instrumentId) ?? {
        instrumentId,
        gain: '0',
        closingValue: '0',
        accounts: [],
      };
      group.accounts.push({
        accountId,
        quantity: str(position.quantity),
        gain: gain && str(gain),
        closingValue: str(position.value),
      });
      group.closingValue = str(add(decimal(group.closingValue!), position.value));
      group.gain = gain === null || group.gain === null ? null : str(add(decimal(group.gain), gain));
      contributions.set(instrumentId, group);
    }
  }

  function activityTreatment(event: LedgerRevisionInput): ActivityRow['treatment'] {
    if (event.kind === 'trade') return 'investment_activity';
    if (event.kind === 'unclassified') return 'pending';
    if (event.kind !== 'transfer') return 'external_cash_flow';
    const counterpart = matchedAccounts.get(event.eventId);
    if (!counterpart) return 'pending';
    const coveredScope = gainAccounts.has(event.accountId) ? gainAccounts : inScope;
    return coveredScope.has(counterpart) ? 'internal_transfer' : 'external_cash_flow';
  }

  const ledgerRevisionIds = new Set(dayRevisions.map((e) => e.revisionId));
  for (const event of dayRevisions) {
    if (matchedAccounts.has(event.eventId))
      ledgerRevisionIds.add(events.get(event.counterpartEventId!)!.revisionId);
  }
  return {
    day,
    previousDay,
    reportingCurrency: input.reportingCurrency,
    scope,
    openingValue: metric(opening, openingMissing, scope),
    closingValue: metric(closing, closingMissing, scope),
    netExternalCashFlow: metric(scopeFlows, gainMissing, scope),
    netInvestmentGain: gainMetric,
    changeInValue: metric(changes, gainMissing, scope),
    timeWeightedReturn: twr,
    accounts,
    contributions: [...contributions.values()].sort((a, b) =>
      a.gain === null || b.gain === null ? 0 : decimal(b.gain).abs().cmp(decimal(a.gain).abs()),
    ),
    unvalued: scope.flatMap((accountId) => {
      const close = closeValuations.get(accountId)!;
      if (close.ok || !close.quantities) return [];
      return [...close.quantities]
        .filter(([, quantity]) => !quantity.isZero())
        .map(([instrumentId, quantity]) => ({ accountId, instrumentId, quantity: str(quantity) }));
    }),
    activity: dayRevisions.map((e) => ({
      eventId: e.eventId,
      revisionId: e.revisionId,
      accountId: e.accountId,
      kind: e.kind,
      day: e.day,
      amount: str(decimal(e.cashAmount)),
      currency: e.currency,
      treatment: activityTreatment(e),
    })),
    evidence: { ledgerRevisionIds: [...ledgerRevisionIds], marketObservationIds: [...observations].sort() },
  };
}
