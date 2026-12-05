// The preview uses EUR cents, USD quote cents and quantities in 1/100,000 shares.
const latestDay = "2026-12-02";
const openingDay = "2026-11-30";
const firstReviewDay = "2026-12-01";
const pendingDay = "2026-12-03";

const accounts = {
  brokerage: { name: "Brokerage", source: "Read-only connection", icon: "connection" },
  retirement: { name: "Retirement", source: "CSV import", icon: "receipt" },
};

const instruments = {
  VOO: { name: "Vanguard S&P 500 ETF", listing: "NYSE Arca · VOO", image: "vanguard.png", type: "etf" },
  MSFT: { name: "Microsoft", listing: "Nasdaq · MSFT", image: "microsoft.png", type: "stock" },
  AAPL: { name: "Apple", listing: "Nasdaq · AAPL", image: "apple.png", type: "stock" },
  SPCX: { name: "SpaceX", listing: "SPCX · Sample position", image: "spacex.svg", type: "stock" },
  TSLA: { name: "Tesla", listing: "Nasdaq · TSLA", image: "tesla.png", type: "stock" },
  NVDA: { name: "Nvidia", listing: "Nasdaq · NVDA", image: "nvidia.png", type: "stock" },
  TSM: { name: "Taiwan Semiconductor", listing: "NYSE · TSM", image: "tsm.png", type: "stock" },
  AVGO: { name: "Broadcom", listing: "Nasdaq · AVGO", image: "broadcom.png", type: "stock" },
  MU: { name: "Micron Technology", listing: "Nasdaq · MU", image: "micron.png", type: "stock" },
  PLTR: { name: "Palantir", listing: "Nasdaq · PLTR", image: "palantir.png", type: "stock" },
  ALAB: { name: "Astera Labs", listing: "Nasdaq · ALAB", image: "astera-labs.png", type: "stock" },
  EUR: { name: "Euro cash", type: "cash" },
};

const quantities = {
  brokerage: { VOO: 3506494, MSFT: 2500000 },
  retirement: { VOO: 1493506, AAPL: 5000000 },
};
const extraQuantities = {
  brokerage: { SPCX: 1800000, TSLA: 1400000, NVDA: 2400000, ALAB: 1800000 },
  retirement: { TSM: 1600000, AVGO: 2100000, MU: 1800000, PLTR: 2300000 },
};

const cashAtOpening = { brokerage: -138247, retirement: 413247 };
const eurPerUsd = { numerator: 4, denominator: 5 };
const usdCloses = {
  [openingDay]: { VOO: 62010, MSFT: 54325, AAPL: 21250, SPCX: 20100, TSLA: 43100, NVDA: 17550, TSM: 30300, AVGO: 34600, MU: 24100, PLTR: 15900, ALAB: 14700 },
  [firstReviewDay]: { VOO: 62115, MSFT: 54450, AAPL: 21310, SPCX: 20300, TSLA: 43800, NVDA: 17800, TSM: 30600, AVGO: 34850, MU: 23800, PLTR: 16100, ALAB: 14500 },
  [latestDay]: { VOO: 62500, MSFT: 55000, AAPL: 21250, SPCX: 20700, TSLA: 42150, NVDA: 19050, TSM: 30850, AVGO: 34350, MU: 23250, PLTR: 16450, ALAB: 15450 },
};

const events = [
  { id: "transfer-out", day: firstReviewDay, account: "retirement", kind: "Transfer", cents: -30000, sourceId: "CSV-014", pair: "transfer-in", sequence: 1 },
  { id: "transfer-in", day: firstReviewDay, account: "brokerage", kind: "Transfer", cents: 30000, sourceId: "LINK-041", pair: "transfer-out", sequence: 1 },
  { id: "deposit", day: latestDay, account: "brokerage", kind: "Deposit", cents: 100000, sourceId: "LINK-042", sequence: 1 },
];

const total = (rows, amount) => rows.reduce((sum, row) => sum + amount(row), 0);

