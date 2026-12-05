import {
  accounts, events, firstReviewDay, history, inCurrency, instruments, latestDay, observation,
  openingDay, pendingDay, review, total, treatment,
} from "./fixtures.js";

const assets = "../../docs/design/style-guide/assets";
const tabs = { overview: "Overview", holdings: "Holdings", transactions: "Transactions", accounts: "Accounts" };
const accountIds = Object.keys(accounts);
const params = new URLSearchParams(location.search);
const pick = (key, values, fallback) => values.includes(params.get(key)) ? params.get(key) : fallback;
const tab = pick("view", Object.keys(tabs), "overview");
const account = pick("account", ["all", ...accountIds], "all");
const day = pick("date", [openingDay, firstReviewDay, latestDay, pendingDay], latestDay);
const currency = pick("currency", ["EUR", "USD"], "EUR");
const scope = account === "all" ? accountIds : [account];
const scopeLabel = account === "all" ? "All accounts" : accounts[account].name;
const result = review(day, scope);
const activityFilter = pick("filter", ["all", "deposit", "transfer", "withdrawal"], "all");
const assetFilter = pick("asset", ["all", "etf", "stock", "cash"], "all");
const detail = params.get("detail");

const asDate = key => new Date(key + "T12:00:00Z");
function dateLabel(key, options = { day: "numeric", month: "short", year: "numeric" }) {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(asDate(key));
}
const shortDay = key => dateLabel(key, { day: "numeric", month: "short" });
const monthDay = dateLabel(day, { day: "numeric", month: "long" });
const fullDay = dateLabel(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const amountFormats = Object.fromEntries(["EUR", "USD"].map(code => [
  code, new Intl.NumberFormat("en-IE", { style: "currency", currency: code, currencyDisplay: "narrowSymbol" }),
]));
const local = (cents, code) => amountFormats[code].format(cents === 0 ? 0 : cents / 100).replace("-", "−");
const money = (eurCents, signed = false) => (signed && eurCents > 0 ? "+" : "") + local(inCurrency(eurCents, currency), currency);
const sign = cents => cents > 0 ? "positive" : cents < 0 ? "negative" : "";
const gain = cents => `<span class="${sign(cents)}">${money(cents, true)}</span>`;
const percentage = value => new Intl.NumberFormat("en-IE", { style: "percent", minimumFractionDigits: 2 }).format(value);

function url(view, changes = {}, anchor = "") {
  const query = new URLSearchParams({ view, account, date: day, currency, ...changes });
  return `?${query}${anchor ? "#" + anchor : ""}`;
}

const icons = {
  chevron: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  connection: "M7 17 17 7M7 7h10v10",
  receipt: "M7 5h10v14H7zM10 9h4m-4 3h4m-4 3h4",
  deposit: "m7 7 10 10M7 17h10V7",
  transfer: "M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4",
  check: "m5 12 4 4L19 6",
};
const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[name]}"/></svg>`;
const glyph = name => `<span class="glyph">${icon(name)}</span>`;
const names = rows => rows.map(row => accounts[row.account].name).join(", ");
const count = (number, noun) => `${number} ${noun}${number === 1 ? "" : "s"}`;
const link = (label, href, className = "text-link") => `<a class="${className}" href="${href}">${label}</a>`;

function instrumentMark(symbol) {
  const { image } = instruments[symbol];
  return image
    ? `<img class="instrument-mark" width="32" height="32" src="${assets}/Instruments/${image}" alt="">`
    : '<span aria-hidden="true" class="glyph">€</span>';
}

function select(label, key, selected, entries) {
  return `<span class="select">
    <select name="${key}" aria-label="${label}">${entries.map(([value, name]) =>
      `<option value="${value}" ${value === selected ? "selected" : ""}>${name}</option>`).join("")}</select>
    ${icon("down")}</span>`;
}

const controls = `<div class="controls">
  ${select("Portfolio scope", "account", account, [["all", "All accounts"], ...accountIds.map(id => [id, accounts[id].name])])}
  ${select("Reporting date", "date", day, [latestDay, firstReviewDay, openingDay, pendingDay].map(key => [key, dateLabel(key)]))}
  ${select("Reporting currency", "currency", currency, [["EUR", "EUR"], ["USD", "USD"]])}
</div>`;

