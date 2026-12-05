import { D, type Dec } from '../../domain/decimal.ts';
import type { ActivityRow, LedgerRevisionInput, ScopedDailyResult } from '../../domain/daily-result.ts';
import { formatPercent } from '../../domain/format.ts';
import type { DailyReview, ReviewAccount } from '../../server/review.server.ts';
import { selectionView } from '../review/selection-view.server.ts';
import {
  accountSource,
  arrow,
  dayShort,
  money,
  quantity,
  signedMoney,
  signedPct,
  toneOf,
  type Tone,
} from '../review/view-format.server.ts';

/** Activity as drawn on the v4 Activity board. Every figure is a finished string. */

export type ItemKind = 'cash' | 'result' | 'trade';
export type Icon = 'in' | 'out' | 'transfer' | 'result' | 'base' | 'pending' | 'trade';
/** How a row's tile and tag are drawn: money moved (violet), between accounts, unverified (dashed), or plain. */
export type Look = 'moved' | 'internal' | 'unverified' | 'waiting' | 'plain';

export type ActivityItem = {
  id: string;
  kind: ItemKind;
  icon: Icon;
  look: Look;
  title: string;
  tag: string;
  sub: string;
  amount: string;
  amountTone: Tone | 'moved' | 'muted';
  note: string;
  noteTone: Tone | 'muted';
  panel: null | {
    label: string;
    facts: { k: string; v: string; tone?: Tone | 'moved' }[];
    howHead: string;
    how: string;
    equation: string | null;
    movers: { symbol: string; pct: string; value: string; tone: Tone }[];
    links: { href: string; label: string; primary?: boolean }[];
  };
};

const words = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const count = (n: number) => words[n] ?? String(n);
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const sumOf = (xs: (Dec | null)[]) => (xs.some((x) => x === null) ? null : xs.reduce<Dec>((n, x) => n.plus(x!), new D(0)));
const plain = (value: Dec | string) => money(new D(value).abs());

