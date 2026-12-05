import { D, type Dec } from '../../domain/decimal.ts';
import { formatEur, formatPercent } from '../../domain/format.ts';
import { scopedDailyResult } from '../../domain/daily-result.ts';
import type { DailyReview } from '../../server/review.server.ts';

const amount = (n: string | null | undefined, signed = false) => (n == null ? '—' : formatEur(n, { signed }));
const units = (n: string) => new D(n).toDecimalPlaces(4).toFixed();
const logos: Record<string, string> = {
  AAPL: 'apple.png',
  MSFT: 'microsoft.png',
  SPCX: 'spacex.svg',
  TSLA: 'tesla.png',
  VOO: 'vanguard.png',
};
export function portfolioView(review: DailyReview) {
  const { result, inputs, scope, day } = review;
  const history = review.history.filter((r) => r.day <= day);
  const baseline = history[0];
  const positions = inputs.instruments
    .flatMap((instrument) => {
      const { id } = instrument;
      const accounts = scope.flatMap((account) => {
        const holding = inputs.accounts
          .find((a) => a.id === account.id)
          ?.openingBoundary?.holdings.find((h) => h.instrumentId === id);
        const boundary = inputs.accounts.find((a) => a.id === account.id)?.openingBoundary;
        if (!boundary || boundary.day > day) return [];
        const quantity = inputs.ledger
          .filter(
            (e) =>
              boundary &&
              e.accountId === account.id &&
              e.instrumentId === id &&
              e.day > boundary.day &&
              e.day <= day,
          )
          .reduce((n, e) => n.plus(e.quantity ?? 0), new D(holding?.quantity ?? 0));
        if (
          quantity.isZero() &&
          !result.contributions.some(
            (c) => c.instrumentId === id && c.accounts.some((a) => a.accountId === account.id),
          )
        )
          return [];
        const part = result.contributions
          .find((c) => c.instrumentId === id)
          ?.accounts.find((a) => a.accountId === account.id);
        return [
          {
            name: account.name,
            quantity: quantity.toFixed(),
            gain: amount(part?.gain, true),
            value: amount(part?.closingValue),
          },
        ];
      });
      if (!accounts.length) return [];
      const contribution = result.contributions.find((p) => p.instrumentId === id);
      const closes = inputs.marketData.closes
        .filter((c) => c.instrumentId === id && c.day <= day)
        .sort((a, b) => b.day.localeCompare(a.day));
      const close = closes.find((c) => c.day === day);
      const prior = closes.find((c) => c.day === result.previousDay);
      const fx = inputs.marketData.fxRates.find((r) => r.base === instrument.currency && r.day === day);
      const symbol = instrument.symbol!;
      const total = contribution?.closingValue;
      const gain = contribution?.gain;
      const qty = accounts.reduce((n, a) => n.plus(a.quantity), new D(0));
      const dailyGains = history
        .slice(1)
        .map((r) => r.contributions.find((c) => c.instrumentId === id)?.gain);
      const since = dailyGains.some((g) => g === null)
        ? null
        : dailyGains.reduce<Dec>((n, g) => n.plus(g ?? 0), new D(0)).toFixed();
      return [
        {
          id,
          symbol,
          name: instrument.name!,
          kind: instrument.kind!,
          listing: instrument.listing!,
          logo: logos[symbol],
          quantity: units(qty.toFixed()),
          price: close ? units(close.price) + ' ' + instrument.currency : 'Missing price',
          dayMove:
            close && prior && !new D(prior.price).isZero()
              ? formatPercent(new D(close.price).div(prior.price).minus(1).toFixed())
              : '—',
          priceSource: close?.source,
          priceDate: close?.day,
          fx: fx ? new D(fx.rate).toFixed(4) : instrument.currency === 'EUR' ? '1.0000' : 'Missing FX rate',
          fxSource: fx?.source,
          fxDate: fx?.day,
          currency: instrument.currency,
          recent: closes.slice(0, 5).map((c) => ({ day: c.day, price: units(c.price) + ' ' + c.currency })),
          accounts: accounts.map((a) => ({ ...a, quantity: units(a.quantity) })),
          gain: amount(gain, true),
          value: amount(total),
          since: amount(since, true),
          weight:
            total && result.closingValue.amount && !new D(result.closingValue.amount).isZero()
              ? new D(total).div(result.closingValue.amount).times(100).toFixed(2) + '%'
              : '—',
          rank: gain == null ? null : new D(gain).abs(),
        },
      ];
    })
    .sort((a, b) =>
      a.rank === null ? (b.rank === null ? 0 : 1) : b.rank === null ? -1 : b.rank.cmp(a.rank),
    );
  const others = positions.filter((p) => p.rank !== null).slice(4);
  const extra = others.some((p) => p.rank === null)
    ? null
    : D.sum(
        0,
        ...others.map((p) => result.contributions.find((c) => c.instrumentId === p.id)!.gain!),
      ).toFixed();
  const through = history.slice(1);
  function sum(values: (string | null | undefined)[]) {
    return values.some((v) => v == null)
      ? null
      : values.reduce<Dec>((n, v) => n.plus(v!), new D(0)).toFixed();
  }
  const moved = sum(through.map((r) => r.netExternalCashFlow.amount));
  const market = sum(through.map((r) => r.netInvestmentGain.amount));
  const returns = through.map((r) => r.timeWeightedReturn.value);
  const twr = returns.includes(null)
    ? '—'
    : formatPercent(
        returns
          .reduce((n, r) => n.times(new D(r!).plus(1)), new D(1))
          .minus(1)
          .toFixed(),
      );
  const nativeAmount = (value: string | null, currency: string) =>
    value === null ? '—' : currency === 'EUR' ? amount(value) : units(value) + ' ' + currency;
  const transferValue = (row: (typeof result.activity)[number]) => {
    if (row.currency === 'EUR') return row.amount;
    const fx = inputs.marketData.fxRates.find((rate) => rate.day === row.day && rate.base === row.currency);
    return fx ? new D(row.amount).times(fx.rate).toFixed() : null;
  };
  const transferRows = through.flatMap((r) => r.activity.filter((x) => x.kind === 'transfer'));
  const accounts = result.accounts.map((a) => {
    const account = scope.find((s) => s.id === a.accountId)!;
    const individual = scopedDailyResult({
      ...inputs,
      day,
      previousDay: result.previousDay,
      scope: [a.accountId],
    });
    const accountHistory = through.map((r) => r.accounts.find((x) => x.accountId === a.accountId)!);
    const accountFlow = sum(accountHistory.map((x) => x.netExternalCashFlow.amount));
    const accountGain = sum(accountHistory.map((x) => x.netInvestmentGain.amount));
    const holdings = sum(
      result.contributions.flatMap((c) =>
        c.accounts.filter((x) => x.accountId === a.accountId).map((x) => x.closingValue),
      ),
    );
    const cash = a.closingValue.amount && holdings && new D(a.closingValue.amount).minus(holdings).toFixed();
    const share =
      a.closingValue.amount && result.closingValue.amount && !new D(result.closingValue.amount).isZero()
        ? new D(a.closingValue.amount).div(result.closingValue.amount).times(100).toFixed(2) + '%'
        : '0%';
    return {
      share,
      name: account.name,
      slug: account.slug,
      source: account.sourceLabel,
      monogram: account.monogram,
      confirmed: account.confirmedThrough,
      lastValue: amount(
        history
          .find((r) => r.day === account.confirmedThrough)
          ?.accounts.find((x) => x.accountId === a.accountId)?.closingValue.amount,
      ),
      dayReturn:
        individual.timeWeightedReturn.value === null
          ? '—'
          : formatPercent(individual.timeWeightedReturn.value),
      opening: amount(baseline.accounts.find((x) => x.accountId === a.accountId)?.closingValue.amount),
      value: amount(a.closingValue.amount),
      day: amount(a.netInvestmentGain.amount, true),
      moved: amount(accountFlow, true),
      market: amount(accountGain, true),
      holdings: amount(a.closingValue.amount && holdings),
      cash: amount(cash),
      cashBalances: a.cash.map((c) => ({ currency: c.currency, opening: c.opening, closing: c.closing })),
      references: history.flatMap((r) =>
        r.activity
          .filter((row) => row.accountId === a.accountId)
          .map((row) => ({
            id: row.eventId,
            date: row.day,
            reference: inputs.ledger.find((e) => e.eventId === row.eventId)?.reference,
            value: nativeAmount(row.amount, row.currency),
          })),
      ),
      cashCloses: history.flatMap((r) =>
        r.accounts
          .filter((row) => row.accountId === a.accountId && row.closingValue.status === 'complete')
          .flatMap((row) =>
            row.cash.map((c) => ({
              date: r.day,
              currency: c.currency,
              value: nativeAmount(c.closing, c.currency),
            })),
          ),
      ),
      transfers: amount(
        sum(transferRows.filter((row) => row.accountId === a.accountId).map(transferValue)),
        true,
      ),
    };
  });
  const activity = history
    .slice()
    .reverse()
    .flatMap((r) => {
      const seen = new Set<string>();
      const equation = [
        amount(r.openingValue.amount),
        amount(r.netExternalCashFlow.amount, true),
        amount(r.netInvestmentGain.amount, true),
        '=',
        amount(r.closingValue.amount),
      ].join(' ');
      const balances = new Map<string, Dec>();
      const rows = r.activity.flatMap((row) => {
        const event = inputs.ledger.find((e) => e.eventId === row.eventId)!;
        const balanceKey = row.accountId + ':' + row.currency;
        const dayCash = r.accounts
          .find((a) => a.accountId === row.accountId)
          ?.cash.find((c) => c.currency === row.currency);
        const before = balances.get(balanceKey) ?? (dayCash?.opening != null ? new D(dayCash.opening) : null);
        const after = before?.plus(row.amount);
        if (after) balances.set(balanceKey, after);
        if (seen.has(row.eventId)) return [];
        if (row.treatment === 'internal_transfer' && event.counterpartEventId)
          seen.add(event.counterpartEventId);
        const account = scope.find((s) => s.id === row.accountId)!;
        const cash = r.accounts
          .find((a) => a.accountId === row.accountId)
          ?.cash.find((c) => c.currency === row.currency);
        return [
          {
            id: row.eventId,
            date: r.day,
            revision: row.revisionId,
            kind: row.kind,
            type: row.kind === 'trade' ? 'Investment activity' : 'Money moved',
            label:
              row.treatment === 'internal_transfer'
                ? 'Between your accounts'
                : row.kind === 'trade'
                  ? 'Trade'
                  : row.kind === 'deposit'
                    ? 'Deposit'
                    : row.kind === 'withdrawal'
                      ? 'Withdrawal'
                      : row.kind === 'transfer'
                        ? 'Transfer'
                        : 'Unclassified cash movement',
            value:
              row.treatment === 'internal_transfer'
                ? amount('0')
                : row.currency === 'EUR'
                  ? amount(row.amount, true)
                  : units(row.amount) + ' ' + row.currency,
            source: account.sourceLabel,
            reference: event.reference ?? '',
            account: account.name,
            treatment: row.treatment.replaceAll('_', ' '),
            cash:
              before && after
                ? nativeAmount(before.toFixed(), row.currency) +
                  ' → ' +
                  nativeAmount(after.toFixed(), row.currency)
                : '—',
            equation,
            pending: false,
          },
        ];
      });
      if (r.previousDay)
        rows.push({
          pending: r.netInvestmentGain.status !== 'complete',
          id: 'day-' + r.day,
          date: r.day,
          revision: '',
          kind: 'deposit',
          type: 'Day results',
          label: 'Net investment gain',
          value: amount(r.netInvestmentGain.amount, true),
          source: 'Reporting close',
          reference: '',
          account: 'Selected accounts',
          treatment: 'Market result',
          cash: '—',
          equation: [
            amount(r.openingValue.amount),
            amount(r.netExternalCashFlow.amount, true),
            amount(r.netInvestmentGain.amount, true),
            '=',
            amount(r.closingValue.amount),
          ].join(' '),
        });
      return rows;
    });
  const bridgeInputs = [
    { day: 'Since ' + baseline.day, moved, market },
    ...scope.map((account) => ({
      day: account.name,
      moved: sum(
        through.map((r) => r.accounts.find((a) => a.accountId === account.id)?.netExternalCashFlow.amount),
      ),
      market: sum(
        through.map((r) => r.accounts.find((a) => a.accountId === account.id)?.netInvestmentGain.amount),
      ),
    })),
  ];
  const bridgeScale = D.max(
    1,
    ...bridgeInputs.map((r) => new D(r.moved ?? 0).abs().plus(new D(r.market ?? 0).abs())),
  );
  const hasLoss = bridgeInputs.some((r) => new D(r.moved ?? 0).lt(0) || new D(r.market ?? 0).lt(0));
  const bridge = bridgeInputs.map((row) => {
    let positive = hasLoss ? 50 : 0,
      negative = positive;
    const segments = (['moved', 'market'] as const).map((role) => {
      const value = new D(row[role] ?? 0);
      const width = value
        .abs()
        .div(bridgeScale)
        .times(hasLoss ? 50 : 100)
        .toNumber();
      const left = value.lt(0) ? negative - width : positive;
      if (value.lt(0)) negative -= width;
      else positive += width;
      return {
        role: role === 'moved' ? role : value.lt(0) ? 'loss' : 'gain',
        left: left + '%',
        width: width + '%',
      };
    });
    return { day: row.day, moved: amount(row.moved, true), market: amount(row.market, true), segments };
  });
  let principal = baseline.closingValue.amount === null ? null : new D(baseline.closingValue.amount);
  const datedValues = history.map((r) => {
    if (r.previousDay)
      principal =
        principal && r.netExternalCashFlow.status === 'complete'
          ? principal.plus(r.netExternalCashFlow.amount!)
          : null;
    const value = r.closingValue.status === 'complete' ? new D(r.closingValue.amount!) : null;
    return { day: r.day, value, principal };
  });
  const samples = datedValues.flatMap((point) =>
    [point.value, point.principal].filter((v): v is Dec => v !== null),
  );
  const low = samples.length ? D.min(...samples) : new D(0);
  const range = samples.length ? D.max(...samples).minus(low) : new D(1);
  function points(key: 'value' | 'principal') {
    let pen = false;
    return datedValues
      .map((point, index) => {
        const v = point[key];
        if (!v) {
          pen = false;
          return '';
        }
        const x = 8 + (index * 584) / Math.max(1, datedValues.length - 1);
        const y = range.isZero() ? 65 : new D(117).minus(v.minus(low).div(range).times(105)).toNumber();
        const command = pen ? 'L' : 'M';
        pen = true;
        return command + x.toFixed(2) + ' ' + y.toFixed(2);
      })
      .join(' ');
  }
  const chart = { value: points('value'), principal: points('principal') };
  const reasons = [...result.closingValue.missing, ...result.netInvestmentGain.missing].map((g) => {
    const name = scope.find((a) => a.id === g.accountId)?.name;
    const instrument = inputs.instruments.find((i) => i.id === g.instrumentId);
    return `${name} · ${g.input.replaceAll('_', ' ')}${instrument ? ' · ' + instrument.name : ''}${g.currency ? ' · ' + g.currency : ''}`;
  });
  const invested = sum(result.contributions.map((c) => c.closingValue));
  const closingValue = result.closingValue.amount;
  const allocation = (() => {
    if (!closingValue || !invested || new D(closingValue).lte(0) || result.closingValue.missing.length)
      return null;
    const valueOf = (id: string) =>
      new D(result.contributions.find((c) => c.instrumentId === id)!.closingValue!);
    const ranked = positions
      .filter((p) => valueOf(p.id).gt(0))
      .sort((a, b) => valueOf(b.id).cmp(valueOf(a.id)));
    const weight = (value: Dec) => value.div(closingValue).times(100).toFixed(1) + '%';
    const group = (label: string, value: Dec, ids: string[]) => ({
      label,
      value: amount(value.toFixed()),
      weight: weight(value),
      ids,
    });
    const groups = ranked.slice(0, 4).map((p) => group(p.symbol, valueOf(p.id), [p.id]));
    const more = ranked.slice(4);
    if (more.length)
      groups.push(
        group(
          more.length + ' more',
          D.sum(...more.map((p) => valueOf(p.id))),
          more.map((p) => p.id),
        ),
      );
    const cash = new D(closingValue).minus(invested);
    if (cash.gt(0)) groups.push(group('Cash', cash, []));
    const top = ranked.slice(0, 3);
    const usd = ranked
      .filter((p) => p.currency === 'USD')
      .reduce((sum, p) => sum.plus(valueOf(p.id)), new D(0));
    return {
      groups,
      concentration: top.length ? weight(D.sum(...top.map((p) => valueOf(p.id)))) : null,
      count: top.length,
      usd: weight(usd),
      sensitivity: amount(usd.times('0.01').toFixed()),
      negativeCash: cash.lt(0) ? weight(new D(invested)) : null,
    };
  })();
  return {
    transferTotal: amount(sum(transferRows.map(transferValue)), true),
    allocation,
    bridge,
    chart,
    positions: positions.map(({ rank, ...p }) => p),
    remainder: amount(extra, true),
    accounts,
    activity,
    reasons: [...new Set(reasons)],
    day,
    opening: amount(baseline.closingValue.amount),
    closing: amount(result.closingValue.amount),
    gain: amount(result.netInvestmentGain.amount, true),
    invested: amount(invested),
    cash: amount(
      result.closingValue.amount && invested
        ? new D(result.closingValue.amount).minus(invested).toFixed()
        : null,
    ),
    moved: amount(moved, true),
    market: amount(market, true),
    periodReturn: twr,
    first: baseline.day,
    dayReturn: result.timeWeightedReturn.value ? formatPercent(result.timeWeightedReturn.value) : '—',
  };
}
export type PortfolioView = ReturnType<typeof portfolioView>;