function pageHeader(title, subtitle) {
  return `<div class="page-header"><div><h1>${title}</h1><p>${subtitle}</p></div>${controls}</div>`;
}

function metrics(entries) {
  return `<dl class="metrics">${entries.map(([label, amount, note]) => `<div>
    <dt>${label}</dt><dd>${amount}</dd><dd class="metric-note">${note}</dd></div>`).join("")}</dl>`;
}

function facts(entries) {
  return `<dl class="facts">${entries.map(([label, value, emphasis]) =>
    `<div ${emphasis ? 'class="emphasis"' : ""}><dt>${label}</dt><dd>${value}</dd></div>`).join("")}</dl>`;
}

function table(label, columns, rows, className = "", footer = "") {
  return `<table class="ledger ${className}" aria-label="${label}"><thead><tr>${columns.map(([title, className = ""]) =>
    `<th scope="col" class="${className}">${title}</th>`).join("")}</tr></thead><tbody>${rows}</tbody>${footer}</table>`;
}

function panel(title, body, close) {
  return `<section class="detail" id="detail" tabindex="-1" aria-labelledby="detail-title">
    <div class="section-head"><h2 id="detail-title">${title}</h2>${link("Close", close)}</div>${body}</section>`;
}

function unavailable() {
  return `<section class="empty" aria-labelledby="unavailable">
    <h2 id="unavailable">${day === pendingDay ? "Daily review pending" : "Detailed review unavailable"}</h2>
    <p>${day === pendingDay
      ? "The sample has no completed close or activity coverage for 3 December."
      : "The sample includes the 30 November close in the chart. Positions, daily gain, and source evidence are available from 1 December."}</p>
    ${link("View latest completed review · 2 Dec", url(tab, { date: latestDay }))}
  </section>`;
}

function groupedPositions() {
  return Object.entries(instruments).flatMap(([symbol, instrument]) => {
    const positions = result.positions.filter(row => row.symbol === symbol);
    if (!positions.length) return [];
    return [{
      ...instrument, symbol, positions,
      value: total(positions, row => row.value),
      gain: total(positions, row => row.gain),
    }];
  }).sort((a, b) => b.value - a.value);
}

function holdingLink(row, options = {}, stacked = true) {
  return link(`${instrumentMark(row.symbol)}<span class="identity-text">${row.name}
    <span class="ticker ${stacked ? "stacked" : ""}">${row.symbol}</span></span>`,
  url("holdings", { ...options, detail: row.symbol }, "detail"), "identity");
}

function chart() {
  const points = history(day, scope);
  const values = points.map(point => point.value);
  const tickStep = account === "all" ? 100000 : 50000;
  const low = Math.floor(Math.min(...values) / tickStep) * tickStep;
  const high = Math.floor(Math.max(...values) / tickStep) * tickStep;
  const ticks = Array.from({ length: 1 + (high - low) / tickStep }, (_, index) => high - index * tickStep);
  const bottom = 116;
  const plotHigh = Math.max(...values, high + tickStep * .22);
  const y = value => 9 + (bottom - 9) * (plotHigh - value) / (plotHigh - low);
  const x = index => index / (points.length - 1) * 100;
  const line = points.map((point, index) => `${x(index) * 10} ${y(point.value)}`).join(" L");
  const compact = new Intl.NumberFormat("en-IE", { style: "currency", currency, currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1 });
  const active = points.length - 1;
  const placed = (index, point) => `--x:${x(index)}%;--y:${y(point.value) / 124 * 100}%`;
  return `<figure class="value-chart" aria-label="Daily closing values in ${currency}">
    <div class="chart-body">
      <div class="plot">
        <svg viewBox="0 0 1000 124" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="chart-fill" x2="0" y2="100%"><stop stop-color="#489caf" stop-opacity=".17"/><stop offset="1" stop-color="#489caf" stop-opacity="0"/></linearGradient></defs>
          ${ticks.map(value => `<path class="gridline" d="M0 ${y(value)}H1000" vector-effect="non-scaling-stroke"/>`).join("")}
          <path d="M${line}V${bottom}H0Z" fill="url(#chart-fill)"/>
          <path class="plot-line" d="M${line}" vector-effect="non-scaling-stroke"/>
        </svg>
        <span class="chart-guide" style="${placed(active, points[active])}"></span>
        ${points.map((point, index) => `<button class="chart-point ${index >= active - 1 ? "marked" : ""}" type="button"
          style="${placed(index, point)}" data-point="${index}" tabindex="${index === active ? 0 : -1}"
          aria-label="${dateLabel(point.day)}, closing value ${money(point.value)}" aria-pressed="${index === active}" aria-describedby="chart-readout"></button>`).join("")}
      </div>
      <div class="chart-scale" aria-hidden="true">${ticks.map(value =>
        `<span style="top:${y(value) / 124 * 100}%">${compact.format(inCurrency(value, currency) / 100)}</span>`).join("")}</div>
    </div>
    <div class="chart-dates" aria-hidden="true">
      ${[...new Set([0, 4, 8, active])].map(index => `<span style="left:${x(index)}%">${shortDay(points[index].day)}</span>`).join("")}
    </div>
    <figcaption class="chart-caption">
      <span>Daily closes in ${currency}</span>
      <span id="chart-readout" aria-live="polite">${result ? `Previous close <strong>${money(result.opening)}</strong>` : `Latest close <strong>${money(points[active].value)}</strong> · ${shortDay(points[active].day)}`}</span>
    </figcaption>
  </figure>`;
}

