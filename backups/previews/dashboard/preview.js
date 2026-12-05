"use strict";

const byId = id => document.getElementById(id);
const content = byId("content");
const drawer = byId("evidence");
const { results, fx, october, bitcoin } = window.sampleFixtures;
const november = { from: "11-01", to: "11-30" };
const state = {
  ...november, accounts: ["core", "growth", "savings"], currency: "EUR", scenario: "complete",
  view: "Dashboard", inspected: null, allocation: null, filter: null, position: null, sort: "amount", ascending: false
};
const accounts = [
  { id: "core", name: "Brokerage", group: "Taxable" },
  { id: "joint", name: "Joint brokerage", group: "Taxable", cash: 3000 },
  { id: "growth", name: "Retirement (IRA)", group: "Retirement" },
  { id: "pension", name: "Pension", group: "Retirement", cash: 10500 },
  { id: "savings", name: "Savings", group: "Cash", cash: 0 },
  { id: "reserve", name: "Cash reserve", group: "Cash", cash: 1850 },
  { id: "crypto", name: "Crypto", group: "Other", cash: 0 },
  { id: "education", name: "Education", group: "Other", cash: 1250 }
];
const accountNames = Object.fromEntries(accounts.map(account => [account.id, account.name]));
const assets = {
  VOO: { name: "Vanguard S&P 500 ETF", mark: "vanguard.png", category: "etf", venue: "NYSE Arca" },
  MSFT: { name: "Microsoft", mark: "microsoft.png", category: "stocks", venue: "Nasdaq" },
  TSLA: { name: "Tesla", mark: "tesla.png", category: "stocks", venue: "Nasdaq" },
  SPCX: { name: "SpaceX Class A", mark: "spacex.svg", category: "stocks", venue: "Nasdaq" },
  AAPL: { name: "Apple", mark: "apple.png", category: "stocks", venue: "Nasdaq" },
  BTC: { name: "Bitcoin", symbol: "₿", category: "crypto", venue: "Sample USD quote" },
  EUR: { name: "Euro cash", symbol: "€", category: "cash" },
  USD: { name: "US dollar cash", symbol: "$", category: "cash" }
};
const categories = [
  { id: "etf", name: "Equity ETF", color: "#9282fa" },
  { id: "stocks", name: "Stocks", color: "#19c9e8" },
  { id: "crypto", name: "Crypto", color: "#f7ba39" },
  { id: "cash", name: "Cash", color: "#8191b2" }
];
const events = [
  { id: "NF-019", day: "11-19", account: "growth", assets: ["TSLA", "USD"], type: "Buy", title: "Bought 3 Tesla shares", amount: "−$1,170.00 USD" },
  { id: "NF-012B", day: "11-12", account: "growth", assets: ["EUR"], type: "Transfer", title: "Transfer received from Brokerage", amount: "+€600.00 EUR" },
  { id: "NF-012A", day: "11-12", account: "core", assets: ["EUR"], type: "Transfer", title: "Transfer sent to Retirement (IRA)", amount: "−€600.00 EUR" },
  { id: "NF-OPEN-G", day: "10-22", account: "growth", assets: ["MSFT", "TSLA", "SPCX", "USD"], type: "Opening", title: "Retirement opening boundary", amount: "18 MSFT · 16 TSLA · 38 SPCX · $4,900.00 USD" },
  { id: "NF-OPEN-C", day: "10-22", account: "core", assets: ["AAPL", "VOO", "EUR"], type: "Opening", title: "Brokerage opening boundary", amount: "25 AAPL · 28 VOO · €5,200.00 EUR" }
];

const icons = {
  brand: '<path d="M6 18.5v-13l12 13v-13M4 5.5h2m12 13h2"/>',
  lock: '<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5m-3.5 4v2"/>',
  check: '<path d="m5 12 4 4 10-10"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',

  home: '<path d="m3 10 9-7 9 7M5.5 9v11h13V9"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  trend: '<path d="M3 4v16h18M6 14l5-5 4 3 5-6m-4 0h4v4"/>',
  transfer: '<path d="M3 8h17m-4-4 4 4-4 4M21 16H4m4-4-4 4 4 4"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  alert: '<path d="m12 3 10 17H2L12 3Zm0 6v4m0 3v.5"/>'
};

function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
}

document.querySelectorAll("[data-icon]").forEach(node => { node.innerHTML = icon(node.dataset.icon); });