function roundedRatio(value, numerator, denominator) {
  return Math.sign(value) * Math.floor((Math.abs(value) * numerator + denominator / 2) / denominator);
}

function observation(symbol, day) {
  return {
    day,
    price: usdCloses[day][symbol],
    fx: eurPerUsd.numerator / eurPerUsd.denominator,
  };
}

function positionsAt(day, scope, expanded = false) {
  return scope.flatMap(account => {
    const positions = expanded ? { ...quantities[account], ...extraQuantities[account] } : quantities[account];
    const holdings = Object.entries(positions).map(([symbol, units]) => ({
      account,
      symbol,
      quantity: units / 100000,
      value: roundedRatio(units * usdCloses[day][symbol], eurPerUsd.numerator, 100000 * eurPerUsd.denominator),
    }));
    const activity = events.filter(event => event.account === account && event.day <= day);
    const cash = cashAtOpening[account] + total(activity, event => event.cents);
    return [...holdings, { account, symbol: "EUR", quantity: cash / 100, value: cash }];
  });
}

function treatment(event, scope) {
  const otherLeg = events.find(leg => leg.id === event.pair);
  return otherLeg && scope.includes(otherLeg.account) ? "Internal transfer" : "External cash flow";
}

function review(day, scope, expanded = false) {
  const previous = { [firstReviewDay]: openingDay, [latestDay]: firstReviewDay }[day];
  if (!previous) return null;
  const activity = events.filter(event => event.day === day && scope.includes(event.account));
  const opening = positionsAt(previous, scope, expanded);
  const positions = positionsAt(day, scope, expanded).map(position => {
    const before = opening.find(row => row.account === position.account && row.symbol === position.symbol);
    const cashMovement = position.symbol === "EUR"
      ? total(activity.filter(event => event.account === position.account), event => event.cents)
      : 0;
    return { ...position, opening: before.value, gain: position.value - before.value - cashMovement };
  });
  const external = total(activity.filter(event => treatment(event, scope) === "External cash flow"), event => event.cents);
  const start = total(opening, row => row.value);
  const close = total(positions, row => row.value);

  return { day, previous, scope, positions, activity, opening: start, close, external, gain: close - start - external };
}


// Worked-day values above mirror ../dark-ledger/fixtures.js for direct file playback.
// The remaining scenarios are synthetic additions for the combined prototype.
const fixtures = {
  portfolio: "Expanded portfolio",
  normal: "Worked day",
  stale: "Retirement stale",
  quote: "Missing Apple quote",
  fx: "Missing USD/EUR rate",
  flows: "Unverified cash flows",
  pending: "Next result pending",
  year: "Ten days across New Year",
  evidence: "Holding evidence and sale",
  cash: "Cash-only day",
  empty: "New private workspace",
  first: "Awaiting first data",
  slow: "Slow first load and account changes",
  reviewError: "Review request fails",
  historyError: "History request fails",
  evidenceError: "Holding evidence fails",
  private: "Private workspace",
  revoked: "Workspace access revoked",
};
const names = {
  ...instruments,
  SAP: { name: "SAP", listing: "Xetra · SAP", currency: "EUR" },
  ASML: { name: "ASML", listing: "Euronext Amsterdam · ASML", currency: "EUR" },
  IWDA: { name: "iShares Core MSCI World ETF", listing: "Euronext Amsterdam · IWDA", currency: "EUR" },
};
const plusDays = (day, offset) => {
  const civil = new Date(day + "T12:00:00Z");
  civil.setUTCDate(civil.getUTCDate() + offset);
  return civil.toISOString().slice(0, 10);
};
const sequence = (start, count) => Array.from({ length: count }, (_, index) => plusDays(start, index));
const ordinaryDays = sequence("2026-11-23", 10);
const yearDays = sequence("2026-12-27", 10);
const dateBounds = scenario => scenario === "year"
  ? { days: yearDays, now: "2027-01-06", complete: "2027-01-05" }
  : { days: ordinaryDays, now: pendingDay, complete: latestDay };