function overview() {
  const title = pageHeader("Daily review", fullDay);
  if (!result) return title + unavailable() + chart();
  const change = result.close - result.opening;
  const calculationUrl = url("overview", { detail: "calculation" }, "detail");
  const externalEvents = result.activity.filter(event => treatment(event, scope) === "External cash flow");
  const flows = externalEvents.map(event => [
    link(event.kind === "Deposit" ? "Deposit to " + accounts[event.account].name : event.kind + (event.cents > 0 ? " in" : " out"),
      url("transactions", { detail: event.id }, "detail"), "ledger-link"),
    money(event.cents, true),
  ]);
  if (!flows.length) flows.push([
    result.activity.length ? link("Internal transfer", url("transactions"), "ledger-link") : "Net external cash flow", money(0),
  ]);
  const rows = groupedPositions().filter(row => row.type !== "cash").map(row => `<tr>
    <td>${holdingLink(row, {}, false)}</td><td class="secondary wide-only">${names(row.positions)}</td>
    <td class="number">${gain(row.gain)}</td><td class="end">${icon("chevron")}</td></tr>`).join("");
  return title + `<section class="overview-split">
    <div class="overview-value"><h2 class="measure-label">Closing portfolio value</h2>
      <p class="closing-value">${money(result.close)}</p>${chart()}</div>
    <div class="change"><h2>What changed</h2>
      <p>Your balance ${change < 0 ? "fell" : "rose"} <strong>${money(Math.abs(change))}</strong> since the previous close.</p>
      ${facts([["Opening value", money(result.opening)], ...flows, ["Net investment gain", gain(result.gain)], ["Closing value", money(result.close), true]])}
      ${link("View the calculation", calculationUrl)}
    </div>
  </section>
  ${detail === "calculation" ? panel("Net investment gain calculation", `<p>Closing value minus opening value and net external cash flow.</p>
    ${facts([["Closing value", money(result.close)], ["Opening value", money(result.opening)], ["Net external cash flow", money(result.external, true)], ["Net investment gain", gain(result.gain), true]])}
    <p>${scopeLabel} · ${dateLabel(result.previous)} to ${dateLabel(day)} · ${currency}</p>
    ${link("View booked activity", url("transactions"))}`, url("overview")) : ""}
  <section class="table-section">
    <div class="section-head"><h2>Holding contributions</h2>${link("View all holdings", url("holdings"))}</div>
    ${table("Holding contributions", [["Holding"], ["Account", "wide-only"], ["Daily contribution", "number"], ["", "end"]], rows, "contributions")}
  </section>`;
}