const dates = ["10-22", "10-26", "10-30", "10-31", ...Object.keys(results.all.EUR).filter(day => day !== "missing").sort()];
const dayLabel = (day, long = false) => new Date(`2026-${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(long && { year: "numeric" }) });
const rangeLabel = ({ from, to } = state) => from === to ? dayLabel(to, true) : `${dayLabel(from)}–${dayLabel(to, true)}`;
const scopeLabel = (ids = state.accounts) => `${ids.length} of ${accounts.length} accounts`;
const unitsFormat = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 4 });
const moneyFormats = Object.fromEntries(["EUR", "USD"].map(currency => [currency, new Intl.NumberFormat("en-IE", { style: "currency", currency, currencyDisplay: "narrowSymbol" })]));
const money = (value, currency = state.currency) => value === null ? "Unavailable" : moneyFormats[currency].format(value);
const sign = value => value > 0 ? "+" : "";
const percent = value => `${value.toFixed(2)}%`;
const round = value => Math.round((value + Number.EPSILON) * 100) / 100;
const quoteDay = (day, ticker) => day === "10-31" && ticker !== "BTC" ? "10-30" : day === "11-28" && ticker !== "BTC" ? "11-27" : day;
const fxDay = day => quoteDay(day);
const rate = day => Number(october[fxDay(day)]?.[0] ?? fx[fxDay(day)]);
const epoch = day => Date.parse(`2026-${day}T00:00:00Z`);
const hasDate = day => dates.includes(day);
const sum = values => round(values.reduce((total, value) => total + (value ?? 0), 0));

function positionValue(day, account, ticker, quantity, quote) {
  const native = assets[ticker].venue ? "USD" : ticker;
  const exchange = native === state.currency ? 1 : native === "USD" ? rate(day) : 1 / rate(day);
  const amount = quote === null && assets[ticker].venue ? null : round(quantity * (quote ?? 1) * exchange);
  return { account, ticker, quantity, quote, native, exchange, amount };
}

function rowsAt(day, ids = state.accounts) {
  if (!hasDate(day)) return [];
  let original;
  if (day.startsWith("10-")) {
    const [, apple, vanguard, spacex, tesla, microsoft] = october[quoteDay(day)];
    original = [
      ["core", "AAPL", 25, apple], ["core", "VOO", 28, vanguard], ["core", "EUR", 5200, null],
      ["growth", "SPCX", 38, spacex], ["growth", "TSLA", 16, tesla], ["growth", "MSFT", 18, microsoft], ["growth", "USD", 4900, null]
    ].map(row => positionValue(day, ...row));
  } else {
    const fixtures = results.all[state.currency];
    const record = day === "11-30" && state.scenario === "gap" ? fixtures.missing : fixtures[day];
    original = record.rows.map(([account, ticker, quantity, quote, amount]) => ({ ...positionValue(day, account, ticker, quantity, quote), amount }));
  }
  const extra = accounts.filter(account => account.cash !== undefined).map(account => account.id === "crypto"
    ? positionValue(day, account.id, "BTC", .08, bitcoin[day])
    : positionValue(day, account.id, "EUR", account.cash, null));
  return [...original, ...extra].filter(row => ids.includes(row.account));
}

function valuation(day = state.to, ids = state.accounts) {
  const rows = rowsAt(day, ids);
  const complete = hasDate(day) && rows.every(row => row.amount !== null);
  const subtotal = hasDate(day) ? sum(rows.map(row => row.amount)) : null;
  let actual = day;
  let total = subtotal;
  if (!complete) {
    actual = dates.findLast(date => date < day && rowsAt(date, ids).every(row => row.amount !== null));
    total = actual ? sum(rowsAt(actual, ids).map(row => row.amount)) : null;
  }
  return { rows, complete, subtotal, actual, total };
}

function performance(data = valuation()) {
  const boundary = state.from === november.from ? "10-31" : state.from;
  const opening = valuation(boundary);
  const transfer = boundary < "11-12" && state.to >= "11-12"
    ? (Number(state.accounts.includes("growth")) - Number(state.accounts.includes("core"))) * 600 : 0;
  const flow = round(transfer / (state.currency === "EUR" ? 1 : rate("11-12")));
  const gain = data.complete && opening.complete && state.to > boundary ? round(data.total - opening.total - flow) : null;
  const twr = gain !== null && !transfer && opening.total > 0 ? 100 * gain / opening.total : null;
  return { gain, twr, flow };
}

function mark(ticker) {
  const { mark: file, symbol } = assets[ticker];
  return `<span class="mark ${ticker.toLowerCase()}" aria-hidden="true">${file ? `<img src="assets/${file}" alt="" width="22" height="22">` : symbol}</span>`;
}

function metrics(data) {
  const { gain, twr, flow } = performance(data);
  return `<div class="metrics">
    <div><span>Net investment gain</span><strong class="${gain !== null && gain >= 0 ? "positive" : ""}">${gain === null ? "Unavailable" : sign(gain) + money(gain)}</strong></div>
    <div><span>Time-weighted return</span><strong>${twr === null ? "Unavailable" : sign(twr) + percent(twr)}</strong></div>
    <div><span>External cash flow</span><strong>${sign(flow) + money(flow)}</strong></div>
  </div>${twr === null ? `<p class="metric-note subtle">${gain === null ? "Period results require complete opening and closing values." : flow ? "Time-weighted return requires a transfer-time valuation." : "Time-weighted return requires a positive opening value."}</p>` : ""}`;
}

function chart(position = null) {
  const visible = dates.filter(day => day >= state.from && day <= state.to);
  const entries = visible.map(day => {
    if (position) {
      const row = rowsAt(day).find(item => item.ticker === position.ticker && item.account === position.account);
      return { day, value: row?.amount ?? null };
    }
    const data = valuation(day);
    return { day, value: data.complete ? data.total : null };
  });
  const values = entries.flatMap(entry => entry.value === null ? [] : [entry.value]);
  if (!values.length) return '<p class="empty">No complete observations in this range.</p>';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pad = (max - min) * .15 || Math.max(min * .02, 1);
  const low = Math.max(0, min - pad);
  const high = max + pad;
  const x = day => 2 + 96 * (epoch(day) - epoch(state.from)) / (epoch(state.to) - epoch(state.from) || 86400000);
  const y = value => 10 + 78 * (high - value) / (high - low);
  const lines = [];
  let run = [];
  for (const entry of entries) {
    if (entry.value === null) {
      if (run.length) lines.push(run);
      run = [];
    } else {
      run.push(`${x(entry.day) * 10} ${y(entry.value)}`);
    }
  }
  if (run.length) lines.push(run);
  const mid = new Date(Math.floor((epoch(state.from) + epoch(state.to)) / 172800000) * 86400000).toISOString().slice(5, 10);
  const ticks = [...new Set([state.from, mid, state.to])];
  const axisFormat = new Intl.NumberFormat("en-IE", { style: "currency", currency: state.currency, notation: "compact", maximumFractionDigits: 1 });
  const levels = [high, (high + low) / 2, low];
  return `<figure class="value-chart" aria-label="${position ? "Position value history" : "Portfolio value history"}">
    <div class="chart-levels" aria-hidden="true">${levels.map(value => `<span>${axisFormat.format(value)}</span>`).join("")}</div>
    <div class="chart-plot">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="chart-fill" x2="0" y2="100%"><stop stop-color="#19c9e8" stop-opacity=".24"/><stop offset="1" stop-color="#19c9e8" stop-opacity="0"/></linearGradient></defs>
        ${[10, 49, 88].map(level => `<path class="gridline" d="M0 ${level}H1000" vector-effect="non-scaling-stroke"/>`).join("")}
        ${lines.map(line => `<path d="M${line.join(" L")} L${line.at(-1).split(" ")[0]} 88 H${line[0].split(" ")[0]} Z" fill="url(#chart-fill)"/>
          <path class="value-line" d="M${line.join(" L")}" vector-effect="non-scaling-stroke"/>`).join("")}
      </svg>
      ${entries.map(({ day, value }) => `<${position ? "span" : "button"} class="point ${value === null ? "missing" : ""}" style="--x:${x(day)}%;--y:${value === null ? 88 : y(value)}%" ${position ? 'aria-hidden="true"' : `type="button" data-inspect="${day}" aria-pressed="${day === (state.inspected ?? state.to)}" aria-label="Inspect ${dayLabel(day, true)} · ${money(value)}"`}></${position ? "span" : "button"}>`).join("")}
    </div>
    <div class="chart-axis" aria-hidden="true">${ticks.map(day => `<span style="left:${x(day)}%">${dayLabel(day)}</span>`).join("")}</div>
    ${position ? "" : '<figcaption id="chart-reading"></figcaption>'}
  </figure>`;
}

function chartReading() {
  const day = state.inspected;
  byId("chart-reading").innerHTML = day ? `<strong>${dayLabel(day)} · ${valuation(day).complete ? money(valuation(day).total) : "Incomplete"}</strong>
    <button class="link-button" data-day-evidence="${day}">Point evidence</button>
    ${day !== state.to ? `<button class="link-button" data-apply-day="${day}">View this date</button>` : ""}`
    : '<span class="chart-key">Portfolio value</span>';
}

function allocation(data) {
  if (!data.complete || data.total <= 0) {
    return `<section class="panel allocation"><h2>Allocation</h2><strong>Allocation unavailable</strong>
      <p class="subtle">${data.subtotal !== null && !data.complete ? `Partial subtotal ${money(data.subtotal)}` : data.complete ? "The selected accounts have no positive value." : "No valuation fixture for this date."}</p>
      <button class="link-button" data-day-evidence="${state.to}">View valuation evidence</button></section>`;
  }
  let offset = 0;
  const shares = categories.map(category => {
    const value = sum(data.rows.filter(row => assets[row.ticker].category === category.id).map(row => row.amount));
    const weight = 100 * value / data.total;
    const share = { ...category, value, weight, offset: -offset };
    offset += weight;
    return share;
  });
  return `<section class="panel allocation" data-total="${data.total}">
    <h2 id="allocation-title" tabindex="-1">Allocation</h2>
    <div class="allocation-layout">
      <div class="ring">
        <svg viewBox="0 0 132 132" aria-hidden="true">
          <circle cx="66" cy="66" r="52" fill="none" stroke="var(--line)" stroke-width="16"/>
          ${shares.map(({ id, color, weight, offset }) => `<circle class="segment" data-segment="${id}" cx="66" cy="66" r="52" pathLength="100" fill="none" stroke="${color}" stroke-width="16" stroke-dasharray="${weight} 100" stroke-dashoffset="${offset}" transform="rotate(-90 66 66)"/>`).join("")}
        </svg>
        <div class="ring-label"><strong>${money(data.total)}</strong><span>Total value</span></div>
      </div>
      <ul class="legend">${shares.filter(share => share.value > 0).map(({ id, name, color, value, weight }) => `<li><button data-category="${id}" data-value="${value}" data-name="${name}" aria-pressed="false"><span class="swatch" style="--swatch:${color}"></span><span>${name}</span><strong>${percent(weight)}</strong></button></li>`).join("")}</ul>
    </div>
    <div class="allocation-actions" hidden><button class="link-button" id="category-holdings">View holdings</button><button class="link-button" id="clear-category">Clear selection</button></div>
  </section>`;
}

function inspectAllocation(preview = null) {
  const panel = content.querySelector(".allocation[data-total]");
  if (!panel) return;
  const active = preview ?? state.allocation;
  const row = panel.querySelector(`[data-category="${active}"]`);
  panel.querySelector(".ring-label strong").textContent = money(Number(row?.dataset.value ?? panel.dataset.total));
  panel.querySelector(".ring-label span").textContent = row?.dataset.name ?? "Total value";
  panel.querySelectorAll("[data-segment]").forEach(segment => segment.classList.toggle("dim", !!row && segment.dataset.segment !== active));
  panel.querySelectorAll("[data-category]").forEach(button => {
    button.setAttribute("aria-pressed", String(button.dataset.category === state.allocation));
    button.classList.toggle("preview", button.dataset.category === active);
  });
  panel.querySelector(".allocation-actions").hidden = !state.allocation;
}

function valNote(data) {
  if (data.complete) return "";
  const missing = data.rows.filter(row => row.amount === null).map(row => row.ticker).join(", ");
  return `<p class="notice">${missing ? `Missing closing price for ${missing}. Partial subtotal ${money(data.subtotal)}.` : "There is no valuation fixture for the requested close."}
    ${data.actual ? `<button class="link-button" data-apply-day="${data.actual}">View ${dayLabel(data.actual)}</button>` : ""}</p>`;
}

function accountsPanel() {
  return `<section class="panel"><div class="section-head"><h2>Accounts</h2><span class="subtle">Value at ${dayLabel(state.to)}</span></div>
  <ul class="accounts-summary">${accounts.filter(account => state.accounts.includes(account.id)).map(({ id, name }) => {
    const data = valuation(state.to, [id]);
    return `<li><span>${name}</span><strong>${money(data.subtotal)}${!data.complete && data.subtotal !== null ? '<small class="subtle">Partial subtotal</small>' : ""}</strong></li>`;
  }).join("")}</ul></section>`;
}

function rowsSorted(rows) {
  return [...rows].sort((a, b) => {
    if (a[state.sort] === null) return b[state.sort] === null ? 0 : 1;
    if (b[state.sort] === null) return -1;
    const order = state.sort === "ticker" ? assets[a.ticker].name.localeCompare(assets[b.ticker].name) : a[state.sort] - b[state.sort];
    return state.ascending ? order : -order;
  });
}

function positionKey({ ticker, account }) {
  return `${account}/${ticker}`;
}

function priceChange(row) {
  const prior = rowsAt(state.from === november.from ? "10-31" : state.from).find(item => item.ticker === row.ticker && item.account === row.account);
  return row.quote !== null && prior?.quote ? (row.quote / prior.quote - 1) * 100 : null;
}

function changeLabel(value) {
  return value === null ? "Unavailable" : `<span class="${value >= 0 ? "positive" : "negative"}">${sign(value) + percent(value)}</span>`;
}

function holdingsTable(data, full = false) {
  const rows = rowsSorted(data.rows.filter(row => state.filter ? assets[row.ticker].category === state.filter : full || !!assets[row.ticker].venue));
  const sortable = (key, label) => full ? `<button data-sort="${key}">${label}</button>` : label;
  const sortStatus = key => full && state.sort === key ? `aria-sort="${state.ascending ? "ascending" : "descending"}"` : "";
  return `<section class="panel holdings-panel"><div class="section-head"><h2>${full && state.filter ? categories.find(item => item.id === state.filter).name + " holdings" : "Holdings"}</h2>
    ${full ? (state.filter ? '<button class="link-button" id="clear-holdings-filter">Show all holdings</button>' : "") : '<button class="link-button" data-view="Holdings">View holdings</button>'}</div>
    ${rows.length ? `<table class="holdings-table"><thead><tr><th scope="col" ${sortStatus("ticker")}>${sortable("ticker", "Holding")}</th><th scope="col" class="account-cell">Account</th><th scope="col" class="weight-cell">Weight</th><th scope="col" ${sortStatus("amount")}>${sortable("amount", "Value")}</th><th scope="col" class="change-cell">Price change</th></tr></thead>
    <tbody>${rows.map(row => {
      const key = positionKey(row);
      return `<tr data-row="${key}"><td><button class="asset-link" data-position="${key}">${mark(row.ticker)}<span><strong>${assets[row.ticker].name}</strong><small>${row.ticker}<span class="mobile-account"> · ${accountNames[row.account]}</span></small></span></button></td><td class="account-cell">${accountNames[row.account]}</td><td class="weight-cell">${data.complete && data.total > 0 ? percent(100 * row.amount / data.total) : "—"}</td><td><strong>${money(row.amount)}</strong></td><td class="change-cell">${changeLabel(priceChange(row))}</td></tr>`;
    }).join("")}</tbody></table>` : `<p class="empty">${hasDate(state.to) ? "No holdings in this selection." : "Holdings are unavailable for this close."}</p>`}
  </section>`;
}

function cashPanel(data) {
  const rows = data.rows.filter(row => assets[row.ticker].category === "cash");
  return `<section class="panel cash-panel"><div class="section-head"><h2>Cash</h2><span class="subtle">As of ${dayLabel(state.to)}</span></div>
    ${rows.length ? `<table><thead><tr><th scope="col">Account</th><th scope="col">Balance</th></tr></thead>
    <tbody>${rows.map(row => `<tr><td><span>${accountNames[row.account]}</span> <small>${row.native}</small></td><td><button class="link-button" data-position="${positionKey(row)}" aria-label="View ${row.native} cash in ${accountNames[row.account]}">${money(row.amount)}</button></td></tr>`).join("")}</tbody>
    <tfoot><tr><th scope="row">Total</th><td><strong>${money(sum(rows.map(row => row.amount)))}</strong></td></tr></tfoot></table>`
    : `<p class="empty">${hasDate(state.to) ? "No cash balances in this selection." : "Cash balances are unavailable for this close."}</p>`}</section>`;
}

function eventList(position = null, to = state.to) {
  const matches = events.filter(event => event.day >= state.from && event.day <= to && state.accounts.includes(event.account)
    && (!position || event.account === position.account && event.assets.includes(position.ticker)));
  return matches.length ? `<ul class="activity-list">${matches.map(event => `<li data-event data-type="${event.type}">
    <span class="event-type" data-type="${event.type}">${event.type}</span><div><strong>${event.title}</strong><small>${dayLabel(event.day)} · ${accountNames[event.account]} · ${event.id}</small></div>
    <span class="event-amount ${event.amount.startsWith("+") ? "positive" : event.amount.startsWith("−") ? "negative" : ""}">${event.amount}</span></li>`).join("")}</ul>` : '<p class="empty">No booked activity in this selection.</p>';
}

function activityPanel(position = null, compact = false) {
  return `<section class="panel activity"><div class="section-head"><h2>${compact ? "Recent activity" : position ? assets[position.ticker].name + " transactions" : "Ledger events"}</h2>
    ${compact ? '<div class="activity-tools"><input id="activity-search" type="search" aria-label="Search activity" placeholder="Search activity"><select id="activity-type" aria-label="Activity type"><option>All types</option><option>Buy</option><option>Transfer</option><option>Opening</option></select></div>' : ""}</div>
    ${!compact ? `<p class="subtle">${rangeLabel()} · ${position ? accountNames[position.account] : scopeLabel()} · Reporting currency ${state.currency}</p><p class="subtle">Booked amounts use their original currency.</p>` : ""}
    ${eventList(position)}<p class="empty" id="activity-empty" hidden>No matching activity.</p></section>`;
}

function movers(data) {
  const rows = data.rows.map(row => ({ ...row, change: priceChange(row) })).filter(row => row.change !== null)
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  return `<section class="panel movers"><div class="section-head"><h2>Top movers</h2><span class="subtle">Price change</span></div>
    ${rows.length ? `<ul>${rows.slice(0, 5).map(row => `<li><button data-position="${positionKey(row)}"><span><strong>${assets[row.ticker].name}</strong><small>${accountNames[row.account]}</small></span><strong>${changeLabel(row.change)}</strong></button></li>`).join("")}</ul>` : '<p class="empty">No comparable quotes in this range.</p>'}</section>`;
}

function dashboard(data) {
  return `<div class="dashboard-top">
    <section class="panel portfolio">
      <div class="overview-tabs"><span aria-current="page">Overview</span><button data-view="Performance">Performance</button></div>
      <div class="valuation-header"><span>${data.complete ? "Portfolio value" : data.actual ? "Earlier complete portfolio value" : "Portfolio value unavailable"}</span><button class="link-button" data-day-evidence="${state.to}">Valuation evidence ${icon("chevron")}</button></div>
      <strong class="balance">${money(data.total)}</strong>
      <p class="subtle">${data.actual ? `As of ${dayLabel(data.actual, true)} · ` : ""}${state.accounts.length} accounts${!data.complete ? ` · Requested ${dayLabel(state.to)}` : ""}</p>
      ${valNote(data)}${metrics(data)}${chart()}
    </section>
    <div class="dashboard-side">${allocation(data)}${accountsPanel()}</div>
  </div>
  <div class="dashboard-middle">${holdingsTable(data)}${cashPanel(data)}</div>
  <div class="dashboard-bottom">${activityPanel(null, true)}${movers(data)}</div>`;
}

function details(pairs) {
  return `<dl class="details-grid">${pairs.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function positionEvidence(row, day) {
  const security = !!assets[row.ticker].venue;
  const source = quoteDay(day, row.ticker);
  const quote = row.quote === null ? "Unavailable" : money(row.quote, row.native);
  const conversion = row.native === state.currency ? "" : ` × ${row.exchange.toFixed(4)} ${state.currency}/${row.native}`;
  return `<h3>Valuation evidence</h3>${details([
    [security ? "Quantity" : "Native balance", security ? unitsFormat.format(row.quantity) + " units" : money(row.quantity, row.native)],
    ...(security ? [["Observed closing price", quote], ["Quote date", row.quote === null ? "Unavailable" : dayLabel(source, true)]] : []),
    ["Native currency", row.native],
    ...(conversion ? [["Exchange rate", `1 ${row.native} = ${row.exchange.toFixed(4)} ${state.currency}`], ["FX publication date", dayLabel(fxDay(day), true)]] : [])
  ])}
  <p class="calculation">${row.amount === null ? "The fixture has no closing observation for this position." :
    `${security ? `${unitsFormat.format(row.quantity)} × ${quote}` : money(row.quantity, row.native)}${conversion} = ${money(row.amount)}`}</p>
  <p class="subtle">Illustrative position and market observations · NF-SAMPLE-01</p>`;
}

function openPanel(mode, title, markup, trigger) {
  if (!drawer.open) state.panelTrigger = trigger;
  drawer.dataset.mode = mode;
  document.body.classList.toggle("position-open", mode === "holding");
  byId("evidence-title").textContent = title;
  byId("evidence-content").innerHTML = markup;
  if (!drawer.open) drawer.showModal();
  byId("evidence-content").scrollTop = 0;
  drawer.querySelector(".close").focus();
}

function openValuation(day, trigger) {
  const data = valuation(day);
  openPanel(drawer.open ? drawer.dataset.mode : "valuation", "Valuation evidence", `
    <p class="scope-note">${rangeLabel()} · ${scopeLabel()} · ${state.currency}</p>
    <div class="position-value"><span>${data.complete ? "Complete value" : hasDate(day) ? "Partial subtotal" : "Requested close value"}</span><strong>${money(data.subtotal)}</strong></div>
    ${details([
      ["Requested close", dayLabel(day, true)],
      ["Actual valuation date", data.actual ? dayLabel(data.actual, true) : "Unavailable"],
      ...(!data.complete && data.actual ? [["Earlier complete value", money(data.total)]] : []),
      ["Reporting currency", state.currency],
      ...(hasDate(day) ? [["Market source date (securities)", dayLabel(quoteDay(day), true)], ["FX publication date", dayLabel(fxDay(day), true)], ["Sample rate", `1 USD = ${rate(day).toFixed(4)} EUR`]] : []),
      ["Revision", "NF-SAMPLE-01"]
    ])}
    ${!data.complete ? `<p class="notice">${hasDate(day) ? "An open-session quote is missing. The earlier complete value uses the holdings and observations on its own date." : "This date has no valuation fixture."}</p>` : ""}
    ${hasDate(day) && quoteDay(day) !== day ? '<p class="scope-note">The fixture marks this securities session as closed. Target-date holdings and cash use the previous verified close and FX publication.</p>' : ""}
    <h3>Positions at requested close</h3>
    <ul class="evidence-positions">${data.rows.map(row => `<li><button class="link-button" data-position="${positionKey(row)}" data-position-day="${day}">${row.ticker} · ${accountNames[row.account]}</button><strong>${money(row.amount)}</strong></li>`).join("")}</ul>
    <h3>Ledger events in range</h3>${eventList(null, day)}`, trigger);
}

function positionAt(key, day = state.to) {
  return rowsAt(day).find(row => positionKey(row) === key);
}

function openPosition(key, day, trigger) {
  const row = positionAt(key, day);
  if (!row) return;
  const nested = drawer.open;
  if (!nested) {
    document.querySelectorAll("[data-row]").forEach(item => item.classList.toggle("selected", item.dataset.row === key));
  }
  openPanel(nested ? drawer.dataset.mode : "holding", assets[row.ticker].name, `
    <p class="scope-note">${accountNames[row.account]} · ${row.ticker}</p><p class="scope-badge">${rangeLabel()} · ${state.currency}</p>
    <div class="position-value"><span>Position value</span><strong>${money(row.amount)}</strong><small>As of ${dayLabel(day, true)}</small></div>
    ${positionEvidence(row, day)}
    <div class="drawer-actions">
      <button class="action" data-position-nav="Transactions" data-position-key="${key}" data-position-day="${day}">View transactions</button>
      <button class="action primary" data-position-nav="Holding" data-position-key="${key}" data-position-day="${day}">Open holding page</button>
    </div>`, trigger);
}

drawer.addEventListener("close", () => {
  if (drawer.open) return;
  document.body.classList.remove("position-open");
  content.querySelector(".selected")?.classList.remove("selected");
  if (state.panelTrigger?.isConnected) state.panelTrigger.focus({ preventScroll: true });
});

function holdingPage() {
  const { key, day } = state.position;
  const row = positionAt(key, day);
  if (!row) return '<section class="panel"><p class="empty">The position is unavailable at the selected close.</p></section>';
  return `<div class="position-heading"><strong>${assets[row.ticker].name}</strong><p class="subtle">${accountNames[row.account]} · ${row.ticker} · ${rangeLabel()} · ${state.currency}</p></div>
    <div class="holding-page-grid">
      <section class="panel">
        <div class="position-value"><span>Position value</span><strong>${money(row.amount)}</strong><small>As of ${dayLabel(day, true)} · ${unitsFormat.format(row.quantity)} ${assets[row.ticker].venue ? "units" : row.native}</small></div>
        <h3>Position value history</h3>${chart(row)}
      </section>
      <section class="panel holding-evidence">${positionEvidence(row, day)}</section>
    </div>
    <section class="panel holding-links"><h2>Transactions</h2><button class="action" data-position-nav="Transactions" data-position-key="${key}" data-position-day="${day}">View transactions</button></section>`;
}

function exportSample() {
  const data = valuation();
  const { gain, twr, flow } = performance(data);
  const iso = day => day ? `2026-${day}` : "";
  const summary = [state.accounts.map(id => accountNames[id]).join(" / "), state.currency, iso(state.from), iso(state.to),
    iso(data.actual), data.total, data.subtotal, gain, twr === null ? "" : twr.toFixed(2), flow, data.complete ? "" : hasDate(state.to) ? "Missing SPCX close" : "No valuation fixture"];
  const header = ["scope", "currency", "period_start", "requested_close", "actual_valuation", "complete_value", "supported_at_requested_close",
    "gain", "twr_pct", "external_cash_flow", "valuation_issue", "account", "holding", "quantity", "reported_value", "quote_date", "fx_date", "ledger_evidence", "fixture_revision"];
  const rows = data.rows.map(row => [...summary, accountNames[row.account], row.ticker, row.quantity, row.amount,
    row.quote === null ? "" : iso(quoteDay(state.to, row.ticker)), row.native === state.currency ? "" : iso(fxDay(state.to)),
    events.filter(event => event.day >= state.from && event.day <= state.to && event.account === row.account && event.assets.includes(row.ticker)).map(event => event.id).join(" "),
    "NF-SAMPLE-01"]);
  if (!rows.length) rows.push([...summary, "", "", "", "", "", "", "", "NF-SAMPLE-01"]);
  const csv = [header, ...rows].map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = `nestfolio-sample-${iso(state.to)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
}

function render(animateAllocation = false) {
  const oldArcs = new Map([...content.querySelectorAll("[data-segment]")].map(arc => [arc.dataset.segment, {
    strokeDasharray: arc.getAttribute("stroke-dasharray"),
    strokeDashoffset: arc.getAttribute("stroke-dashoffset")
  }]));
  const scope = byId("scope");
  scope.innerHTML = `${scopeLabel()}${icon("chevron")}`;
  byId("date").innerHTML = `${rangeLabel()} ${icon("chevron")}`;
  byId("date").setAttribute("aria-label", `Custom date range, ${rangeLabel()}`);
  byId("november").setAttribute("aria-pressed", String(state.from === november.from && state.to === november.to));
  const title = state.view === "Holding" && state.position ? "Holding" : state.view;
  byId("page-title").textContent = title;
  document.title = `Nestfolio · ${title} preview`;
  document.querySelectorAll("nav [data-view]").forEach(button => {
    const current = button.dataset.view === (state.view === "Holding" ? "Holdings" : state.view);
    if (current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  const data = valuation();
  const views = {
    Dashboard: () => dashboard(data),
    Holdings: () => holdingsTable(data, true),
    Performance: () => `<section class="panel portfolio"><div class="section-head"><h2>Period results</h2><span class="subtle">${rangeLabel()} · ${state.currency}</span></div>${valNote(data)}${metrics(data)}${chart()}</section>`,
    Transactions: () => activityPanel(state.position),
    Holding: holdingPage
  };
  content.innerHTML = (state.returnTo ? `<button class="action back" id="back">${icon("chevron")} Back to ${state.returnTo.view.toLowerCase()}</button>` : "") + views[state.view]();
  if (byId("chart-reading")) chartReading();
  inspectAllocation();
  if (animateAllocation && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    content.querySelectorAll("[data-segment]").forEach(arc => {
      const previous = oldArcs.get(arc.dataset.segment);
      if (!previous) return;
      arc.animate([previous, {
        strokeDasharray: arc.getAttribute("stroke-dasharray"),
        strokeDashoffset: arc.getAttribute("stroke-dashoffset")
      }], { duration: 220, easing: "ease-out" });
    });
  }
}

function applyReview(changes) {
  const scopeChanged = changes.accounts && changes.accounts.join() !== state.accounts.join();
  const rangeChanged = changes.from && (changes.from !== state.from || changes.to !== state.to);
  Object.assign(state, changes, { inspected: null, allocation: null });
  if (state.position && !state.accounts.includes(state.position.account)) {
    state.position = null;
    state.returnTo = null;
    if (state.view === "Holding") state.view = "Holdings";
  } else if (state.position) {
    state.position.day = state.to;
  }
  render(scopeChanged || rangeChanged);
}

function navigate(view) {
  Object.assign(state, { view, inspected: null, position: null, returnTo: null, filter: null });
  render();
  byId("page-title").focus();
  window.scrollTo(0, 0);
}

function navigatePosition(view, key, day) {
  const from = state.view;
  state.returnTo = { view: from, previous: state.returnTo, position: state.position, key, scroll: window.scrollY };
  const [account, ticker] = key.split("/");
  state.position = { key, day, account, ticker };
  state.view = view;
  if (drawer.open) {
    drawer.close();
    document.body.classList.remove("position-open");
  }
  render();
  byId("page-title").focus();
  window.scrollTo(0, 0);
}

function goBack() {
  const { view, previous, position, key, scroll } = state.returnTo;
  Object.assign(state, { view, position, returnTo: previous });
  render();
  (content.querySelector(`[data-position="${key}"]`) ?? byId("page-title")).focus({ preventScroll: true });
  window.scrollTo(0, scroll);
}

function inspectPoint(point) {
  state.inspected = point.dataset.inspect;
  content.querySelectorAll("[data-inspect]").forEach(button => button.setAttribute("aria-pressed", String(button === point)));
  chartReading();
}

function updateActivity() {
  const query = byId("activity-search").value.trim().toLowerCase();
  const type = byId("activity-type").value;
  const entries = [...content.querySelectorAll("[data-event]")];
  entries.forEach(entry => {
    entry.hidden = (type !== "All types" && entry.dataset.type !== type) || !entry.textContent.toLowerCase().includes(query);
  });
  byId("activity-empty").hidden = !entries.length || entries.some(entry => !entry.hidden);
}

for (const key of ["currency", "scenario"]) {
  byId(key).addEventListener("change", event => applyReview({ [key]: event.target.value }));
}
byId("november").addEventListener("click", () => applyReview(november));
byId("export").addEventListener("click", exportSample);
content.addEventListener("input", event => {
  if (["activity-search", "activity-type"].includes(event.target.id)) updateActivity();
});
content.addEventListener("keydown", event => {
  const point = event.target.closest("[data-inspect]");
  if (!point) return;
  const next = {
    ArrowLeft: point.previousElementSibling, ArrowRight: point.nextElementSibling,
    Home: point.parentElement.querySelector("[data-inspect]"), End: point.parentElement.lastElementChild
  };
  if (!(event.key in next)) return;
  event.preventDefault();
  if (!next[event.key]?.matches("[data-inspect]")) return;
  next[event.key].focus({ preventScroll: true });
  inspectPoint(next[event.key]);
});

function categoryTarget(target) {
  return target.closest("[data-category], [data-segment]");
}
function previewCategory(event) {
  if (event.type === "pointerover" && event.pointerType === "touch") return;
  const target = categoryTarget(event.target);
  if (target) inspectAllocation(target.dataset.category ?? target.dataset.segment);
}
function exitCategory(event) {
  if (event.type === "pointerout" && event.pointerType === "touch") return;
  const target = categoryTarget(event.target);
  if (target && !target.contains(event.relatedTarget)) {
    const fallback = event.type === "pointerout" ? categoryTarget(document.activeElement) : null;
    inspectAllocation(fallback?.matches(":focus-visible") ? fallback.dataset.category : null);
  }
}
content.addEventListener("pointerover", previewCategory);
content.addEventListener("pointerout", exitCategory);
content.addEventListener("focusin", previewCategory);
content.addEventListener("focusout", exitCategory);

document.addEventListener("click", event => {
  const target = event.target.closest("button, [data-segment]");
  if (!target) return;
  const { view, position, dayEvidence, positionDay, positionNav, positionKey: key, category, segment, inspect, applyDay, sort } = target.dataset;
  if (view) navigate(view);
  else if (position) openPosition(position, positionDay ?? state.to, target);
  else if (dayEvidence) openValuation(dayEvidence, target);
  else if (positionNav) navigatePosition(positionNav, key, positionDay);
  else if (inspect) inspectPoint(target);
  else if (category || segment) {
    state.allocation = category ?? segment;
    inspectAllocation();
  } else if (applyDay) {
    if (drawer.open) drawer.close();
    applyReview({ from: applyDay < state.from ? applyDay : state.from, to: applyDay });
    byId("date").focus();
  } else if (sort) {
    state.ascending = state.sort === sort ? !state.ascending : sort === "ticker";
    state.sort = sort;
    render();
    content.querySelector(`[data-sort="${sort}"]`).focus();
  } else if (target.id === "category-holdings") {
    const filter = state.allocation;
    Object.assign(state, { view: "Holdings", filter, returnTo: { view: "Dashboard", scroll: window.scrollY } });
    render();
    byId("page-title").focus();
    window.scrollTo(0, 0);
  } else if (target.id === "clear-category") {
    state.allocation = null;
    inspectAllocation();
    byId("allocation-title").focus({ preventScroll: true });
  } else if (target.id === "clear-holdings-filter") {
    state.filter = null;
    render();
    byId("page-title").focus();
  } else if (target.id === "back") {
    goBack();
  }
});

render();