export function activityView(review: DailyReview, options: { sample: boolean; receipts: Record<string, string> }) {
  const { inputs, scope, accounts } = review;
  const isAll = scope.length === accounts.length;
  const scopeName = isAll ? 'All accounts' : scope.length === 1 ? scope[0].name : scope.map((a) => a.name).join(' and ');
  const days = review.history.filter((h) => h.day <= review.day);
  const base = days[0];
  const tracked = days.slice(1);
  const latest = review.latestCompletedDay;
  const query = (day: string) => `?day=${day}&accounts=${isAll ? 'all' : scope.map((a) => a.slug).join(',')}`;
  const prefix = options.sample ? '/sample' : '';
  const accountOf = (id: string) => scope.find((a) => a.id === id) ?? accounts.find((a) => a.id === id)!;
  const eventOf = (id: string) => inputs.ledger.find((e) => e.eventId === id)!;
  const fxOn = (currency: string, day: string) =>
    currency === 'EUR' ? new D(1) : (() => {
      const r = inputs.marketData.fxRates.find((f) => f.base === currency && f.quote === 'EUR' && f.day === day);
      return r ? new D(r.rate) : null;
    })();
  /** The event's cash amount in euros, or null when the rate is missing. */
  const eur = (row: { amount: string; currency: string; day: string }) => {
    const fx = fxOn(row.currency, row.day);
    return fx ? new D(row.amount).times(fx) : null;
  };
  const amountText = (row: ActivityRow, signed = true) => {
    const value = eur(row);
    return value ? money(value, signed) : `${quantity(new D(row.amount))} ${row.currency}`;
  };
  const usdRate = (day: string) => inputs.marketData.fxRates.find((f) => f.base === 'USD' && f.quote === 'EUR' && f.day === day);
  const rateText = (day: string) => {
    const r = usdRate(day);
    return r ? new D(r.rate).toFixed(4).replace(/(\.\d\d\d?)0+$/, '$1').replace(/(\.\d\d)0$/, '$1') : null;
  };
  /** EUR cash of an account after a day's close, or null when that close isn't known. */
  const cashAfter = (r: ScopedDailyResult, accountId: string) => {
    const own = r.accounts.find((a) => a.accountId === accountId);
    if (!own || own.closingValue.status !== 'complete') return null;
    return own.cash.filter((c) => c.currency === 'EUR').reduce((n, c) => n.plus(c.closing), new D(0));
  };
  const cashLine = (accountId: string, from: ScopedDailyResult | undefined, to: ScopedDailyResult) => {
    const a = from ? cashAfter(from, accountId) : null;
    const b = cashAfter(to, accountId);
    return a && b ? `${money(a)} → ${money(b)}` : b ? money(b) : '—';
  };

  // ---- per day: money moved and market result for the scope
  type Day = {
    r: ScopedDailyResult;
    prev: ScopedDailyResult;
    moved: Dec | null;
    market: Dec | null;
    rows: ActivityRow[];
    external: ActivityRow[];
    internal: ActivityRow[];
    unverified: ActivityRow[];
    trades: ActivityRow[];
  };
  const perDay: Day[] = tracked.map((r, i) => {
    const rows = r.activity;
    return {
      r,
      prev: days[i],
      moved: r.netExternalCashFlow.status === 'complete' ? new D(r.netExternalCashFlow.amount!) : null,
      market: r.netInvestmentGain.status === 'complete' ? new D(r.netInvestmentGain.amount!) : null,
      rows,
      external: rows.filter((x) => x.treatment === 'external_cash_flow'),
      internal: rows.filter((x) => x.treatment === 'internal_transfer'),
      unverified: rows.filter((x) => x.treatment === 'pending'),
      trades: rows.filter((x) => x.treatment === 'investment_activity'),
    };
  });
  const moved = sumOf(perDay.map((d) => d.moved));
  const market = sumOf(perDay.map((d) => d.market));
  const returns = tracked.map((r) => r.timeWeightedReturn.value);
  const twr = returns.some((x) => x === null) || !returns.length ? null : returns.reduce<Dec>((n, x) => n.times(new D(x!).plus(1)), new D(1)).minus(1);
  const start = base.closingValue.status === 'complete' ? new D(base.closingValue.amount!) : null;
  const endDay = days.at(-1)!;
  const end = endDay.closingValue.status === 'complete' ? new D(endDay.closingValue.amount!) : null;
  const change = start && end ? end.minus(start) : null;
  const baseShort = dayShort(base.day);
  const waiting = perDay.filter((d) => d.market === null);

  // ---- hero: the two numbers that never mix
  const hero = (() => {
    if (!tracked.length || moved === null || market === null)
      return {
        movedVerb: '',
        moved: '',
        marketVerb: '',
        market: '',
        marketTone: 'neutral' as Tone,
        plainLine: !tracked.length
          ? `Tracking starts at the ${baseShort} close.`
          : change
            ? `Value ${change.isNegative() ? 'fell' : 'rose'} ${plain(change)} since ${baseShort}.`
            : `Value since ${baseShort} waits for a closing price.`,
      };
    return {
      movedVerb: moved.isPositive() ? 'You added' : moved.isNegative() ? 'You took out' : 'You moved',
      moved: plain(moved),
      marketVerb: market.isNegative() ? 'took away' : 'added',
      market: `${arrow(market)} ${plain(market)}`.trim(),
      marketTone: toneOf(market),
      plainLine: null,
    };
  })();
  const unconfirmed = perDay.flatMap((d) => d.unverified);
  const heroNote = [
    tracked.length && (moved === null || market === null)
      ? unconfirmed.length
        ? `How much of that was the market can't be said until you confirm ${unconfirmed.length === 1 ? 'one cash movement' : `${unconfirmed.length} cash movements`}.`
        : 'How much of that was the market waits for missing evidence.'
      : '',
    start && end ? `${money(start)} at the ${baseShort} close, ${money(end)} at the ${dayShort(endDay.day)} close.` : '',
    twr ? `Return ${signedPct(twr)}, time-weighted.` : '',
    moved && market && moved.isNegative() && market.isPositive() && change?.isNegative()
      ? `The account is ${plain(change)} lower, yet it lost nothing: the money was moved out.`
      : '',
    moved?.isZero() && isAll && tracked.length ? 'No money came in or went out.' : '',
  ]
    .filter(Boolean)
    .join(' ');
  /** Shown only while balances are visible: it reveals the ratio of two balances. */
  const heroShare =
    moved && market && change && moved.isPositive() && market.isPositive() && change.isPositive()
      ? `${moved.div(change).times(100).toDecimalPlaces(0).toFixed()}% of the growth is your own money, not returns.`
      : null;

  // ---- bars: one diverging scale for the total and each day
  const daySub = (d: Day) => {
    if (d.unverified.length) return 'Unconfirmed cash';
    if (d.external.length) {
      const kinds = new Set(d.external.map((x) => (x.kind === 'transfer' ? `Transfer ${new D(x.amount).isPositive() ? 'in' : 'out'}` : x.kind === 'deposit' ? 'Deposit' : x.kind === 'withdrawal' ? 'Withdrawal' : 'Money moved')));
      return [...kinds].join(' · ');
    }
    if (d.internal.length) return 'Transfer between accounts';
    return 'No money moved';
  };
  const barInputs = [
    { label: `Since ${baseShort}`, sub: plural(tracked.length, 'confirmed day'), moved, market, total: true },
    ...perDay.slice().reverse().map((d) => ({ label: dayShort(d.r.day), sub: daySub(d), moved: d.moved, market: d.market, total: false })),
  ];
  const pos = (v: Dec | null) => (v && v.isPositive() ? v : new D(0));
  const neg = (v: Dec | null) => (v && v.isNegative() ? v.neg() : new D(0));
  const P = D.max(new D(1), ...barInputs.map((b) => pos(b.moved).plus(pos(b.market))));
  const N = D.max(new D(0), ...barInputs.map((b) => neg(b.moved).plus(neg(b.market))));
  const span = P.plus(N);
  const pc = (v: Dec) => `${v.div(span).times(100).toFixed(2)}%`;
  const bars = barInputs.map((b) => {
    const segs: { left: string; width: string; role: 'moved' | 'gain' | 'loss' }[] = [];
    let up = new D(0);
    let down = new D(0);
    const add = (v: Dec | null, role: 'moved' | 'gain' | 'loss') => {
      if (!v || v.isZero()) return;
      if (v.isPositive()) {
        segs.push({ left: pc(N.plus(up)), width: pc(v), role });
        up = up.plus(v);
      } else {
        down = down.plus(v.neg());
        segs.push({ left: pc(N.minus(down)), width: pc(v.neg()), role });
      }
    };
    add(b.moved, 'moved');
    add(b.market, b.market?.isNegative() ? 'loss' : 'gain');
    const net = b.moved && b.market ? b.moved.plus(b.market) : null;
    const movedText = b.moved === null ? 'moved waits' : b.moved.isZero() ? `${money('0')} moved` : `${money(b.moved, true)} ${b.moved.isPositive() ? 'in' : 'out'}`;
    const marketText = b.market === null ? 'market waits' : `${signedMoney(b.market)} market`;
    return {
      label: b.label,
      sub: b.sub,
      total: b.total,
      segs,
      net: net ? money(net, true) : '—',
      moved: movedText,
      market: marketText,
      marketTone: toneOf(b.market),
      aria: `${b.label}: value ${net ? money(net, true) : 'waits'}, of which money you moved ${b.moved ? money(b.moved, true) : 'waits'} and market result ${b.market ? signedMoney(b.market) : 'waits'}`,
    };
  });
  const internalLegs = perDay.flatMap((d) => d.internal.filter((x) => new D(x.amount).isPositive()).map((x) => ({ x, day: d.r.day })));
  const bridgeFoot = [
    ...internalLegs.map(({ x, day }) => {
      const other = eventOf(x.eventId).counterpartEventId;
      const from = other ? accountOf(eventOf(other).accountId).name : 'another account';
      return `The ${amountText(x, false)} moved from ${from} to ${accountOf(x.accountId).name} on ${dayShort(day)} stays out of both: across all accounts it nets to zero.`;
    }),
    'Bars share one scale; the line is zero.',
  ].join(' ');

  // ---- the ledger, newest day first
  const items: { day: string; item: ActivityItem }[] = [];
  const push = (day: string, item: ActivityItem) => items.push({ day, item });
  const pendingDays = review.day === latest ? selectionView(review).pendingDays.filter((d) => d > latest).sort().reverse() : [];
  for (const day of pendingDays)
    push(day, {
      id: 'pending-' + day,
      kind: 'result',
      icon: 'pending',
      look: 'waiting',
      title: 'Day result',
      tag: 'Still closing',
      sub: 'Shown once every account has reported. Nothing is estimated before then.',
      amount: 'Closing',
      amountTone: 'muted',
      note: 'not final',
      noteTone: 'muted',
      panel: null,
    });

  for (const d of perDay.slice().reverse()) {
    const day = d.r.day;
    const short = dayShort(day);
    const gainText = d.market ? signedMoney(d.market) : null;
    const ret = d.r.timeWeightedReturn.value === null ? null : new D(d.r.timeWeightedReturn.value);
    const links = (row: ActivityRow) => [
      ...(!options.sample ? [{ href: `/activity/${row.eventId}/classify${query(day)}`, label: 'Review classification and revisions' }] : []),
      ...(options.receipts[row.eventId] ? [{ href: `/add-account?receipt=${options.receipts[row.eventId]}`, label: 'Import receipt' }] : []),
    ];
    const done = new Set<string>();
    for (const row of d.rows) {
      if (done.has(row.eventId)) continue;
      const event = eventOf(row.eventId);
      const account = accountOf(row.accountId);
      const ref = event.reference ?? '';
      const value = new D(row.amount);
      const isIn = value.isPositive();
      if (row.treatment === 'investment_activity') {
        const instrument = inputs.instruments.find((i) => i.id === event.instrumentId);
        const qty = event.quantity ? new D(event.quantity) : null;
        push(day, {
          id: row.eventId,
          kind: 'trade',
          icon: 'trade',
          look: 'plain',
          title: `${qty?.isNegative() ? 'Sold' : 'Bought'} ${qty ? quantity(qty.abs()) : ''} ${instrument?.symbol ?? 'a holding'}`.replace(/\s+/g, ' '),
          tag: 'Trade',
          sub: [account.name, instrument?.listing, short].filter(Boolean).join(' · '),
          amount: amountText(row),
          amountTone: 'neutral',
          note: isIn ? 'to cash' : 'from cash',
          noteTone: 'muted',
          panel: {
            label: 'Trade details',
            facts: [
              { k: 'Account', v: `${account.name} (${account.monogram})` },
              { k: 'Source', v: accountSource(account) },
              ...(ref ? [{ k: 'Reference', v: ref }] : []),
              { k: `${account.name} cash`, v: cashLine(account.id, d.prev, d.r) },
            ],
            howHead: 'How it’s counted',
            how: `A trade swaps a holding for cash inside the account, so it isn't money moved. Any difference from the holding's value counts in ${short}'s market result.`,
            equation: null,
            movers: [],
            links: links(row),
          },
        });
        continue;
      }
      if (row.treatment === 'pending') {
        push(day, {
          id: row.eventId,
          kind: 'cash',
          icon: isIn ? 'in' : 'out',
          look: 'unverified',
          title: `Money ${isIn ? 'into' : 'out of'} ${account.name}`,
          tag: 'Not yet confirmed',
          sub: [short, ref, 'not yet confirmed'].filter(Boolean).join(' · '),
          amount: amountText(row),
          amountTone: 'muted',
          note: 'unconfirmed',
          noteTone: 'muted',
          panel: {
            label: 'Unconfirmed cash details',
            facts: [
              { k: 'Account', v: `${account.name} (${account.monogram})` },
              { k: 'Source', v: accountSource(account) },
              ...(ref ? [{ k: 'Reference', v: ref }] : []),
              { k: `${account.name} cash`, v: cashLine(account.id, d.prev, d.r) },
            ],
            howHead: 'Where did it come from?',
            how: `Until you say, ${short}'s result for ${account.name} stays unsplit. The closing value is still shown.`,
            equation: null,
            movers: [],
            links: options.sample ? [] : [{ href: `/activity/${row.eventId}/classify${query(day)}`, label: 'Say where it came from', primary: true }, ...links(row).slice(1)],
          },
        });
        continue;
      }
      const otherId = event.counterpartEventId;
      const otherEvent = otherId ? inputs.ledger.find((e) => e.eventId === otherId) : undefined;
      if (row.treatment === 'internal_transfer' && otherEvent) {
        const otherRow = d.rows.find((x) => x.eventId === otherId);
        done.add(otherId!);
        const out: { row: ActivityRow | undefined; event: LedgerRevisionInput } = isIn ? { row: otherRow, event: otherEvent } : { row, event };
        const inn: { row: ActivityRow | undefined; event: LedgerRevisionInput } = isIn ? { row, event } : { row: otherRow, event: otherEvent };
        const outAcc = accountOf(out.event.accountId);
        const inAcc = accountOf(inn.event.accountId);
        const firstSource = (a: ReviewAccount) => a.sourceLabel;
        push(day, {
          id: row.eventId,
          kind: 'cash',
          icon: 'transfer',
          look: 'internal',
          title: `Transfer · ${outAcc.name} → ${inAcc.name}`,
          tag: 'Between your accounts',
          sub: `Matched · ${out.event.reference ?? '—'} ↔ ${inn.event.reference ?? '—'}`,
          amount: inn.row ? amountText(inn.row, false) : plain(row.amount),
          amountTone: 'neutral',
          note: `nets to ${money('0')}`,
          noteTone: 'muted',
          panel: {
            label: 'Transfer details',
            facts: [
              { k: `Out · ${outAcc.name}`, v: out.row ? amountText(out.row) : '—', tone: 'moved' },
              { k: 'Source', v: [firstSource(outAcc), out.event.reference].filter(Boolean).join(' · ') },
              { k: `In · ${inAcc.name}`, v: inn.row ? amountText(inn.row) : '—', tone: 'moved' },
              { k: 'Source', v: [firstSource(inAcc), inn.event.reference].filter(Boolean).join(' · ') },
              { k: `${outAcc.name} cash`, v: cashLine(outAcc.id, d.prev, d.r) },
              { k: `${inAcc.name} cash`, v: cashLine(inAcc.id, d.prev, d.r) },
            ],
            howHead: 'How it’s counted',
            how: 'Both legs were found and matched: same amount, same day. Across these accounts the money never left, so it’s neither money in nor a gain. Pick one account and it shows as money in or out.',
            equation: null,
            movers: [],
            links: links(row),
          },
        });
        continue;
      }
      // External: a deposit, withdrawal, or a transfer seen from one account.
      const isTransfer = row.kind === 'transfer';
      const otherAcc = otherEvent ? accounts.find((a) => a.id === otherEvent.accountId) : undefined;
      const title = isTransfer
        ? `Transfer ${isIn ? 'in from' : 'out to'} ${otherAcc?.name ?? 'another account'}`
        : row.kind === 'deposit'
          ? `Deposit into ${account.name}`
          : row.kind === 'withdrawal'
            ? `Withdrawal from ${account.name}`
            : `Money ${isIn ? 'into' : 'out of'} ${account.name}`;
      push(day, {
        id: row.eventId,
        kind: 'cash',
        icon: isIn ? 'in' : 'out',
        look: 'moved',
        title,
        tag: isIn ? 'Not a gain' : 'Not a loss',
        sub: isTransfer
          ? [ref, otherEvent?.reference && otherAcc ? `paired with ${otherEvent.reference} in ${otherAcc.name}` : ''].filter(Boolean).join(' · ')
          : [isIn ? 'From your bank' : 'To your bank', ref].filter(Boolean).join(' · '),
        amount: amountText(row),
        amountTone: 'moved',
        note: isIn ? 'money in' : 'money out',
        noteTone: 'muted',
        panel: {
          label: `${isTransfer ? 'Transfer' : row.kind === 'withdrawal' ? 'Withdrawal' : 'Deposit'} details`,
          facts: [
            { k: 'Account', v: `${account.name} (${account.monogram})` },
            { k: 'Source', v: accountSource(account) },
            ...(ref ? [{ k: 'Reference', v: ref }] : []),
            ...(isTransfer && otherEvent && otherAcc ? [{ k: 'Other leg', v: `${otherEvent.reference ?? '—'} · ${otherAcc.name}` }] : []),
            { k: `${account.name} cash`, v: cashLine(account.id, d.prev, d.r) },
          ],
          howHead: 'How it’s counted',
          how: isTransfer
            ? `Seen from ${account.name} alone, this is money ${isIn ? 'in' : 'out'}, so ${short}’s market result${gainText ? ` of ${gainText}` : ''} leaves it out. Switch to All accounts and it becomes an internal transfer that nets to zero.`
            : `Confirmed as money ${isIn ? 'in' : 'out'}. It ${isIn ? 'raised' : 'lowered'} the balance, but ${short}’s market result${gainText ? ` of ${gainText}${ret ? ` (${formatPercent(ret.toFixed())})` : ''}` : ''} leaves it out. Half of it sits in that day’s return base, the same method Today uses.`,
          equation: null,
          movers: [],
          links: [{ href: `${prefix}/today${query(day)}`, label: `Open Today · ${short}` }, ...links(row)],
        },
      });
    }

    // The day's market result.
    const opening = d.r.openingValue.status === 'complete' ? new D(d.r.openingValue.amount!) : null;
    const closing = d.r.closingValue.status === 'complete' ? new D(d.r.closingValue.amount!) : null;
    const contributions = d.r.contributions;
    const closesOn = (id: string, on: string) => inputs.marketData.closes.find((c) => c.instrumentId === id && c.day === on);
    const movers = contributions
      .filter((c) => c.gain !== null)
      .map((c) => {
        const instrument = inputs.instruments.find((i) => i.id === c.instrumentId);
        const now = closesOn(c.instrumentId, day);
        const then = closesOn(c.instrumentId, d.prev.day);
        const move = now && then && !new D(then.price).isZero() ? new D(now.price).div(then.price).minus(1) : null;
        return { c, instrument, move, gain: new D(c.gain!) };
      })
      .sort((a, b) => b.gain.cmp(a.gain));
    const top = movers.slice(0, 3);
    const worst = movers.at(-1);
    const shownMovers = worst && worst.gain.isNegative() && !top.includes(worst) ? [...top, worst] : top;
    const rate = rateText(day);
    const withheld = d.market === null;
    const supported = d.r.netInvestmentGain.amount === null ? null : new D(d.r.netInvestmentGain.amount);
    const blocking = [...new Set(d.r.netInvestmentGain.missing.map((m) => m.accountId))].map((id) => accountOf(id).name);
    const blockingReason = d.unverified.length ? 'its cash is confirmed' : 'its evidence arrives';
    push(day, {
      id: 'result-' + day,
      kind: 'result',
      icon: 'result',
      look: withheld ? 'waiting' : 'plain',
      title: 'Market result',
      tag: withheld ? 'Waits for you' : '',
      sub: withheld
        ? `${blocking.join(' and ') || 'An account'} ${blocking.length > 1 ? 'wait' : 'waits'} until ${blockingReason}, so the day stays unsplit`
        : `${plural(contributions.length, 'holding')} · prices × quantity${rate ? ` × USD/EUR ${rate}` : ''}`,
      amount: withheld ? (supported && d.r.netInvestmentGain.status === 'partial' ? signedMoney(supported) : 'Waits') : signedMoney(d.market!),
      amountTone: withheld ? 'muted' : toneOf(d.market),
      note: withheld
        ? d.r.netInvestmentGain.status === 'partial'
          ? `across ${d.r.netInvestmentGain.coverage.accountIds.length} of ${d.r.netInvestmentGain.coverage.of} accounts`
          : 'unsplit'
        : ret
          ? signedPct(ret)
          : '',
      noteTone: withheld ? 'muted' : toneOf(ret),
      panel: {
        label: `${short} result details`,
        facts: [
          { k: 'Opening value', v: opening ? money(opening) : '—' },
          { k: 'Money you moved', v: d.moved ? money(d.moved, true) : 'waits', tone: d.moved && !d.moved.isZero() ? 'moved' : undefined },
          { k: 'Market result', v: d.market ? signedMoney(d.market) : 'waits', tone: toneOf(d.market) },
          { k: 'Closing value', v: closing ? money(closing) : '—' },
        ],
        howHead: 'How the close adds up',
        how: withheld
          ? `Value ${opening && closing ? `changed ${money(closing.minus(opening), true)}` : 'changed'} on ${short}, but how much was the market can’t be said until every cash movement is confirmed. Nothing is estimated.`
          : 'Opening value plus money you moved plus the market result gives the close, to the cent. The return divides the result by the opening value plus half the money moved.',
        equation:
          !withheld && opening && closing && d.moved
            ? `${money(opening)} + ${money(d.moved)} moved ${d.market!.isNegative() ? '−' : '+'} ${plain(d.market!)} market = ${money(closing)}`
            : null,
        movers: withheld
          ? []
          : shownMovers.map((m) => ({
              symbol: m.instrument?.symbol ?? '?',
              pct: m.move ? `${signedPct(m.move)} in ${m.instrument?.currency ?? 'USD'}` : '',
              value: signedMoney(m.gain),
              tone: toneOf(m.gain),
            })),
        links: [{ href: `${prefix}/today${query(day)}`, label: `Open Today · ${short}` }],
      },
    });
  }

  // The baseline.
  const baseInvested = sumOf(base.contributions.map((c) => (c.closingValue === null ? null : new D(c.closingValue))));
  push(base.day, {
    id: 'base',
    kind: 'result',
    icon: 'base',
    look: 'plain',
    title: 'Tracking started',
    tag: '',
    sub: 'Starting value · no gain is claimed for day one',
    amount: start ? money(start) : '—',
    amountTone: 'neutral',
    note: 'baseline',
    noteTone: 'muted',
    panel: {
      label: 'Starting point details',
      facts: [
        { k: 'Holdings', v: plural(base.contributions.length, 'position') },
        { k: 'Invested', v: baseInvested ? money(baseInvested) : '—' },
        ...scope.map((a) => {
          const c = cashAfter(base, a.id);
          return { k: `${a.name} cash`, v: c ? money(c) : '—' };
        }),
      ],
      howHead: 'Why there’s no result',
      how: 'This is the first close Nestfolio tracked. There’s no earlier confirmed price or activity to compare against, so the day only sets the starting value.',
      equation: null,
      movers: [],
      links: [],
    },
  });

  const dayStatus = (day: string) => {
    if (pendingDays.includes(day)) return 'still closing';
    if (day === base.day) return '✓ confirmed · tracking starts';
    const d = perDay.find((x) => x.r.day === day);
    return d && d.market === null ? 'waiting for you' : '✓ confirmed';
  };
  const dayTotal = (day: string) => {
    if (day === base.day) return start ? `Closed at ${money(start)}` : '';
    const d = perDay.find((x) => x.r.day === day);
    if (!d) return '';
    const o = d.r.openingValue.status === 'complete' ? new D(d.r.openingValue.amount!) : null;
    const c = d.r.closingValue.status === 'complete' ? new D(d.r.closingValue.amount!) : null;
    return o && c ? `Value ${money(c.minus(o), true)} · closed at ${money(c)}` : '';
  };
  const order = [...new Set(items.map((x) => x.day))];
  const ledger = order.map((day) => ({
    day,
    name: dayShort(day),
    status: dayStatus(day),
    total: dayTotal(day),
    items: items.filter((x) => x.day === day).map((x) => x.item),
  }));
  const counted = items.filter((x) => !x.item.id.startsWith('pending-')).map((x) => x.item);
  const kinds = [
    { key: 'all', label: 'All', short: 'All', count: counted.length },
    { key: 'cash', label: 'Money you moved', short: 'Moved', count: counted.filter((i) => i.kind === 'cash').length },
    { key: 'result', label: 'Day results', short: 'Days', count: counted.filter((i) => i.kind === 'result').length },
  ] as const;

  // ---- totals since the baseline
  const externals = perDay.flatMap((d) => d.external);
  const ins = externals.filter((x) => new D(x.amount).isPositive());
  const outs = externals.filter((x) => new D(x.amount).isNegative());
  const describe = (rows: ActivityRow[]) =>
    rows.map((x) => (x.kind === 'transfer' ? `transfer ${new D(x.amount).isPositive() ? 'in' : 'out'}` : x.kind)).join(' + ');
  const total = (rows: ActivityRow[]) => sumOf(rows.map(eur));
  const inTotal = total(ins);
  const outTotal = total(outs);
  const internalTotal = sumOf(internalLegs.map(({ x }) => eur(x)));
  const trades = perDay.flatMap((d) => d.trades);
  const unverifiedAll = perDay.flatMap((d) => d.unverified);
  const totals = [
    { k: 'Money you moved in', v: ins.length ? (inTotal ? money(inTotal, true) : '—') : money('0'), tone: ins.length ? 'moved' : 'muted', note: ins.length ? describe(ins) : 'none', side: 'not a gain' },
    { k: 'Money you moved out', v: outs.length ? (outTotal ? money(outTotal, true) : '—') : money('0'), tone: outs.length ? 'moved' : 'muted', note: outs.length ? describe(outs) : 'no withdrawals', side: 'not a loss' },
    ...(internalLegs.length
      ? [{ k: 'Between your accounts', v: internalTotal ? money(internalTotal) : '—', tone: 'neutral', note: `${plural(internalLegs.length, 'transfer')}, matched`, side: `nets to ${money('0')}` }]
      : []),
    ...(unverifiedAll.length
      ? [{ k: 'Not yet confirmed', v: sumOf(unverifiedAll.map(eur)) ? money(sumOf(unverifiedAll.map(eur))!, true) : '—', tone: 'muted', note: plural(unverifiedAll.length, 'cash movement'), side: 'waits for you' }]
      : []),
    {
      k: 'Market result',
      v: market ? signedMoney(market) : '—',
      tone: market ? toneOf(market) : 'muted',
      note: waiting.length ? `${plural(tracked.length - waiting.length, 'confirmed day')} of ${tracked.length}` : plural(tracked.length, 'confirmed day'),
      side: twr ? `Return ${signedPct(twr)}` : '',
    },
    {
      k: 'Trades and dividends',
      v: trades.length ? plural(trades.length, 'trade') : 'None',
      tone: 'muted',
      note: trades.length ? 'swaps inside an account, not money moved' : 'none in the imported activity',
      side: '',
    },
  ] as { k: string; v: string; tone: Tone | 'moved' | 'muted'; note: string; side: string }[];

  // ---- cash after each close
  const cashRows = scope.map((a) => ({
    mono: a.monogram,
    name: a.name,
    cells: days.map((r, i) => {
      const c = cashAfter(r, a.id);
      const movedToday = i
        ? sumOf(r.activity.filter((x) => x.accountId === a.id && x.treatment !== 'investment_activity').map(eur))
        : null;
      return { value: c ? money(c) : '—', moved: movedToday && !movedToday.isZero() ? money(movedToday, true) : '' };
    }),
  }));
  const negativeAll = scope.filter((a) => days.every((r) => cashAfter(r, a.id)?.isNegative()));
  const cashNote = negativeAll.length
    ? negativeAll
        .map((a) => {
          const deposit = perDay.some((d) => d.external.some((x) => x.accountId === a.id && x.kind === 'deposit'));
          const last = cashAfter(endDay, a.id);
          return `${a.name} cash is below zero all ${count(days.length)} days${deposit && last ? `; the deposit brought it to ${money(last)}` : ''}.`;
        })
        .join(' ') + ' Violet figures are money moved.'
    : 'Violet figures are money moved. Market moves change holdings, never cash.';

  const rate = rateText(review.day);
  return {
    scopeName,
    eyebrow: `Activity · ${scopeName} · since ${baseShort}`,
    hero,
    heroNote,
    heroShare,
    scopes: [
      { slug: 'all', mono: 'ALL', label: 'All accounts', short: 'All', selected: isAll },
      ...accounts.map((a) => ({ slug: a.slug, mono: a.monogram, label: a.name, short: a.name, selected: !isAll && scope.length === 1 && scope[0].id === a.id })),
    ],
    bars,
    zeroAt: `${N.div(span).times(100).toFixed(2)}%`,
    bridgeFoot,
    kinds,
    ledger,
    /** No activity to list beyond the starting value: the board's empty state. */
    empty: !tracked.length,
    emptyLinks: options.sample
      ? [{ href: '/sign-in', label: 'Connect an account', primary: true }, { href: '/sign-in', label: 'Import CSV' }]
      : [{ href: '/add-account', label: 'Connect an account', primary: true }, { href: '/add-account', label: 'Import CSV' }],
    noRowsText: `Nothing of this kind since ${baseShort}.`,
    before: `Before ${baseShort}, activity isn't confirmed, so nothing earlier is listed or counted.`,
    totalsTitle: `Totals since ${baseShort}`,
    totals,
    cashDays: days.map((r) => dayShort(r.day)),
    cashRows,
    cashNote,
    sources: scope.map((a) => ({ mono: a.monogram, name: a.name, source: accountSource(a) })),
    note: `Market results use closing prices × quantity${rate ? ` × USD/EUR ${rate}` : ''}. Money you moved never counts as a gain.`,
  };
}

export type ActivityView = ReturnType<typeof activityView>;
