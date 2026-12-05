import { D, type Dec } from '../../domain/decimal.ts';
import type { DailyReview } from '../../server/review.server.ts';
import { holdingMark, type HoldingMark } from '../review/logos.ts';
import {
  accountSource,
  dayMonth,
  dayShort,
  money,
  quantity,
  share,
  signedMoney,
  signedPct,
  toneOf,
  usd,
  type Tone,
} from '../review/view-format.server.ts';

/** Holdings as drawn on the v4 Holdings board. Every figure is a finished string; sorting uses server ranks. */

type Kind = 'stock' | 'etf';
const SORT_KEYS = ['name', 'qty', 'price', 'value', 'weight', 'day', 'since'] as const;
export type HoldingsSortKey = (typeof SORT_KEYS)[number];

export type HoldingRow = HoldingMark & {
  id: string;
  symbol: string;
  name: string;
  kind: Kind;
  isCash: boolean;
  tiles: { mono: string; name: string }[];
  qty: string;
  price: string;
  priceMove: string;
  priceTone: Tone;
  value: string;
  weight: string;
  weightBar: number;
  day: string;
  dayTone: Tone;
  since: string;
  sinceSub: string;
  sinceTone: Tone;
  /** 0-based position of this row when sorted ascending by each column. */
  rank: Record<HoldingsSortKey, number>;
  search: string;
  panel: null | {
    label: string;
    heldIn: { mono: string; name: string; qty: string; value: string }[];
    contribution: string | null;
    formula: string;
    formulaHidden: string;
    listing: string;
    evidence: string[];
    missing: string | null;
    spark: { points: string; dots: { x: number; y: number; label: string; price: string }[]; aria: string } | null;
  };
};

