/**
 * The read-only sample, defined from the `portfolio` scenario of the daily review fixtures
 * (previews/daily-review/fixtures.js). The fixtures stay the oracle for the v4 boards, so the
 * seeded sample and the design read the same numbers.
 *
 * Node-only (seed scripts and tests). The app never imports this; it reads the seeded database.
 */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export type SampleAccount = {
  slug: string;
  name: string;
  monogram: string;
  sourceKind: 'connection' | 'csv_import';
  sourceLabel: string;
};
export type SampleInstrument = {
  symbol: string;
  name: string;
  listing: string;
  kind: 'stock' | 'etf';
  currency: string;
};
export type SampleOpeningBoundary = {
  account: string;
  day: string;
  holdings: { symbol: string; quantity: string }[];
  cash: { currency: string; amount: string }[];
};
export type SampleLedgerEvent = {
  account: string;
  source: string;
  sourceEventId: string;
  kind: 'deposit' | 'withdrawal' | 'transfer';
  day: string;
  cashAmount: string;
  currency: string;
  /** Source event id of the other leg, for a transfer between the investor's accounts. */
  counterpart: string | null;
};
export type SampleMarketData = {
  label: string;
  illustrative: true;
  sessions: { day: string; closeReadyAt: string }[];
  closes: { symbol: string; day: string; price: string; currency: string; source: string }[];
  fxRates: { base: string; quote: string; day: string; rate: string; source: string }[];
};
export type Sample = {
  workspaceName: string;
  accounts: SampleAccount[];
  instruments: SampleInstrument[];
  openingBoundaries: SampleOpeningBoundary[];
  ledger: SampleLedgerEvent[];
  marketData: SampleMarketData;
};

type Fixtures = {
  accounts: Record<string, { name: string; source: string }>;
  instruments: Record<string, { name: string; listing?: string; type: string }>;
  quantities: Record<string, Record<string, number>>;
  extraQuantities: Record<string, Record<string, number>>;
  cashAtOpening: Record<string, number>;
  eurPerUsd: { numerator: number; denominator: number };
  usdCloses: Record<string, Record<string, number>>;
  events: { id: string; day: string; account: string; kind: string; cents: number; sourceId: string; pair?: string }[];
  openingDay: string;
};

const FIXTURES = new URL('../../previews/daily-review/fixtures.js', import.meta.url);

function loadFixtures(): Fixtures {
  const source = readFileSync(FIXTURES, 'utf8');
  // JSON in the fixture's realm, parsed in ours: objects from another realm fail deepStrictEqual.
  return JSON.parse(vm.runInNewContext(
    `${source}\nJSON.stringify({ accounts, instruments, quantities, extraQuantities, cashAtOpening, eurPerUsd, usdCloses, events, openingDay })`,
  ));
}

/** Integer in 10^-places units → plain decimal string, without floating point. */
function scaled(units: number, places: number): string {
  const negative = units < 0;
  const digits = String(Math.abs(units)).padStart(places + 1, '0');
  const whole = digits.slice(0, -places);
  const fraction = digits.slice(-places).replace(/0+$/, '');
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}

/** A close is ready once US markets have closed and the closing data is reviewed: 22:30 Amsterdam. */
const closeReadyAt = (day: string) => `${day}T22:30:00+01:00`;

export function portfolioSample(): Sample {
  const f = loadFixtures();
  const slugs = Object.keys(f.accounts);
  const symbols = [...new Set(slugs.flatMap(a => Object.keys({ ...f.quantities[a], ...f.extraQuantities[a] })))];
  const days = Object.keys(f.usdCloses).sort();
  const fxRate = scaled((f.eurPerUsd.numerator * 10) / f.eurPerUsd.denominator, 1);
  const byId = new Map(f.events.map(event => [event.id, event]));

  return {
    workspaceName: 'Sample portfolio',
    accounts: slugs.map(slug => ({
      slug,
      name: f.accounts[slug].name,
      monogram: f.accounts[slug].name.slice(0, 2).toUpperCase(),
      sourceKind: f.accounts[slug].source === 'CSV import' ? 'csv_import' : 'connection',
      sourceLabel: f.accounts[slug].source,
    })),
    instruments: symbols.map(symbol => ({
      symbol,
      name: f.instruments[symbol].name,
      listing: f.instruments[symbol].listing ?? symbol,
      kind: f.instruments[symbol].type === 'etf' ? 'etf' : 'stock',
      currency: 'USD',
    })),
    openingBoundaries: slugs.map(account => ({
      account,
      day: f.openingDay,
      holdings: Object.entries({ ...f.quantities[account], ...f.extraQuantities[account] })
        .map(([symbol, units]) => ({ symbol, quantity: scaled(units, 5) })),
      cash: [{ currency: 'EUR', amount: scaled(f.cashAtOpening[account], 2) }],
    })),
    ledger: f.events.map(event => ({
      account: event.account,
      source: f.accounts[event.account].source === 'CSV import' ? 'csv_import' : 'connection',
      sourceEventId: event.sourceId,
      kind: event.kind === 'Deposit' ? 'deposit' : event.kind === 'Transfer' ? 'transfer' : 'withdrawal',
      day: event.day,
      cashAmount: scaled(event.cents, 2),
      currency: 'EUR',
      counterpart: event.pair ? byId.get(event.pair)!.sourceId : null,
    })),
    marketData: {
      label: 'Illustrative sample prices',
      illustrative: true,
      sessions: days.map(day => ({ day, closeReadyAt: closeReadyAt(day) })),
      closes: days.flatMap(day => symbols.map(symbol => ({
        symbol, day, price: scaled(f.usdCloses[day][symbol], 2), currency: 'USD', source: 'Illustrative sample',
      }))),
      fxRates: days.map(day => ({ base: 'USD', quote: 'EUR', day, rate: fxRate, source: 'Illustrative sample' })),
    },
  };
}
