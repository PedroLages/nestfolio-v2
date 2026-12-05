// The preview uses EUR cents, USD quote cents and quantities in 1/100,000 shares.
export const latestDay = "2026-12-02";
export const openingDay = "2026-11-30";
export const firstReviewDay = "2026-12-01";
export const pendingDay = "2026-12-03";

export const accounts = {
  brokerage: { name: "Brokerage", source: "Read-only connection", icon: "connection" },
  retirement: { name: "Retirement", source: "CSV import", icon: "receipt" },
};

export const instruments = {
  VOO: { name: "Vanguard S&P 500 ETF", listing: "NYSE Arca · VOO", image: "vanguard.png", type: "etf" },
  MSFT: { name: "Microsoft", listing: "Nasdaq · MSFT", image: "microsoft.png", type: "stock" },
  AAPL: { name: "Apple", listing: "Nasdaq · AAPL", image: "apple.png", type: "stock" },
  EUR: { name: "Euro cash", type: "cash" },
};

const quantities = {
  brokerage: { VOO: 3506494, MSFT: 2500000 },
  retirement: { VOO: 1493506, AAPL: 5000000 },
};

const cashAtOpening = { brokerage: -138247, retirement: 413247 };
const eurPerUsd = { numerator: 4, denominator: 5 };
const usdCloses = {
  [openingDay]: { VOO: 62010, MSFT: 54325, AAPL: 21250 },
  [firstReviewDay]: { VOO: 62115, MSFT: 54450, AAPL: 21310 },
  [latestDay]: { VOO: 62500, MSFT: 55000, AAPL: 21250 },
};

export const events = [
  { id: "transfer-out", day: firstReviewDay, account: "retirement", kind: "Transfer", cents: -30000, sourceId: "CSV-014", pair: "transfer-in", sequence: 1 },
  { id: "transfer-in", day: firstReviewDay, account: "brokerage", kind: "Transfer", cents: 30000, sourceId: "LINK-041", pair: "transfer-out", sequence: 1 },
  { id: "deposit", day: latestDay, account: "brokerage", kind: "Deposit", cents: 100000, sourceId: "LINK-042", sequence: 1 },
];

export const total = (rows, amount) => rows.reduce((sum, row) => sum + amount(row), 0);

export function roundedRatio(value, numerator, denominator) {
  return Math.sign(value) * Math.floor((Math.abs(value) * numerator + denominator / 2) / denominator);
}

export const inCurrency = (cents, currency) => currency === "EUR"
  ? cents
  : roundedRatio(cents, eurPerUsd.denominator, eurPerUsd.numerator);

export function observation(symbol, day) {
  return {
    day,
    price: usdCloses[day][symbol],
    fx: eurPerUsd.numerator / eurPerUsd.denominator,
  };
}

function positionsAt(day, scope) {
  return scope.flatMap(account => {
    const holdings = Object.entries(quantities[account]).map(([symbol, units]) => ({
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

export function treatment(event, scope) {
  const otherLeg = events.find(leg => leg.id === event.pair);
  return otherLeg && scope.includes(otherLeg.account) ? "Internal transfer" : "External cash flow";
}

export function review(day, scope) {
  const previous = { [firstReviewDay]: openingDay, [latestDay]: firstReviewDay }[day];
  if (!previous) return null;
  const activity = events.filter(event => event.day === day && scope.includes(event.account));
  const opening = positionsAt(previous, scope);
  const positions = positionsAt(day, scope).map(position => {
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

// Historical chart points are illustrative account subtotals. Detailed reviews begin on 1 December.
const chartOnly = [
  [19, 27150, 19210], [20, 27380, 19300], [21, 27380, 19300], [22, 27380, 19300],
  [23, 27300, 19260], [24, 27550, 19330], [25, 27500, 19320], [26, 27500, 19320],
  [27, 27450, 19240], [28, 27450, 19240], [29, 27450, 19240],
];

export function history(day, scope) {
  const earlier = chartOnly.map(([date, brokerage, retirement]) => ({
    day: `2026-11-${date}`,
    value: total(scope, account => ({ brokerage, retirement })[account] * 100),
  }));
  const closes = [openingDay, firstReviewDay, latestDay].map(date => ({
    day: date,
    value: total(positionsAt(date, scope), row => row.value),
  }));
  return [...earlier, ...closes].filter(point => point.day <= day);
}