function holdingEvidence(row) {
  const { symbol, positions } = row;
  const rows = positions.map(position => `<tr><th scope="row">${accounts[position.account].name}</th>
    <td class="number">${position.quantity.toLocaleString("en-GB", { maximumFractionDigits: 5 })}</td>
    <td class="number">${money(position.value)}</td><td class="number">${gain(position.gain)}</td></tr>`).join("");
  let evidence;
  if (symbol === "EUR") {
    evidence = `<h3>Cash evidence</h3><p>Booked EUR balances through ${dateLabel(day)}.${positions.some(position => position.value < 0)
      ? " Brokerage carries an illustrative cash debit." : ""}</p>${currency === "USD" ? "<p>Reporting conversion: 1 EUR = 1.25 USD.</p>" : ""}`;
  } else {
    const close = observation(symbol, day);
    const previous = observation(symbol, result.previous);
    evidence = `<h3>Price and FX evidence</h3>
      ${facts([
        ["Listing", row.listing],
        ["Regular-session close", `${local(close.price, "USD")} USD · ${dateLabel(day)}, 16:00 New York`],
        ["Previous session close", `${local(previous.price, "USD")} USD · ${dateLabel(result.previous)}, 16:00 New York`],
        ["Price source", "Sample market close fixture"],
        ["FX rate on both dates", `1 USD = ${close.fx.toFixed(4)} EUR`],
        ["FX observations", `${shortDay(result.previous)} and ${dateLabel(day)} · 16:00 Amsterdam`],
        ["FX source", "Sample FX fixing fixture"],
      ])}`;
  }
  const closeUrl = url("holdings", { asset: assetFilter });
  return panel(row.name, `<p class="detail-context">${symbol} · ${scopeLabel} · ${dateLabel(day)} · ${currency}</p>
    ${metrics([["Closing value", money(row.value), percentage(row.value / result.close) + " of portfolio value"], ["Daily contribution", gain(row.gain), dateLabel(day)]])}
    <h3>Account breakdown</h3>
    ${table("Account breakdown", [["Account"], [symbol === "EUR" ? "EUR balance" : "Shares", "number"], ["Value", "number"], ["Contribution", "number"]], rows, "breakdown")}
    ${evidence}`, closeUrl);
}

function holdings() {
  const title = pageHeader("Holdings", `Positions and cash at the ${monthDay} close`);
  if (!result) return title + unavailable();
  const positions = groupedPositions();
  const cash = positions.find(row => row.symbol === "EUR");
  const chosen = positions.find(row => row.symbol === detail);
  const filtered = positions.filter(row => assetFilter === "all" || row.type === assetFilter);
  const rows = filtered.map(row => {
    const weight = row.value / result.close;
    return `<tr class="${chosen === row ? "selected" : ""}">
      <td>${holdingLink(row, { asset: assetFilter })}</td><td class="secondary wide-only">${names(row.positions)}</td>
      <td class="number">${money(row.value)}</td><td class="number weight wide-only">${percentage(weight)}
        <span class="weight-track" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, weight * 100))}%"></span></span></td>
      <td class="number">${gain(row.gain)}</td><td class="end">${icon("chevron")}</td></tr>`;
  }).join("");
  const value = total(filtered, row => row.value);
  return title + metrics([
    ["Closing portfolio value", money(result.close), `${dateLabel(day)} · ${scopeLabel}`],
    ["Investments", money(result.close - cash.value), count(positions.length - 1, "instrument")],
    ["Cash", money(cash.value), `EUR across ${count(scope.length, "account")}`],
  ]) + `<section class="table-section">
    <div class="section-head"><h2>Positions at close</h2>
      ${select("Asset type", "asset", assetFilter, [["all", "All asset types"], ["etf", "ETFs"], ["stock", "Stocks"], ["cash", "Cash"]])}</div>
    ${filtered.length ? table("Positions at close", [["Holding"], ["Held in", "wide-only"], ["Closing value ↓", "number"], ["Weight", "number wide-only"], ["Daily contribution", "number"], ["", "end"]],
      rows, "positions", `<tfoot><tr><th scope="row">${assetFilter === "all" ? "Total" : "Filtered subtotal"}</th><td class="wide-only"></td>
        <td class="number">${money(value)}</td><td class="number wide-only">${percentage(value / result.close)}</td>
        <td class="number">${gain(total(filtered, row => row.gain))}</td><td></td></tr></tfoot>`)
      : '<p class="empty">No holdings of this type in the selected accounts.</p>'}
  </section>` + (chosen ? holdingEvidence(chosen) : detail ? panel("Holding unavailable",
    "<p>This holding is outside the selected account scope.</p>", url("holdings", { asset: assetFilter })) : "");
}