const accountIds = Object.keys(accounts);
const scopeIds = scope => scope === "all" ? accountIds : [scope];

const baseHistory = [
  [27300, 19260], [27550, 19330], [27500, 19320], [27500, 19320],
  [27450, 19240], [27450, 19240], [27450, 19240],
];

function sampleHolding(symbol, account, qty, value, gain, quote) {
  return { symbol, account, quantity: qty, value, gain, quote };
}

function accountResult(day, account, scenario) {
  const expanded = scenario === "portfolio";
  if (scenario === "year") {
    const index = yearDays.indexOf(day);
    if (day === "2026-12-31") return { id: account, close: null, gain: null, positions: [], issue: "history" };
    const close = ((account === "brokerage" ? 28000 : 19000) + 35 * index) * 100;
    const gain = index === 0 || day === "2027-01-01" ? null : 3500;
    return { id: account, close, gain, opening: gain === null ? null : close - gain, external: 0, positions: [], issue: gain === null ? "opening" : null, interest: true };
  }

  if (day < firstReviewDay) {
    const balances = baseHistory[ordinaryDays.indexOf(day)];
    let sampleClose = balances ? balances[accountIds.indexOf(account)] * 100 : review(firstReviewDay, [account], expanded).opening;
    if (expanded && balances) {
      // Earlier chart points use the extra holdings' first sample valuation.
      const positions = positionsAt(openingDay, [account], true);
      sampleClose += total(positions.filter(p => p.symbol in extraQuantities[account]), p => p.value);
    }
    const close = scenario === "private" ? sampleClose * 2 : sampleClose;
    return { id: account, close, gain: null, positions: [], issue: "opening" };
  }

  const worked = review(day, [account], expanded);
  let { close, gain, opening, external } = worked;
  let positions = worked.positions.filter(position => position.symbol !== "EUR");
  if (scenario === "private") {
    close *= 2;
    opening *= 2;
    gain *= 2;
    external *= 2;
    positions = positions.map(position => ({ ...position, quantity: position.quantity * 2,
      value: position.value * 2, opening: position.opening * 2, gain: position.gain * 2 }));
  }
  let issue = null;
  let affected = null;
  if (day === latestDay && scenario === "cash") {
    const cash = account === "brokerage" ? 120000 : 50000;
    return { id: account, close: cash, gain: 0, opening: cash, external: 0, positions: [] };
  }
  if (day === latestDay && scenario === "evidence") {
    if (account === "brokerage") {
      positions = [
        ...positions,
        sampleHolding("SAP", account, 10, 190000, -30000, { price: 190, previous: 220 }),
        { ...sampleHolding("ASML", account, 0, 0, 2000, { price: 700, previous: 700, sold: true }), opening: 70000 },
        sampleHolding("IWDA", account, 10, 110000, 0, { price: 110, previous: 110, closed: true }),
      ];
      close += 372000;
      gain -= 28000;
      opening = close - external - gain;
    } else {
      positions = [...positions, sampleHolding("NVDA", account, 8, null, null, { price: 146, previous: 145, missingFx: true })];
      close = gain = null;
      issue = "fx";
      affected = "NVDA";
    }
  }
  if (day === latestDay && account === "retirement" && ["stale", "quote", "fx"].includes(scenario)) {
    close = gain = null;
    issue = scenario;
    affected = scenario === "stale" ? null : "AAPL";
    positions = positions.map(position => {
      if (scenario === "stale") return { ...position, value: null, gain: null, quantity: null, issue: "stale" };
      return position.symbol === affected ? { ...position, value: null, gain: null, issue: scenario } : position;
    });
    if (scenario === "stale") opening = external = null;
  }
  if (day === latestDay && scenario === "flows") {
    gain = external = null;
    issue = "flows";
  }
  return { id: account, close, gain, opening, external, positions, issue, affected };
}