const trimRate = (rate: Dec) => {
  const s = rate.toFixed(4);
  return s.replace(/(\.\d\d\d?)0+$/, '$1').replace(/(\.\d\d)0$/, '$1');
};
const andJoin = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export function holdingsView(review: DailyReview) {
  const { result: r, inputs, scope, accounts } = review;
  const history = review.history.filter((h) => h.day <= review.day);
  const base = history[0];
  const isAll = scope.length === accounts.length;
  const scopeName = isAll ? 'All accounts' : scope.length === 1 ? scope[0].name : scope.map((a) => a.name).join(' and ');
  const total = r.closingValue.amount === null ? null : new D(r.closingValue.amount);
  const short = dayShort(review.day);

  // ---- positions in scope
  const contributions = r.contributions.filter((c) => c.accounts.some((a) => scope.some((s) => s.id === a.accountId)));
  const closesOf = (id: string) =>
    inputs.marketData.closes.filter((c) => c.instrumentId === id && c.day <= review.day).sort((a, b) => a.day.localeCompare(b.day));
  const fxFor = (currency: string, day: string) =>
    currency === 'EUR' ? null : inputs.marketData.fxRates.find((f) => f.base === currency && f.quote === 'EUR' && f.day === day) ?? null;

  type Raw = { row: Omit<HoldingRow, 'rank'>; keys: Record<HoldingsSortKey, string | number> };
  const raws: Raw[] = contributions.map((c) => {
    const instrument = inputs.instruments.find((i) => i.id === c.instrumentId)!;
    const symbol = instrument.symbol ?? '?';
    const name = instrument.name ?? symbol;
    const kind: Kind = instrument.kind === 'etf' ? 'etf' : 'stock';
    const value = c.closingValue === null ? null : new D(c.closingValue);
    const gain = c.gain === null ? null : new D(c.gain);
    const qty = c.accounts.reduce((n, a) => n.plus(a.quantity), new D(0));
    const closes = closesOf(c.instrumentId);
    const close = closes.find((x) => x.day === review.day) ?? null;
    const prior = r.previousDay ? closes.find((x) => x.day === r.previousDay) ?? null : null;
    const move = close && prior && !new D(prior.price).isZero() ? new D(close.price).div(prior.price).minus(1) : null;
    const fx = fxFor(instrument.currency, review.day);
    const daily = history.slice(1).map((h) => h.contributions.find((x) => x.instrumentId === c.instrumentId)?.gain);
    const since = daily.some((g) => g === null) ? null : daily.reduce<Dec>((n, g) => n.plus(g ?? 0), new D(0));
    const startValue = base.contributions.find((x) => x.instrumentId === c.instrumentId)?.closingValue;
    const sinceRatio = since && startValue && !new D(startValue).isZero() ? since.div(startValue) : null;
    const held = c.accounts
      .map((a) => ({ account: scope.find((s) => s.id === a.accountId), a }))
      .filter((x): x is { account: NonNullable<typeof x.account>; a: (typeof c.accounts)[number] } => Boolean(x.account));
    const missing = r.closingValue.missing.find((m) => m.instrumentId === c.instrumentId) ?? r.netInvestmentGain.missing.find((m) => m.instrumentId === c.instrumentId);
    const rate = fx ? trimRate(new D(fx.rate)) : null;
    const listing = `${instrument.listing ?? instrument.currency}${kind === 'etf' ? ' · exchange-traded fund' : ' · stock'}`;
    const evidence = [
      close
        ? `Close ${usd(close.price, close.currency)} on ${dayShort(close.day)}${close.source ? ` · ${close.source}` : ''}`
        : `No close on ${short}`,
      instrument.currency === 'EUR'
        ? 'Priced in euros: no exchange rate needed'
        : fx
          ? `${instrument.currency}/EUR ${rate} on ${dayShort(fx.day)}${fx.source ? ` · ${fx.source}` : ''}`
          : `No ${instrument.currency}/EUR rate on ${short}`,
    ];
    const sparkCloses = closes.filter((x) => history.some((h) => h.day === x.day));
    const prices = sparkCloses.map((x) => new D(x.price));
    const lo = prices.length ? D.min(...prices) : new D(0);
    const hi = prices.length ? D.max(...prices) : new D(1);
    const span = hi.minus(lo).isZero() ? new D(1) : hi.minus(lo);
    const step = sparkCloses.length > 1 ? 216 / (sparkCloses.length - 1) : 0;
    const dots = sparkCloses.map((x, i) => ({
      x: Math.round(12 + i * step),
      y: Number(new D(8).plus(new D(1).minus(new D(x.price).minus(lo).div(span)).times(48)).toFixed(1)),
      label: dayMonth(x.day),
      price: usd(x.price, x.currency),
    }));
    const qtyText = quantity(qty);
    const priceText = close ? usd(close.price, close.currency) : 'No close';
    const row: Omit<HoldingRow, 'rank'> = {
      id: c.instrumentId,
      ...holdingMark(symbol),
      symbol,
      name,
      kind,
      isCash: false,
      tiles: held.map(({ account }) => ({ mono: account.monogram, name: account.name })),
      qty: qtyText,
      price: priceText,
      priceMove: move ? signedPct(move) : '—',
      priceTone: toneOf(move),
      value: value ? money(value) : '—',
      weight: value && total ? share(value, total) : '—',
      weightBar: value && total && !total.isZero() ? Math.min(100, Number(value.div(total).times(300).toFixed(1))) : 0,
      day: gain ? signedMoney(gain) : '—',
      dayTone: toneOf(gain),
      since: since ? signedMoney(since) : '—',
      sinceSub: sinceRatio ? signedPct(sinceRatio) : '',
      sinceTone: toneOf(since),
      search: `${symbol} ${name}`.toLowerCase(),
      panel: {
        label: `${name} details`,
        heldIn: held.map(({ account, a }) => ({
          mono: account.monogram,
          name: account.name,
          qty: `${quantity(new D(a.quantity))} sh`,
          value: a.closingValue === null ? '—' : money(a.closingValue),
        })),
        contribution: held.length > 1 && gain ? `Together ${signedMoney(gain)} on ${short}: ${held.map(({ account, a }) => `${account.name} ${a.gain === null ? '—' : money(a.gain, true)}`).join(', ')}` : null,
        formula: close && value ? `${qtyText} × ${priceText}${rate ? ` × ${rate}` : ''} = ${money(value)}` : `${qtyText} × no close`,
        formulaHidden: `quantity × ${priceText}${rate ? ` × ${rate}` : ''}`,
        listing,
        evidence,
        missing: missing
          ? missing.input === 'fx_rate'
            ? `No ${instrument.currency}/EUR rate for ${short} yet, so ${symbol}'s value and market result wait. Nothing is estimated.`
            : `No closing price for ${symbol} on ${short}: the market data hasn't published it, so its value and market result wait. Nothing is estimated.`
          : null,
        spark: dots.length > 1 ? { points: dots.map((d) => `${d.x},${d.y}`).join(' '), dots, aria: `${symbol} closed at ${dots.map((d) => `${d.price} on ${d.label}`).join(', ')}` } : null,
      },
    };
    return {
      row,
      keys: {
        name: symbol,
        qty: qty.toNumber(),
        price: close ? Number(close.price) : -Infinity,
        value: value?.toNumber() ?? -Infinity,
        weight: value?.toNumber() ?? -Infinity,
        day: gain?.toNumber() ?? -Infinity,
        since: since?.toNumber() ?? -Infinity,
      },
    };
  });

  // ---- cash (closing value minus what the holdings are worth)
  const invested = contributions.every((c) => c.closingValue !== null)
    ? contributions.reduce((n, c) => n.plus(c.closingValue!), new D(0))
    : null;
  const cash = total && invested ? total.minus(invested) : null;
  const accountCash = scope.map((account) => {
    const own = r.accounts.find((a) => a.accountId === account.id);
    const eur = own?.cash.filter((c) => c.currency === 'EUR').reduce((n, c) => n.plus(c.closing), new D(0)) ?? new D(0);
    return { account, eur };
  });

  const rank = (key: HoldingsSortKey) => {
    const order = [...raws].sort((a, b) => (a.keys[key] < b.keys[key] ? -1 : a.keys[key] > b.keys[key] ? 1 : 0));
    return new Map(order.map((x, i) => [x.row.id, i]));
  };
  const ranks = Object.fromEntries(SORT_KEYS.map((k) => [k, rank(k)])) as Record<HoldingsSortKey, Map<string, number>>;
  const rows: HoldingRow[] = raws
    .sort((a, b) => Number(b.keys.value) - Number(a.keys.value))
    .map(({ row }) => ({ ...row, rank: Object.fromEntries(SORT_KEYS.map((k) => [k, ranks[k].get(row.id)!])) as Record<HoldingsSortKey, number> }));
  const cashRow: HoldingRow | null = cash
    ? {
        id: 'EUR',
        logo: null,
        pad: '0',
        fit: 'cover',
        monogram: '€',
        symbol: 'EUR',
        name: 'Euro cash',
        kind: 'stock',
        isCash: true,
        tiles: accountCash.filter((c) => !c.eur.isZero()).map(({ account }) => ({ mono: account.monogram, name: account.name })),
        qty: '',
        price: '',
        priceMove: '',
        priceTone: 'neutral',
        value: money(cash),
        weight: total ? share(cash, total) : '—',
        weightBar: total && !total.isZero() ? Math.max(0, Math.min(100, Number(cash.div(total).times(300).toFixed(1)))) : 0,
        day: money('0'),
        dayTone: 'neutral',
        since: '—',
        sinceSub: 'not a gain',
        sinceTone: 'neutral',
        rank: Object.fromEntries(SORT_KEYS.map((k) => [k, -1])) as Record<HoldingsSortKey, number>,
        search: 'eur euro cash',
        panel: null,
      }
    : null;

  // ---- totals per type filter (the table footer)
  const sumOf = (list: Raw[], pick: (x: Raw) => string | number) =>
    list.reduce<Dec | null>((n, x) => {
      const v = pick(x);
      return n === null || v === -Infinity ? null : n.plus(new D(v));
    }, new D(0));
  const dayAll = r.netInvestmentGain.amount === null ? null : new D(r.netInvestmentGain.amount);
  const sinceAll = history.slice(1).every((h) => h.netInvestmentGain.amount !== null)
    ? history.slice(1).reduce((n, h) => n.plus(h.netInvestmentGain.amount!), new D(0))
    : null;
  const footer = (kind: 'all' | Kind) => {
    if (kind === 'all')
      return {
        label: 'Total',
        value: total ? money(total) : '—',
        weight: total ? '100.0%' : '—',
        day: dayAll ? signedMoney(dayAll) : '—',
        dayTone: toneOf(dayAll),
        since: sinceAll ? signedMoney(sinceAll) : '—',
        sinceTone: toneOf(sinceAll),
      };
    const list = raws.filter((x) => x.row.kind === kind);
    const value = sumOf(list, (x) => (x.row.value === '—' ? -Infinity : contributions.find((c) => c.instrumentId === x.row.id)!.closingValue!));
    const day = sumOf(list, (x) => contributions.find((c) => c.instrumentId === x.row.id)!.gain ?? -Infinity);
    const since = sumOf(list, (x) => x.keys.since);
    return {
      label: 'Shown',
      value: value ? money(value) : '—',
      weight: value && total ? share(value, total) : '—',
      day: day ? signedMoney(day) : '—',
      dayTone: toneOf(day),
      since: since ? signedMoney(since) : '—',
      sinceTone: toneOf(since),
    };
  };

  // ---- where your money sits
  const ranked = rows.filter((p) => p.value !== '—').map((p) => ({ p, v: new D(contributions.find((c) => c.instrumentId === p.id)!.closingValue!) }));
  const allocation = (() => {
    if (!total || !invested || total.lte(0) || !ranked.length) return null;
    const segs = ranked.slice(0, 4).map(({ p, v }) => ({ key: p.symbol, label: p.symbol, pct: share(v, total), flex: Number(v.div(total).times(100).toFixed(3)), ids: [p.id], kind: 'holding' as const }));
    const rest = ranked.slice(4);
    if (rest.length) {
      const v = rest.reduce((n, x) => n.plus(x.v), new D(0));
      segs.push({ key: 'MORE', label: `${rest.length} more`, pct: share(v, total), flex: Number(v.div(total).times(100).toFixed(3)), ids: rest.map((x) => x.p.id), kind: 'holding' as const });
    }
    const cashSeg = cash && cash.gt(0) ? { key: 'EUR', label: 'Cash', pct: share(cash, total), flex: Number(cash.div(total).times(100).toFixed(3)), ids: ['EUR'], kind: 'cash' as const } : null;
    const top = ranked.slice(0, 3);
    const topValue = top.reduce((n, x) => n.plus(x.v), new D(0));
    const usdValue = ranked.filter(({ p }) => inputs.instruments.find((i) => i.id === p.id)?.currency === 'USD').reduce((n, x) => n.plus(x.v), new D(0));
    const etfs = ranked.filter(({ p }) => p.kind === 'etf');
    const etfValue = etfs.reduce((n, x) => n.plus(x.v), new D(0));
    const stocks = ranked.length - etfs.length;
    const groups = [...segs, ...(cashSeg ? [cashSeg] : [])];
    const segSum = groups.reduce((n, g) => n + g.flex, 0);
    // The bar width (px) at which a segment's label fits inside it; the CSS hides it below that.
    const SIZES = [260, 300, 340, 420, 520, 640, 760, 900, 1100, 1160];
    const valueOf = (g: (typeof groups)[number]) =>
      g.kind === 'cash' ? cash! : g.key === 'MORE' ? rest.reduce((n, x) => n.plus(x.v), new D(0)) : ranked.find((x) => x.p.symbol === g.key)!.v;
    return {
      aria: `Share of ${money(total)} by holding`,
      segments: groups.map((s, i) => {
        const fraction = s.flex / segSum;
        const need = ((s.label + ' ' + s.pct).length * 7.4 + 26) / Math.max(fraction, 1e-6);
        const size = s.flex >= 12 ? SIZES.find((x) => x >= need) ?? null : null;
        return {
          ...s,
          flex: Number((fraction * 1000).toFixed(2)),
          rank: s.kind === 'cash' ? 'cash' : String(Math.min(i + 1, 5)),
          labelSize: size,
          aria: `${s.key === 'MORE' ? s.label + ' holdings' : s.label}, ${s.pct}, ${money(valueOf(s))}`,
        };
      }),
      gaps: 2 * (groups.length - 1),
      more: rest.map(({ p, v }) => ({ symbol: p.symbol, pct: share(v, total), id: p.id })),
      topFraction: Number((Number(topValue.div(total).times(100).toFixed(3)) / segSum).toFixed(5)),
      topCount: top.length,
      topPct: share(topValue, total),
      facts: [
        { figure: share(topValue, total), text: `in your top ${top.length === 3 ? 'three' : top.length}: ${andJoin(top.map((x) => x.p.symbol))}` },
        { figure: share(usdValue, total), text: `priced in US dollars · a 1% move in USD/EUR ≈ ${money(usdValue.times('0.01').toDecimalPlaces(0))}`.replace(/\.00$/, '') },
        {
          figure: share(etfValue, total),
          text: etfs.length
            ? `in ${andJoin(etfs.map((x) => x.p.symbol))}, ${etfs.length === 1 ? 'an exchange-traded fund' : 'exchange-traded funds'}; ${stocks} single stocks hold the rest`
            : 'in funds: everything here is single stocks',
        },
      ],
      negativeCash: cash && cash.lt(0) ? `Cash is below zero here (${money(cash)}), so the holdings add up to ${share(invested, total)}.` : null,
    };
  })();

  // ---- summary cards
  const dayRatio = r.timeWeightedReturn.value === null ? null : new D(r.timeWeightedReturn.value);
  const returns = history.slice(1).map((h) => h.timeWeightedReturn.value);
  const twr = returns.some((x) => x === null) ? null : returns.reduce<Dec>((n, x) => n.times(new D(x!).plus(1)), new D(1)).minus(1);
  const flow = r.netExternalCashFlow.amount === null ? null : new D(r.netExternalCashFlow.amount);
  const fxToday = inputs.marketData.fxRates.find((f) => f.base === 'USD' && f.quote === 'EUR' && f.day === review.day);

  const scopeHref = (slugs: string) => ({ accounts: slugs });
  return {
    scopeName,
    total: total ? money(total) : '—',
    subtitle: {
      count: `${rows.length} positions${cashRow ? ' and cash' : ''}`,
      day: short,
      fx: fxToday ? `USD/EUR ${trimRate(new D(fxToday.rate))}` : null,
    },
    scopes: [
      { slug: 'all', mono: 'ALL', label: 'All accounts', selected: isAll, ...scopeHref('all') },
      ...accounts.map((a) => ({ slug: a.slug, mono: a.monogram, label: a.name, selected: !isAll && scope.length === 1 && scope[0].id === a.id, ...scopeHref(a.slug) })),
    ],
    cards: [
      { label: 'Invested', value: invested ? money(invested) : '—', tone: 'neutral' as Tone, note: invested && total ? `${share(invested, total)} of the portfolio` : '' },
      {
        label: 'Cash',
        value: cash ? money(cash) : '—',
        tone: 'neutral' as Tone,
        note: scope.length > 1 ? accountCash.map(({ account, eur }) => `${account.monogram} ${money(eur)}`).join(' · ') : cash?.isNegative() ? 'Below zero in this account' : 'Held in euros',
      },
      {
        label: `Market result · ${short}`,
        value: dayAll ? signedMoney(dayAll) : '—',
        tone: toneOf(dayAll),
        note: `Return ${dayRatio ? signedPct(dayRatio) : '—'} · ${flow && !flow.isZero() ? (flow.isPositive() ? 'the deposit isn’t counted' : 'the withdrawal isn’t counted') : 'no money moved'}`,
      },
      {
        label: `Market result · since ${dayShort(base.day)}`,
        value: sinceAll ? signedMoney(sinceAll) : '—',
        tone: toneOf(sinceAll),
        note: `Return ${twr ? signedPct(twr) : '—'} · time-weighted`,
      },
    ],
    allocation,
    columns: [
      { key: 'name', label: 'Holding', cls: 'c-hold' },
      { key: 'qty', label: 'Quantity', cls: 'c-qty' },
      { key: 'price', label: 'Price · day', cls: 'c-price' },
      { key: 'value', label: 'Value', cls: 'c-value' },
      { key: 'weight', label: 'Weight', cls: 'c-weight' },
      { key: 'day', label: `Market · ${dayMonth(review.day)}`, cls: 'c-day' },
      { key: 'since', label: `Since ${dayMonth(base.day)}`, cls: 'c-since' },
    ] as { key: HoldingsSortKey; label: string; cls: string }[],
    rows,
    cash: cashRow,
    footers: { all: footer('all'), stock: footer('stock'), etf: footer('etf') },
    costBasis: `Needs what you paid. Cost basis isn't imported yet, so Nestfolio shows only what it can prove: the market result since ${dayShort(base.day)}.`,
    sources: scope.map((a) => ({ mono: a.monogram, name: a.name, source: accountSource(a) })),
    note: 'Values are closing prices × quantity × USD/EUR. Money you moved never counts as a gain.',
  };
}

export type HoldingsView = ReturnType<typeof holdingsView>;