function activityName(event) {
  return event.kind === "Transfer" ? (event.cents > 0 ? "Transfer in" : "Transfer out") : event.kind;
}

function transactionDetail(event, evidence) {
  const { account: eventAccount } = event;
  const owner = accounts[eventAccount];
  const portfolioTreatment = treatment(event, scope);
  const otherLeg = events.find(candidate => candidate.id === event.pair);
  const close = url("transactions", { filter: activityFilter, detail: "none" });
  const eventUrl = url("transactions", { filter: activityFilter, detail: event.id }, "detail");
  const heading = evidence ? "Ledger evidence" : event.kind + " details";
  const explanation = event.kind === "Deposit"
    ? `This deposit increased your balance by ${money(event.cents)}. Net investment gain excludes it.`
    : portfolioTreatment === "Internal transfer"
      ? "Both legs are within the selected accounts. The transfer leaves the combined balance and net investment gain unchanged."
      : "The other account is outside the selected scope. The transfer affects the balance and is excluded from net investment gain.";
  return panel(heading, `<p class="detail-amount">${money(event.cents, true)}</p>
    ${facts([
      ["Booked date", dateLabel(event.day)], ["Account", owner.name], ["Source", owner.source], ["Portfolio treatment", portfolioTreatment],
      ...(evidence ? [
        ["Original booked amount", local(event.cents, "EUR") + " EUR"],
        ["Source event ID", event.sourceId], ["Booked sequence", event.sequence], ["Ledger revision", `${event.id} · revision 1`],
        ...(otherLeg ? [["Matched leg", `${accounts[otherLeg.account].name} · ${otherLeg.sourceId}`]] : []),
      ] : []),
    ])}
    <p class="detail-note">${explanation}</p>
    ${evidence ? link("Back to transaction details", eventUrl) :
      link("View ledger evidence", url("transactions", { filter: activityFilter, detail: event.id + "-evidence" }, "detail"))}
    ${evidence ? link(eventAccount === "retirement" ? "View import receipt" : "View connection details",
      url("accounts", { detail: eventAccount }, "detail")) : ""}`, close);
}

function transactions() {
  const title = pageHeader("Transactions", `Booked activity for ${dateLabel(day, { day: "numeric", month: "long", year: "numeric" })}`);
  if (!result) return title + unavailable();
  const { activity, external } = result;
  const filtered = activity.filter(event => activityFilter === "all" || event.kind.toLowerCase() === activityFilter);
  const isEvidence = detail?.endsWith("-evidence");
  const selected = detail ? activity.find(event => event.id === detail.replace(/-evidence$/, "")) : filtered[0];
  const deposits = activity.filter(event => event.kind === "Deposit");
  const withdrawals = activity.filter(event => event.kind === "Withdrawal");
  const rows = filtered.map(event => `<tr class="${event === selected ? "selected" : ""}"><td>
      ${link(`${glyph(event.kind.toLowerCase())}<span class="identity-text">${activityName(event)}<span class="ticker stacked">${treatment(event, scope)}<span class="narrow-only"> · ${accounts[event.account].name}</span></span></span>`,
        url("transactions", { filter: activityFilter, detail: event.id }, "detail"), "identity")}</td>
      <td class="wide-only secondary">${accounts[event.account].name}</td><td class="number">${money(event.cents, true)}</td><td class="end">${icon("chevron")}</td></tr>`).join("");
  return title + metrics([
    ["Net external cash flow", money(external, true), `${dateLabel(day)} · ${scopeLabel}`],
    ["Deposits", money(total(deposits, event => event.cents)), count(deposits.length, "transaction")],
    ["Withdrawals", money(-total(withdrawals, event => event.cents)), count(withdrawals.length, "transaction")],
  ]) + `<div class="activity-split ${selected || (detail && detail !== "none") ? "with-detail" : ""}">
    <section class="table-section activity">
      <div class="section-head"><h2>Account activity</h2>
        ${select("Activity type", "filter", activityFilter, [["all", "All activity"], ["deposit", "Deposits"], ["transfer", "Transfers"], ["withdrawal", "Withdrawals"]])}</div>
      ${filtered.length ? table("Account activity", [["Activity"], ["Account", "wide-only"], ["Amount", "number"], ["", "end"]],
        `<tr class="date-row"><th scope="rowgroup" colspan="4">${dateLabel(day)}</th></tr>` + rows, "activity-table") : ""}
      <p class="activity-count">${filtered.length ? count(filtered.length, "transaction") + " on this date" :
        activity.length ? "No transactions match this activity type." : "No booked activity in the selected accounts on this date."}</p>
    </section>
    ${selected ? transactionDetail(selected, isEvidence) : detail && detail !== "none"
      ? panel("Transaction unavailable", "<p>This transaction is outside the selected date or account scope.</p>",
        url("transactions", { filter: activityFilter, detail: "none" })) : ""}
  </div>`;
}