function resultFor(selection) {
  const { day, scope, scenario } = selection;
  const ids = scopeIds(scope);
  const { days, complete } = dateBounds(scenario);
  const result = { ...selection, ids, groups: [], rows: [] };
  if (scenario === "first") return { ...result, state: "first" };
  if (day < days[0]) return { ...result, state: "early" };
  if (day > complete) return { ...result, state: "pending" };

  const rows = ids.map(id => accountResult(day, id, scenario));
  const metric = key => {
    const covered = rows.filter(row => row[key] !== null && row[key] !== undefined);
    return { value: covered.length ? total(covered, row => row[key]) : null, ids: covered.map(row => row.id) };
  };
  const close = metric("close");
  const gain = metric("gain");
  const opening = metric("opening");
  const external = metric("external");
  if (external.ids.length === ids.length && day === firstReviewDay && ids.length === 2 && scenario !== "year") {
    external.value = review(day, ids).external;
  }
  const equation = [close, opening, external].every(metric => metric.ids.join() === gain.ids.join())
    && gain.value !== null && opening.value + external.value + gain.value === close.value;
  const positions = rows.flatMap(row => row.positions);
  const groups = [...new Set(positions.map(position => position.symbol))].map(symbol => {
    const positionsForSymbol = positions.filter(position => position.symbol === symbol);
    const sum = key => {
      const covered = positionsForSymbol.filter(position => position[key] !== null);
      return { value: covered.length ? total(covered, position => position[key]) : null, covered: covered.length, count: positionsForSymbol.length };
    };
    return { symbol, positions: positionsForSymbol, value: sum("value"), gain: sum("gain") };
  });
  return { ...result, state: "completed", rows, close, gain, opening, external, equation, groups };
}

function observationFor(position, day) {
  const sample = position.quote;
  if (position.issue === "stale") return null;
  const quote = sample ? null : observation(position.symbol, day);
  const previousDay = day === firstReviewDay ? openingDay : firstReviewDay;
  const previousQuote = sample ? null : observation(position.symbol, previousDay);
  return {
    currency: names[position.symbol].currency || "USD",
    day: sample?.closed ? previousDay : day,
    previousDay,
    price: position.issue === "quote" ? null : sample?.price ?? quote.price / 100,
    previousPrice: sample?.previous ?? previousQuote.price / 100,
    fx: position.issue === "fx" || sample?.missingFx ? null : quote?.fx ?? .8,
    previousFx: previousQuote?.fx ?? .8,
    closed: sample?.closed,
    sale: sample?.sold,
  };
}

// Sample history: the "history" scenario. Only the Performance board uses it; every other view still says nothing
// is confirmed before 30 Nov. historyScenario() walks twelve months of generated closes, flows and dividends back
// from the real 30 Nov close, quantities and cash. Performance.dc.html carries the same code (boards can't import);
// fixtures.test.cjs checks the two copies are identical and give identical output.
const performanceScenarios = { history: "Twelve months of sample history (Performance only)" };
// Benchmarks the Performance page can compare with (2 to 4 at a time). VOO is held, so it uses the portfolio closes plus its
// dividends; the others are not held and their closes are sample values, USD cents, like everything in the history scenario.
const benchmarks = {
  VOO: { name: "S&P 500", listing: "VOO" },
  QQQ: { name: "Nasdaq-100", listing: "QQQ" },
  URTH: { name: "MSCI World", listing: "URTH" },
  SMH: { name: "Semiconductors", listing: "SMH" },
  AGG: { name: "US bonds", listing: "AGG" },
  GLD: { name: "Gold", listing: "GLD" },
};
const benchmarkCloses = {
  [openingDay]: { QQQ: 61240, URTH: 18215, SMH: 33480, AGG: 9862, GLD: 37790 },
  [firstReviewDay]: { QQQ: 61505, URTH: 18240, SMH: 33790, AGG: 9855, GLD: 37905 },
  [latestDay]: { QQQ: 62180, URTH: 18310, SMH: 34460, AGG: 9849, GLD: 37620 },
};
function historyScenario(REAL = {
  closes: usdCloses[openingDay],
  qty: {
    brokerage: { ...quantities.brokerage, ...extraQuantities.brokerage },
    retirement: { ...quantities.retirement, ...extraQuantities.retirement },
  },
  cash: cashAtOpening,
  bench: benchmarkCloses[openingDay],
}) {
    /* HISTORY-GEN:BEGIN · keep byte-identical in fixtures.js historyScenario() and Performance.dc.html genHistory() */
    // Twelve months of SAMPLE history that ends exactly on the real Mon 30 Nov close (REAL = 30 Nov closes, quantities, cash).
    // Seeded mulberry32, arithmetic only (no exp/log/sin), so every JS engine gives the same numbers.
    let seed = 1130;
    const rnd = () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7320508075688772;
    const iso = t => new Date(t).toISOString().slice(0, 10);
    const HOLIDAYS = ['2025-12-25', '2026-01-01', '2026-01-19', '2026-02-16', '2026-04-03', '2026-05-25', '2026-06-19', '2026-07-03', '2026-09-07', '2026-11-26'];
    const days = [];
    for (let t = Date.UTC(2025, 11, 1); t <= Date.UTC(2026, 10, 30); t += 86400000) {
      const wd = new Date(t).getUTCDay(), d = iso(t);
      if (wd > 0 && wd < 6 && !HOLIDAYS.includes(d)) days.push(d);
    }
    const SYM = ['VOO', 'MSFT', 'AAPL', 'SPCX', 'TSLA', 'NVDA', 'TSM', 'AVGO', 'MU', 'PLTR', 'ALAB'];
    // beta to the market factor, own daily volatility, own daily drift
    const P = {
      VOO: [1, .0015, 0], MSFT: [1.05, .011, .0002], AAPL: [.95, .012, -.0001], SPCX: [1.2, .022, .0006], TSLA: [1.6, .028, -.0003],
      NVDA: [1.5, .022, .0011], TSM: [1.3, .017, .0007], AVGO: [1.4, .019, .0009], MU: [1.5, .024, .0004], PLTR: [1.7, .027, .0012], ALAB: [1.8, .03, .0008],
    };
    // market drift by stretch: a slide from mid-February to early April (about −10% for this portfolio), then a recovery by late May
    const drift = d => d >= '2026-02-12' && d <= '2026-03-30' ? -.0027 : d >= '2026-04-06' && d <= '2026-05-29' ? .0028 : .00055;
    // draw the noise, then remove its average so the year's shape comes from the drift, not from luck
    const n = days.length - 1, noise = { M: [] };
    SYM.forEach(s => { noise[s] = []; });
    for (let i = 0; i < n; i++) { noise.M.push(gauss()); SYM.forEach(s => { noise[s].push(gauss()); }); }
    Object.keys(noise).forEach(k => { const avg = noise[k].reduce((a, b) => a + b, 0) / n; noise[k] = noise[k].map(z => z - avg); });
    const ret = {}, mkt = {};
    days.forEach((d, i) => {
      if (!i) return;
      const m = drift(d) + .0068 * noise.M[i - 1];
      mkt[d] = m;
      ret[d] = {};
      SYM.forEach(s => { ret[d][s] = P[s][2] + P[s][0] * m + P[s][1] * noise[s][i - 1]; });
    });
    // benchmarks to compare against (not held): the same market factor plus their own noise, drawn after everything above
    const BM = { QQQ: [1.15, .0035, .0001], URTH: [.85, .003, -.0001], SMH: [1.55, .013, .0005], AGG: [.03, .0022, .00012], GLD: [-.05, .009, .0006] };
    const bn = {};
    Object.keys(BM).forEach(s => {
      bn[s] = [];
      for (let i = 0; i < n; i++) bn[s].push(gauss());
      const avg = bn[s].reduce((a, b) => a + b, 0) / n;
      bn[s] = bn[s].map(z => z - avg);
    });
    const valueC = (units, cents) => Math.sign(units * cents) * Math.floor((Math.abs(units * cents) * 4 + 250000) / 500000);
    const firstOnOrAfter = target => days.find(d => d >= target);
    // money moved: Brokerage deposit €1,000 around the 2nd, Retirement €400 around the 15th (each buys VOO the same day),
    // one Brokerage withdrawal; VOO pays $1.78 a share each quarter into euro cash
    const flows = [];
    for (let k = 0; k < 12; k++) {
      const y = 2025 + (k ? 1 : 0), m = k ? k : 12, mm = String(m).padStart(2, '0');
      flows.push({ day: firstOnOrAfter(y + '-' + mm + '-02'), acc: 'brokerage', kind: 'Deposit', cents: 100000, buy: 'VOO' });
      flows.push({ day: firstOnOrAfter(y + '-' + mm + '-15'), acc: 'retirement', kind: 'Contribution', cents: 40000, buy: 'VOO' });
    }
    flows.push({ day: '2026-08-14', acc: 'brokerage', kind: 'Withdrawal', cents: -250000 });
    flows.sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.acc < b.acc ? -1 : 1);
    let nb = 28, nr = 2;
    flows.forEach(f => { f.ref = f.acc === 'brokerage' ? 'LINK-0' + nb++ : 'CSV-00' + nr++; if (f.ref.length > 7) f.ref = f.ref.replace('CSV-00', 'CSV-0'); });
    const DIV_DAYS = ['2025-12-26', '2026-03-31', '2026-06-30', '2026-09-30'], DIV_USD = 178;
    // walk backwards from the real 30 Nov close
    const last = days[days.length - 1];
    const closes = { [last]: Object.assign({}, REAL.closes) };
    const qty = { [last]: JSON.parse(JSON.stringify(REAL.qty)) };
    const cash = { [last]: Object.assign({}, REAL.cash) };
    const bench = { [last]: Object.assign({}, REAL.bench) };
    const trades = [], dividends = [];
    for (let i = days.length - 1; i > 0; i--) {
      const d = days[i], p = days[i - 1];
      closes[p] = {};
      SYM.forEach(s => { closes[p][s] = Math.round(closes[d][s] / (1 + ret[d][s])); });
      bench[p] = {};
      Object.keys(BM).forEach(s => { bench[p][s] = Math.round(bench[d][s] / (1 + BM[s][2] + BM[s][0] * mkt[d] + BM[s][1] * bn[s][i - 1])); });
      const q = JSON.parse(JSON.stringify(qty[d])), c = Object.assign({}, cash[d]);
      flows.filter(f => f.day === d).forEach(f => {
        c[f.acc] -= f.cents;
        if (f.buy) {
          const price = closes[d][f.buy];
          const units = Math.floor(f.cents * 500000 / (4 * price));
          const cost = valueC(q[f.acc][f.buy], price) - valueC(q[f.acc][f.buy] - units, price);
          q[f.acc][f.buy] -= units;
          c[f.acc] += cost;
          trades.push({ day: d, acc: f.acc, sym: f.buy, units, cents: cost, ref: f.ref });
        }
      });
      if (DIV_DAYS.includes(d)) Object.keys(q).forEach(a => {
        if (!q[a].VOO) return;
        const cents = valueC(q[a].VOO, DIV_USD);
        c[a] -= cents;
        dividends.push({ day: d, acc: a, sym: 'VOO', cents, usd: DIV_USD });
      });
      qty[p] = q; cash[p] = c;
    }
    trades.reverse(); dividends.reverse();
    return { days, holidays: HOLIDAYS, closes, bench, qty, cash, flows: flows.map(f => ({ day: f.day, acc: f.acc, kind: f.kind, cents: f.cents, ref: f.ref })), trades, dividends };
    /* HISTORY-GEN:END */
}