function sourceDetail(id) {
  const { name, source } = accounts[id];
  const retirement = id === "retirement";
  const coverage = day === pendingDay ? "Through 2 Dec 2026 · selected close pending" : "Through 2 Dec 2026";
  const sourceEvents = events.filter(event => event.account === id && event.day <= latestDay);
  const rows = sourceEvents.map(event => `<tr>
    <th scope="row">${link(event.sourceId, url("transactions", { date: event.day, detail: event.id + "-evidence" }, "detail"))}</th>
    <td>${shortDay(event.day)}</td><td>${activityName(event)}</td><td class="number">${local(event.cents, "EUR")}</td></tr>`).join("");
  return panel(retirement ? "Retirement import receipt" : "Brokerage connection details", `
    <p class="detail-context">${name} · Selected close ${dateLabel(day)} · ${currency}</p>
    ${facts([["Activity source", source], ["Opening boundary", dateLabel(openingDay)], ["Activity coverage", coverage],
      ...(retirement ? [["File", "retirement-activity-2026-12-02.csv"], ["Import receipt", "RET-2026-12-02"],
        ["Row outcomes", "1 posted · 0 skipped · 0 errors"]]
        : [["Connection", "Sample broker connection"], ["Access", "Read-only"], ["Sync receipt", "BRK-2026-12-02"]]),
      ["Statement checkpoint", "Holdings and cash match · 2 Dec 2026"],
    ])}
    <h3>${retirement ? "Posted CSV row" : "Booked source events"}</h3>
    ${table(retirement ? "Posted CSV row" : "Booked source events",
      [["Source event"], ["Booked date"], ["Activity"], ["Booked EUR", "number"]], rows, "source-table")}
    <p class="detail-note">${retirement ? "The receipt confirms coverage through 2 December. The account had no booked activity on 2 December."
      : "The sync receipt covers the selected sample history through 2 December."}</p>`, url("accounts"));
}

function accountView() {
  const title = pageHeader("Accounts", `Data coverage for the ${monthDay} close`);
  if (day === openingDay) return title + unavailable();
  const covered = day !== pendingDay;
  const coverageText = covered ? `Through ${dateLabel(day)}` : "Through 2 Dec · pending";
  const rows = scope.map(id => {
    const item = accounts[id];
    const values = review(day, [id]);
    return `<tr class="${detail === id ? "selected" : ""}"><td>
      ${link(`${glyph(item.icon)}<span class="identity-text">${item.name}<span class="ticker stacked narrow-only">${item.source}</span></span>`,
        url("accounts", { detail: id }, "detail"), "identity")}</td>
      <td class="wide-only secondary">${item.source}</td>
      <td class="wide-only"><span class="coverage ${covered ? "positive" : ""}">${covered ? icon("check") : ""}${coverageText}</span></td>
      <td class="number">${values ? money(values.close) : "—"}</td><td class="number">${values ? gain(values.gain) : "—"}</td>
      <td class="end">${icon("chevron")}</td></tr>`;
  }).join("");
  return title + metrics([
    ["Accounts covered", `${covered ? scope.length : 0} of ${scope.length}`, covered ? `Activity through ${dateLabel(day)}` : "Activity through 2 Dec 2026"],
    [`${scope.length > 1 ? "Combined c" : "C"}losing value`, result ? money(result.close) : "Unavailable", scope.length > 1 ? "Across Brokerage and Retirement" : scopeLabel],
    ["Net investment gain", result ? gain(result.gain) : "Unavailable", `For ${dateLabel(day)}`],
  ]) + `<section class="table-section">
    <div class="section-head"><h2>Tracked accounts</h2></div>
    ${table("Tracked accounts", [["Account"], ["Activity source", "wide-only"], ["Activity coverage", "wide-only"], ["Closing value", "number"],
      ["Net investment gain", "number"], ["", "end"]], rows, "accounts")}
  </section>
  <div class="sources">${scope.map(id => {
    const retirement = id === "retirement";
    return `<section><h2>${retirement ? "Retirement import" : "Brokerage connection"}</h2>
      <p>${retirement ? "The latest import covers activity through 2 Dec 2026." :
        covered ? "Activity is available through the selected close." : "The connection has coverage through 2 Dec 2026."}</p>
      ${link(retirement ? "View import receipt" : "View connection details", url("accounts", { detail: id }, "detail"))}</section>`;
  }).join("")}</div>` + (scope.includes(detail) ? sourceDetail(detail) : detail
    ? panel("Account unavailable", "<p>This account is outside the selected scope.</p>", url("accounts")) : "");
}

function footer() {
  return `<footer><span>Illustrative sample data</span>
    <span>${tab === "overview" && result ? `${scope.length} of ${scope.length} accounts covered through ${shortDay(day)} · ${link("View coverage", url("accounts"))}`
      : "Reporting calendar · Europe/Amsterdam"}</span></footer>`;
}

document.querySelector("#brand").href = url("overview");
document.querySelector("#navigation").innerHTML = Object.entries(tabs).map(([view, label]) =>
  `<a href="${url(view)}" ${view === tab ? 'aria-current="page"' : ""}>${label}</a>`).join("");
const main = document.querySelector("#main");
main.innerHTML = ({ overview, holdings, transactions, accounts: accountView })[tab]() + footer();
document.title = `${main.querySelector("h1").textContent} · Nestfolio`;

main.addEventListener("change", event => {
  if (!event.target.matches("select")) return;
  const { name, value } = event.target;
  const changes = { [name]: value };
  if (activityFilter !== "all" && name !== "filter") changes.filter = activityFilter;
  if (assetFilter !== "all" && name !== "asset") changes.asset = assetFilter;
  if (detail && (name === "currency" || name === "asset")) changes.detail = detail;
  location.assign(url(tab, changes));
});

const chartPoints = [...main.querySelectorAll(".chart-point")];
if (chartPoints.length) {
  const points = history(day, scope);
  const readout = main.querySelector("#chart-readout");
  const guide = main.querySelector(".chart-guide");
  function inspect(index) {
    const { day: pointDay, value } = points[index];
    chartPoints.forEach((point, i) => {
      point.setAttribute("aria-pressed", String(i === index));
      point.tabIndex = i === index ? 0 : -1;
    });
    guide.style.cssText = chartPoints[index].style.cssText;
    const open = pointDay !== day && pointDay >= openingDay;
    readout.innerHTML = `${shortDay(pointDay)} close <strong>${money(value)}</strong>${open ? " · " +
      link("View this date", url("overview", { date: pointDay })) : pointDay < openingDay ? " · Chart only" : ""}`;
  }
  chartPoints.forEach((point, index) => {
    point.addEventListener("click", () => inspect(index));
    point.addEventListener("mouseenter", () => inspect(index));
    point.addEventListener("keydown", event => {
      const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: points.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      const next = Math.max(0, Math.min(points.length - 1, target));
      chartPoints[next].focus();
      inspect(next);
    });
  });
}

if (location.hash === "#detail") {
  requestAnimationFrame(() => main.querySelector("#detail")?.focus({ preventScroll: true }));
}
