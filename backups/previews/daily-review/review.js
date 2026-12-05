const byId = id => document.getElementById(id);
const displayMoney = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const precision = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 4 });
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
const date = day => dateFormat.format(new Date(day + "T12:00:00Z"));
const scopeName = scope => accounts[scope]?.name || "All accounts";
const context = ({ day, scope }) => `${date(day)} · ${scopeName(scope)}`;
const money = (cents, signed = false) => cents === null ? "Unavailable"
  : (cents < 0 ? "−" : signed && cents > 0 ? "+" : "") + displayMoney.format(Math.abs(cents) / 100);
const tone = value => value < 0 ? "negative" : value > 0 ? "positive" : "";
const nativeAmount = (value, currency) => value === null ? "Unavailable"
  : new Intl.NumberFormat("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value) + " " + currency;
const keyOf = ({ day, scope, scenario }) => [day, scope, scenario].join("/");
const ranges = ["30D", "90D", "YTD", "1Y", "All"];
const privateStates = ["empty", "private", "revoked", "first"];
const nowOf = scenario => dateBounds(scenario).now;
const selectionStatus = byId("announcement");
const fixturePicker = byId("fixture");
const heldView = byId("holdings-view");
const reviewView = byId("review-view");
const picker = byId("picker");
const detail = byId("detail");

let selection;
let loaded = null;
let phase = "loading";
let requestNumber = 0;
let historyPhase = "ready";
let historyRetry = 0;
let failedReviews = new Set();
let evidenceFailures = new Set();
let range = "30D";
let anchor;
let inspected;
let view = "review";
let listTrigger;
let listScroll = 0;
let detailTrigger;
let detailData;
let pickerTrigger;
let draft;
let calendarMonth;
const accessKey = "nestfolio-daily-review:access-revoked";
function readRevocation() {
  try {
    return sessionStorage.getItem(accessKey) === "true";
  } catch {
    return false;
  }
}
let accessRevoked = readRevocation();
function setRevocation(revoked) {
  accessRevoked = revoked;
  try {
    sessionStorage.setItem(accessKey, String(revoked));
  } catch {
    // The current page still enforces the fixture if browser storage is blocked.
  }
}
let openingLoad = true;

function readSelection() {
  const params = new URLSearchParams(location.search);
  const scenario = Object.hasOwn(fixtures, params.get("state")) ? params.get("state") : "normal";
  const scope = accountIds.includes(params.get("account")) ? params.get("account") : "all";
  const enteredDay = params.get("day");
  const validDay = /^\d{4}-\d{2}-\d{2}$/.test(enteredDay || "")
    && !Number.isNaN(Date.parse(enteredDay)) && new Date(enteredDay).toISOString().slice(0, 10) === enteredDay
    && enteredDay <= nowOf(scenario);
  return { scenario, scope, day: validDay ? enteredDay : dateBounds(scenario).complete };
}

function saveSelection(method) {
  const url = new URL(location.href);
  url.searchParams.set("day", selection.day);
  url.searchParams.set("account", selection.scope);
  if (selection.scenario === "normal") url.searchParams.delete("state");
  else url.searchParams.set("state", selection.scenario);
  history[method]({ range, anchor }, "", url);
}

function switchSelection(patch, reanchor = true) {
  const next = { ...selection, ...patch };
  if (keyOf(next) === keyOf(selection)) return;
  if (next.scenario !== selection.scenario) {
    failedReviews = new Set();
    evidenceFailures = new Set();
    if (privateStates.includes(next.scenario) !== privateStates.includes(selection.scenario)) loaded = null;
  }
  selection = next;
  if (reanchor) anchor = next.day;
  inspected = next.day;
  saveSelection("pushState");
  fetchReview();
}

function fetchReview({ retry = false, focusHeading = false } = {}) {
  const requested = selection;
  const number = ++requestNumber;
  const key = keyOf(requested);
  historyRetry++;
  if (detail.open) detail.close();
  view = "review";
  phase = "loading";
  if (requested.scenario === "revoked" || (privateStates.includes(requested.scenario) && accessRevoked)) {
    loaded = null;
    phase = "revoked";
    detail.replaceChildren();
    detailData = null;
    render();
    selectionStatus.textContent = "Workspace access ended.";
    return;
  }
  if (requested.scenario === "empty") {
    loaded = null;
    phase = "empty";
    render();
    return;
  }

  render();
  selectionStatus.textContent = "Loading review, " + context(requested);
  const lateAccount = requested.scope === "brokerage";
  const delay = requested.scenario === "slow"
    ? openingLoad && requested.scope === "all" ? 1600 : lateAccount ? 1250 : 360
    : lateAccount ? 280 : 100;
  openingLoad = false;

  setTimeout(() => {
    if (number !== requestNumber) return;
    if (requested.scenario === "reviewError" && !retry && !failedReviews.has(key)) {
      failedReviews.add(key);
      phase = "error";
      render();
      selectionStatus.textContent = "Review failed to load, " + context(requested);
      return;
    }
    loaded = { ...resultFor(requested), chartAnchor: anchor, chartRange: range };
    historyPhase = requested.scenario === "historyError" ? "error" : "ready";
    phase = "ready";
    render();
    selectionStatus.textContent = "Review loaded, " + context(requested);
    if (focusHeading) (byId("statement-title") || byId("page-title")).focus({ preventScroll: true });
  }, delay);
}

function button(label, action, value = "", classes = "link") {
  return `<button type="button" class="${classes}" data-action="${action}" data-value="${value}">${label}</button>`;
}

function setView(next, trigger) {
  if (next === "holdings") {
    listTrigger = trigger;
    listScroll = scrollY;
    byId("holding-search").value = "";
    byId("holding-sort").value = "impact";
  }
  view = next;
  render();
  if (next === "review") {
    scrollTo(0, listScroll);
    (document.contains(listTrigger) ? listTrigger : reviewView.querySelector('[data-action="all-holdings"]'))?.focus({ preventScroll: true });
  } else {
    scrollTo(0, 0);
    byId("page-title").focus();
  }
}

function render() {
  const { scenario, day, scope } = selection;
  byId("identity").textContent = privateStates.includes(scenario) ? "Private workspace" : "Read-only sample";
  fixturePicker.value = scenario;
  byId("date-picker").lastElementChild.textContent = date(day);
  byId("accounts-picker").lastElementChild.textContent = scopeName(scope);
  byId("pickers").hidden = phase === "empty" || phase === "revoked";
  byId("holdings-nav").disabled = phase !== "ready" || loaded?.state !== "completed";
  byId("holdings-nav").setAttribute("aria-current", view === "holdings" ? "page" : "false");
  byId("review-nav").setAttribute("aria-current", view === "review" ? "page" : "false");
  byId("page-title").textContent = view === "holdings" ? "Holdings" : "Daily review";
  heldView.hidden = view !== "holdings";
  reviewView.hidden = view !== "review";
  byId("request").innerHTML = phase === "loading"
    ? `<div class="notice">Loading ${context(selection)}</div>`
    : phase === "error" ? `<div class="notice">Couldn’t load ${context(selection)}. ${button("Retry", "retry")}</div>` : "";

  if (view === "holdings") {
    byId("list-context").textContent = context(loaded);
    renderList();
    return;
  }
  // Remove old holdings markup on navigation or loss of workspace access.
  byId("holding-list").replaceChildren();
  if (phase === "empty") {
    reviewView.innerHTML = `<section class="panel"><h2>Add your first account</h2><p class="muted">This private workspace has no tracked accounts.</p><div class="header-actions">
    ${button("Add account", "setup", "", "primary")} ${button("Explore sample", "scenario", "normal")}</div></section>`;
    return;
  }
  if (phase === "revoked") {
    reviewView.innerHTML = `<section class="panel"><h2>Workspace access ended</h2><p class="muted">Sign in again to recover access to your private workspace.</p>${button("Sign in", "signin", "", "primary")} ${button("Explore sample", "scenario", "normal")}</section>`;
    return;
  }
  if (!loaded) {
    reviewView.innerHTML = phase === "loading"
      ? '<div class="review-grid" aria-hidden="true"><div class="panel skeleton"><i></i><i></i></div><div class="panel skeleton"><i></i><i></i></div></div>' : "";
    return;
  }

  const retained = keyOf(selection) !== keyOf(loaded);
  reviewView.innerHTML = `${retained ? `<p class="reference">Previous result · ${context(loaded)}</p>` : ""}
    ${loaded.state !== "completed" ? emptyResult(loaded) : `
      <div class="review-grid">${statement(loaded)}${contributions(loaded)}</div>
      <section class="panel history" aria-labelledby="history-title">${historyContent(loaded)}</section>`}`;
  markInspected();
  if (retained) {
    for (const control of reviewView.querySelectorAll("button, select")) control.disabled = true;
  }
}

function metricMarkup(label, metric, denominator, signed = false, className = "") {
  const amountClass = signed ? tone(metric.value) : className;
  return `<div class="metric"><div class="metric-title">${label}</div>
    <strong class="amount ${amountClass}">${money(metric.value, signed)}</strong>
    ${metric.covered < denominator
      ? `<small class="coverage">${metric.covered ? "Across " : "Supported by "}${metric.covered} of ${denominator} accounts</small>` : ""}
    </div>`;
}

function issueDescription(row) {
  const owner = accounts[row.id].name;
  return {
    stale: `${owner} confirmed through 1 Dec`,
    quote: `${row.affected} closing price missing · ${owner}`,
    fx: `USD/EUR rate missing · ${row.affected}, ${owner}`,
    flows: `External cash flows unverified · ${owner}`,
    opening: `Opening evidence unavailable · ${owner}`,
    history: `Closing evidence missing · ${owner}`,
  }[row.issue];
}

function emptyResult(data) {
  const { complete, days } = dateBounds(data.scenario);
  const states = {
    pending: ["Close pending", `The ${date(data.day)} result is still being prepared.`, button(`View ${date(complete)}`, "apply-day", complete)],
    first: ["Awaiting first data", "This account needs its first connection update or activity import.", button("View account", "source", data.ids[0])],
    early: ["Before tracking began", `The earliest tracked day is ${date(days[0])}.`, button("Choose date", "choose-date")],
  };
  const [title, description, action] = states[data.state];
  return `<section class="panel"><h2 id="statement-title" tabindex="-1">${title}</h2><p class="muted">${description}</p>${action}</section>`;
}

function statement(data) {
  const { ids, close, gain, opening, external, equation, rows } = data;
  const days = dateBounds(data.scenario).days;
  const prior = close.ids.length < ids.length && [...days].reverse()
    .filter(day => day < data.day).map(day => resultFor({ ...data, day })).find(result => result.close?.ids.length === ids.length);
  const issues = rows.filter(row => row.issue).map(row => `<div class="issue">
    <span class="issue-copy">${issueDescription(row)}</span>
    ${row.affected ? button("View evidence", "holding", `${row.affected}:${row.id}`) : button("View source", "source", row.id)}
    ${row.issue === "stale" ? button("Restore Retirement update", "scenario", "normal") : ""}
    </div>`);
  const transferValue = data.scenario === "private" ? 60000 : 30000;
  const flow = data.day === latestDay && [100000, 200000].includes(external.value) ? "Deposit"
    : data.day === firstReviewDay ? ids.length === 2 ? "Internal transfer" : "Transfer across scope" : "";
  return `<section class="panel statement" aria-labelledby="statement-title">
    <h2 id="statement-title" tabindex="-1">Daily statement</h2>
    <div class="headlines">
      ${metricMarkup("Closing portfolio value", { ...close, covered: close.ids.length }, ids.length, false, "close-amount")}
      ${metricMarkup("Net investment gain", { ...gain, covered: gain.ids.length }, ids.length, true)}
    </div>
    ${issues[0] || ""}
    ${issues.length > 1 ? `<details><summary>View all issues (${issues.length})</summary>${issues.slice(1).join("")}</details>` : ""}
    <dl class="terms">
      <div><dt>Opening value</dt><dd>${money(opening.value)}${opening.ids.length && opening.ids.length < ids.length ? `<br><small>${scopeName(opening.ids[0])}</small>` : ""}</dd></div>
      <div><dt>Net external cash flow${flow ? ` <small>· ${flow}</small>` : ""}</dt><dd>${money(external.value, true)}${external.ids.length && external.ids.length < ids.length ? `<br><small>${scopeName(external.ids[0])}</small>` : ""}</dd></div>
    </dl>
    ${equation ? `<details><summary>How the close reconciles${close.ids.length < ids.length ? " · " + scopeName(close.ids[0]) : ""}</summary>
      <p class="equation">${money(opening.value)}${[external, gain].map(term => (term.value < 0 ? " − " : " + ") + money(Math.abs(term.value))).join("")} = ${money(close.value)}</p>
      ${flow === "Deposit" ? `<p class="muted">The ${money(external.value)} deposit increased the balance. Investment gain excludes the deposit.</p>` : ""}
      ${data.day === firstReviewDay ? `<p class="muted">${money(transferValue)} moved from Retirement to Brokerage.</p>` : ""}
      ${rows.some(row => row.interest) ? '<p class="muted">The synthetic accounts accrued cash interest.</p>' : ""}
      </details>` : ""}
    ${prior ? `<div class="prior"><span><small>Earlier complete close · ${date(prior.day)}</small><br>${money(prior.close.value)}</span>${button("View this date", "apply-day", prior.day)}</div>` : ""}
  </section>`;
}

function sortHoldings(groups, sort) {
  const value = row => sort === "value" ? row.value.value : row.gain.value;
  return [...groups].sort((a, b) => {
    const first = value(a), second = value(b);
    const byName = names[a.symbol].name.localeCompare(names[b.symbol].name)
      || names[a.symbol].listing.localeCompare(names[b.symbol].listing);
    if (sort === "name" || first === second) return byName;
    if (first === null) return 1;
    if (second === null) return -1;
    if (sort === "impact") return Math.abs(second) - Math.abs(first) || byName;
    return sort === "loss" ? first - second : second - first;
  });
}

function instrument(symbol) {
  const info = names[symbol];
  return `<span class="instrument">${info.image ? `<img alt="" data-instrument="${symbol}" src="../../docs/design/style-guide/assets/Instruments/${info.image}">` : ""}
      <span>${info.name}<small>${symbol}</small></span></span>`;
}

function contributions(data) {
  const ranked = sortHoldings(data.groups, "impact").filter(row => row.gain.value !== null).slice(0, 3);
  const max = Math.max(1, ...ranked.map(row => Math.abs(row.gain.value)));
  return `<section class="panel contrib" aria-labelledby="contributors-title">
    <div class="section-heading"><h2 id="contributors-title">Holding contributions</h2>
    ${data.groups.length ? button("View all holdings →", "all-holdings") : ""}</div>
    <p class="muted">${data.groups.length ? ranked.length
      ? `Leading contributors by impact${data.gain.ids.length < data.ids.length ? " · Coverage varies by holding" : ""}`
      : "Contribution evidence unavailable for this day" : "No holding contributions for this day"}</p>
    ${ranked.map(row => {
      const { value, covered, count } = row.gain;
      return `<button type="button" class="contribution-row" data-action="holding" data-value="${row.symbol}">
      ${instrument(row.symbol)}<span class="bar" aria-hidden="true"><i class="${tone(value)}" style="--magnitude:${Math.abs(value) / max * 50}%"></i></span>
      <span class="amount ${tone(value)}">${money(value, true)}${covered < count ? `<small class="coverage"> · ${covered} of ${count}</small>` : ""}</span></button>`;
    }).join("")}
  </section>`;
}

function renderList() {
  const search = byId("holding-search").value.trim().toLowerCase();
  const order = byId("holding-sort").value;
  const rows = sortHoldings(loaded.groups, order).filter(({ symbol }) => `${symbol} ${names[symbol].name}`.toLowerCase().includes(search));
  const result = byId("holding-list");
  if (!rows.length) {
    result.innerHTML = search
      ? `<p>No holdings match your search.</p>${button("Clear search", "clear-search")}`
      : `<p>No holdings for ${context(loaded)}.</p>`;
    return;
  }
  const numbers = (metric, signed) => {
    const coverage = metric.value !== null && metric.covered < metric.count ? " · Partial" : "";
    return `<span class="amount ${signed ? tone(metric.value) : ""}">${money(metric.value, signed)}${coverage}</span>`;
  };
  const evidenceNote = (row, metric) => {
    if (row[metric].covered === row[metric].count) return "";
    const affected = loaded.rows.find(source => source.affected === row.symbol
      || (source.issue === "stale" && row.positions.some(position => position.account === source.id)));
    return `<small class="coverage">${affected ? issueDescription(affected) : "Evidence incomplete"}</small>`;
  };
  const nameHeader = button("Instrument ↕", "sort-list", "name");
  const closeHeader = button("Closing value ↕", "sort-list", "value");
  const contributionHeader = button("Daily contribution ↕", "sort-list", order === "gain" ? "loss" : "gain");
  result.innerHTML = `<table class="desktop-list"><thead><tr><th scope="col">${nameHeader}</th><th scope="col" class="num">${closeHeader}</th>
    <th scope="col" class="num">${contributionHeader}</th></tr></thead><tbody>${rows.map(row => `<tr>
      <th scope="row">${button(instrument(row.symbol), "holding", row.symbol)}</th>
      <td class="num">${numbers(row.value, false)}${evidenceNote(row, "value")}</td>
      <td class="num">${numbers(row.gain, true)}${evidenceNote(row, "gain")}</td></tr>`).join("")}</tbody></table>
    <div class="mobile-list">${rows.map(row => button(`${instrument(row.symbol)}${numbers(row.gain, true)}
      <small>Close ${money(row.value.value)} ${evidenceNote(row, "gain")}</small>`, "holding", row.symbol, "")).join("")}</div>`;
}

function historyWindow(data) {
  const end = data.chartAnchor;
  const preset = data.chartRange;
  const { days, now } = dateBounds(data.scenario);
  let start = days[0];
  if (preset === "30D") start = plusDays(end, -29);
  if (preset === "90D") start = plusDays(end, -89);
  if (preset === "YTD") start = end.slice(0, 4) + "-01-01";
  if (preset === "1Y") {
    const year = String(Number(end.slice(0, 4)) - 1);
    const previousAnniversary = year + end.slice(4);
    const normalized = new Date(previousAnniversary).toISOString().slice(0, 10);
    start = end.endsWith("-02-29") ? normalized : plusDays(normalized, 1);
  }
  start = start < days[0] ? days[0] : start;
  const points = [...days, now].filter(day => start <= day && day <= end).map(day => {
    const result = resultFor({ ...data, day });
    const close = result.close || { value: null, ids: [] };
    const issue = result.rows.find(row => row.issue && row.close === null);
    return {
      day, value: close.value, count: close.ids.length, scope: result.ids.length,
      complete: close.ids.length === result.ids.length,
      note: issue ? issueDescription(issue) : result.state === "pending" ? "Close pending" : "",
    };
  });
  return { start, end, points };
}

function historyContent(data) {
  const rangeOptions = ranges.map(period => `<option value="${period}" ${period === data.chartRange ? "selected" : ""}>${period}</option>`).join("");
  const heading = `<div class="section-heading"><h2 id="history-title" tabindex="-1">Closing value history</h2>
    <label>Range <select id="history-range" aria-label="History range">${rangeOptions}</select></label></div>`;
  if (historyPhase === "error") return heading + `<p class="notice">History couldn’t load for ${context(data)}. ${button("Retry history", "retry-history")}</p>`;
  if (historyPhase === "loading") return heading + '<p class="notice" role="status">Reloading history…</p>';
  const { start, end, points } = historyWindow(data);
  const values = points.filter(point => point.complete).map(point => point.value);
  const min = Math.min(...values), max = Math.max(...values);
  let path = "";
  let previousComplete = false;
  const chartButtons = points.map((point, index) => {
    const y = point.complete ? 86 - (max === min ? 36 : 72 * (point.value - min) / (max - min)) : 97;
    const x = 100 * (index + .5) / points.length;
    if (point.complete) path += `${previousComplete ? "L" : "M"}${x},${y} `;
    previousComplete = point.complete;
    return `<button type="button" class="chart-point ${point.complete ? "" : "gap"}" style="--height:${y}%" title="${date(point.day)}"
      data-point="${point.day}" aria-label="Inspect ${date(point.day)}, ${describePoint(point)}" aria-pressed="false"></button>`;
  }).join("");
  const chart = points.length ? `<div class="chart" role="group" aria-label="Inspect closing values by date">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <path class="chart-grid" d="M0 16H100 M0 50H100 M0 86H100"></path><path class="chart-line" d="${path.trim()}"></path>
    </svg><div class="chart-points" style="--points:${points.length}">${chartButtons}</div></div>` : "";
  const axis = points.length ? `<div class="range-date muted"><small>${date(points[0].day)}</small><small>${values.length ? money(max) + " high" : "No complete closes"}</small><small>${date(points.at(-1).day)}</small></div>` : "";
  const dates = points.length ? `${date(start)} – ${date(end)}` : `No tracked dates through ${date(end)}`;
  const currentPoint = points.find(point => point.day === inspected) || points.at(-1);
  return heading + `<p class="muted" id="history-dates">${dates} · ${scopeName(data.scope)}</p>
    ${chart}${axis}
    ${values.length === 0 ? '<p class="muted">There are no comparable complete closes in this window.</p>' : ""}
    ${currentPoint ? `<div id="history-readout" class="history-readout">${pointReadout(currentPoint)}</div>
      <details id="dated-values"><summary>View dated values</summary><ul class="history-list">${points.map(point => `<li>
        ${button(`<span>${date(point.day)}</span><span>${describePoint(point)}</span>`, "inspect", point.day)}
        ${button(`View <span class="visually-hidden">${date(point.day)}</span>`, "chart-day", point.day, "link")}</li>`).join("")}</ul></details>` : ""}`;
}

function describePoint(point) {
  return `${point.value === null ? point.note || "Close unavailable" : money(point.value)}
    ${!point.complete && point.value !== null ? ` · Across ${point.count} of ${point.scope} accounts · ${point.note}` : ""}`.trim();
}

function pointReadout(point) {
  return `<div><strong>${date(point.day)}</strong><br><span>${describePoint(point)}</span></div>
    ${button("View this date", "chart-day", point.day)}`;
}

function inspect(day) {
  if (!loaded || keyOf(loaded) !== keyOf(selection) || historyPhase !== "ready") return;
  const point = historyWindow(loaded).points.find(point => point.day === day);
  if (!point) return;
  inspected = day;
  byId("history-readout").innerHTML = pointReadout(point);
  markInspected();
}

function markInspected() {
  const marked = reviewView.querySelector(`[data-point="${inspected}"]`) || [...reviewView.querySelectorAll("[data-point]")].at(-1);
  for (const point of reviewView.querySelectorAll("[data-point]")) point.setAttribute("aria-pressed", String(point === marked));
}

function retryHistory() {
  if (historyPhase !== "error") return;
  historyPhase = "loading";
  const request = ++historyRetry;
  const section = reviewView.querySelector(".history");
  section.innerHTML = historyContent(loaded);
  setTimeout(() => {
    if (request !== historyRetry) return;
    historyPhase = "ready";
    if (!section.isConnected) return;
    section.innerHTML = historyContent(loaded);
    markInspected();
    byId("history-title").focus({ preventScroll: true });
    selectionStatus.textContent = "History loaded.";
  }, 350);
}

function showPicker(kind, trigger) {
  if (picker.open) picker.close();
  pickerTrigger = trigger;
  picker.className = "picker " + kind;
  if (kind === "date") {
    draft = selection.day;
    calendarMonth = draft.slice(0, 7) + "-01";
    renderCalendar();
  } else {
    picker.innerHTML = `<h2 id="picker-title">Accounts</h2><div class="options">
      ${["all", ...accountIds].map(scope => `<button type="button" data-action="pick-account" data-value="${scope}"
        aria-pressed="${selection.scope === scope}">${scopeName(scope)}
        ${scope === "retirement" && selection.scenario === "stale" && selection.day === latestDay ? " · Confirmed through 1 Dec" : ""}</button>`).join("")}</div>
      ${button("Cancel", "close-picker")}`;
  }
  const rectangle = trigger.getBoundingClientRect();
  const width = kind === "date" ? 350 : 300;
  picker.style.setProperty("--top", Math.max(12, Math.min(rectangle.bottom + 8, innerHeight - (kind === "date" ? 430 : 270))) + "px");
  picker.style.setProperty("--left", Math.max(12, Math.min(rectangle.left, innerWidth - width - 12)) + "px");
  picker.showModal();
  (picker.querySelector('[aria-pressed="true"]') || picker.querySelector("button"))?.focus();
}

function renderCalendar() {
  const { days, now, complete } = dateBounds(selection.scenario);
  const first = new Date(calendarMonth + "T12:00:00Z");
  const monthLabel = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "Europe/Amsterdam" }).format(first);
  const last = new Date(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getDate();
  const before = (first.getUTCDay() + 6) % 7;
  picker.innerHTML = `<h2 id="picker-title">Reporting date</h2>
    <div class="header-actions">
    <button type="button" aria-label="Previous month" data-action="month" data-value="-1">‹</button>
    <strong>${monthLabel}</strong>
    <button type="button" aria-label="Next month" data-action="month" data-value="1" ${calendarMonth >= now.slice(0, 7) + "-01" ? "disabled" : ""}>›</button></div>
    <div class="calendar">
    ${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(day => `<small>${day}</small>`).join("")}
    ${"<span></span>".repeat(before)}
    ${sequence(calendarMonth, last).map(day => `<button type="button" data-action="draft" data-value="${day}" aria-label="${date(day)}"
      class="${days.includes(day) ? "tracked" : ""}" aria-pressed="${day === draft}" ${day > now ? "disabled" : ""}>${Number(day.slice(8))}</button>`).join("")}
    </div>
    <p class="muted">Selected ${date(draft)} · Amsterdam</p>
    ${selection.scenario === "first" ? "" : button(`Latest completed · ${date(complete)}`, "draft", complete)}
    <div class="picker-footer">${button("Apply date", "commit-date", "", "primary")} ${button("Cancel", "close-picker")}</div>`;
}

function updateCalendar(action, value) {
  if (action === "draft") {
    draft = value;
    calendarMonth = value.slice(0, 7) + "-01";
  } else {
    const month = new Date(calendarMonth + "T12:00:00Z");
    month.setUTCMonth(month.getUTCMonth() + Number(value));
    calendarMonth = month.toISOString().slice(0, 10);
  }
  renderCalendar();
  const control = picker.querySelector(`[data-action="${action}"][data-value="${value}"]:not(:disabled)`)
    || picker.querySelector('button[aria-pressed="true"],button[data-action="month"]:not(:disabled)');
  control?.focus();
}

function showHolding(value, trigger) {
  const [symbol, account] = value.split(":");
  const group = loaded.groups.find(row => row.symbol === symbol);
  if (!group) return;
  detailTrigger = trigger;
  detailData = loaded;
  const info = names[symbol];
  detail.innerHTML = `<div class="detail-context">
    ${button("← Back", "close-detail")}
    <h2 id="detail-title">${info.name}</h2><p class="muted">${info.listing}</p><p class="muted">${context(loaded)}</p></div>
    <div class="headlines">
      ${metricMarkup("Daily contribution", group.gain, group.gain.count, true)}
      ${metricMarkup("EUR closing value", group.value, group.value.count, false, "close-amount")}
    </div><section aria-labelledby="breakdown-title"><h3 id="breakdown-title">Account breakdown</h3>
    ${group.positions.map(position => `<article class="account-detail">
      <div class="account-summary"><h3>${accounts[position.account].name}</h3>
      <strong class="amount ${tone(position.gain)}">${money(position.gain, true)}</strong>
      <p class="muted"><span>Closing quantity ${position.quantity === null ? "Unavailable" : precision.format(position.quantity)}</span> · Close ${money(position.value)}</p></div>
      <details class="evidence" data-account="${position.account}" data-symbol="${symbol}">
      <summary>Price and FX evidence</summary><div class="evidence-body"></div></details>
    </article>`).join("")}</section>`;
  detail.showModal();
  if (account) {
    const target = detail.querySelector(`[data-account="${account}"]`);
    target.open = true;
    updateEvidence(target);
    target.querySelector("summary").focus();
  } else detail.querySelector("button").focus();
}

function evidenceFacts(facts) {
  return '<dl class="facts">' + facts.map(([key, value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join("") + "</dl>";
}

function updateEvidence(disclosure, retry = false) {
  const { account, symbol } = disclosure.dataset;
  const section = disclosure.querySelector(".evidence-body");
  if (section.dataset.ready && !retry) return;
  const data = detailData;
  const position = data.groups.find(row => row.symbol === symbol).positions.find(row => row.account === account);
  const key = [keyOf(data), symbol, account].join("/");
  if (!retry && data.scenario === "evidenceError" && !evidenceFailures.has(key)) {
    section.innerHTML = `<div class="notice">Evidence couldn’t load for ${accounts[account].name}. ${button("Retry evidence", "retry-evidence")}</div>`;
    return;
  }
  const quote = observationFor(position, data.day);
  section.dataset.ready = "true";
  if (!quote) {
    section.innerHTML = `<h3 tabindex="-1">Activity evidence</h3><p>Activity confirmed through ${date(firstReviewDay)}. A source update through ${date(data.day)} is needed to verify closing quantity, value and gain.</p>`;
    return;
  }
  const { currency } = quote;
  const listing = names[symbol].listing;
  const quoteValue = quote.price === null ? `Expected closing price unavailable · ${date(data.day)}`
    : `${precision.format(quote.price)} ${currency} per share · ${date(quote.day)}`;
  const fxValue = currency === "EUR" ? "No currency conversion needed" : quote.fx === null
    ? `Expected USD/EUR rate unavailable · ${date(data.day)}` : `1 USD = ${quote.fx.toFixed(4)} EUR · ${date(data.day)}`;
  const native = quote.price === null ? null : position.quantity * quote.price;
  const openingAmount = position.opening ?? (position.value === null ? null : position.value - position.gain);
  const actualOpening = openingAmount === null ? "Unavailable" : money(openingAmount);
  const nativeValue = currency === "EUR" ? money(position.value) : nativeAmount(native, currency);
  const units = position.quantity === null ? "Unavailable" : precision.format(position.quantity);
  section.innerHTML = `<h3 tabindex="-1">Closing evidence</h3>${evidenceFacts([
    ["Reporting day", date(data.day)], ["Listing", listing], ["Closing price", quoteValue],
    ["Price source", quote.closed ? "Sample exchange calendar and regular-session close" : "Sample regular-session market close"],
    ["FX rate", fxValue], ...(currency === "EUR" ? [] : [["FX source", "Sample 16:00 Amsterdam fixing"]]),
    ["Closing quantity", units], ["Native closing value", nativeValue], ["EUR closing value", money(position.value)],
  ])}
  ${quote.closed ? '<p class="coverage">Verified closed session. The last eligible price was carried forward from its observation day.</p>' : ""}
  ${quote.price === null ? '<p class="coverage">The expected price is missing. EUR closing valuation and daily contribution are unavailable.</p>' : ""}
  ${currency === "USD" && quote.fx === null ? '<p class="coverage">Native valuation is available. The missing FX rate prevents EUR closing valuation and daily contribution.</p>' : ""}
  <details><summary>Daily contribution inputs</summary>
  ${evidenceFacts([
    ["Opening boundary", date(quote.previousDay)],
    ["Opening market price", `${precision.format(quote.previousPrice)} ${currency} · ${date(quote.previousDay)}`],
    ...(currency === "EUR" ? [] : [["Opening FX", `1 USD = ${quote.previousFx.toFixed(4)} EUR · ${date(quote.previousDay)}`]]),
    ["EUR opening value", actualOpening],
    ["Activity", quote.sale ? "Confirmed sale of 1 share for €720.00 during the reporting day" : "No holding activity in this fixture"],
    ["Daily contribution", money(position.gain, true)],
  ])}</details>`;
}

function retryEvidence(disclosure) {
  const section = disclosure.querySelector(".evidence-body");
  const { account, symbol } = disclosure.dataset;
  const key = [keyOf(detailData), symbol, account].join("/");
  section.innerHTML = '<p class="notice" role="status">Reloading evidence…</p>';
  setTimeout(() => {
    if (!detail.open || !section.isConnected) return;
    evidenceFailures.add(key);
    updateEvidence(disclosure, true);
    section.querySelector("h3").focus({ preventScroll: true });
  }, 350);
}

function showSource(account, trigger) {
  const data = loaded;
  detailTrigger = trigger;
  const source = accounts[account];
  const issue = data.rows.find(row => row.id === account)?.issue;
  const facts = [["Account", source.name], ["Source", source.source], ["Reporting boundary", date(data.day) + " · Europe/Amsterdam"]];
  if (issue === "stale") {
    facts.push(["Activity confirmed through", date(firstReviewDay)], ["Last successful import", date(latestDay) + " at 07:40 Amsterdam"],
      ["Required input", "Activity coverage through the reporting boundary, including confirmation of days with no activity"]);
  } else if (issue === "flows") {
    facts.push(["Required input", "Confirm which cash movements crossed the selected portfolio scope. Closing value is supported."]);
  } else {
    const explanation = data.state === "first" ? "Connect the account or import starting holdings, cash and subsequent activity."
      : "The fixture lacks a comparable opening or closing observation.";
    facts.push(["Required input", explanation]);
  }
  showSimpleDetail(source.name + " source evidence", context(data),
    evidenceFacts(facts) + (data.state === "first" ? button(source.source === "CSV import" ? "Open import" : "Open connection", "source-setup", account, "primary") : ""));
}

function showSimpleDetail(title, subtitle, body) {
  detail.innerHTML = `${button("← Back", "close-detail")}<h2 id="detail-title">${title}</h2><p class="muted detail-context">${subtitle}</p><section>${body}</section>`;
  if (!detail.open) detail.showModal();
  detail.querySelector("button").focus();
}

function chooseScenario(scenario) {
  if (scenario === "revoked") setRevocation(true);
  const newCalendar = (scenario === "year") !== (selection.scenario === "year");
  const reset = newCalendar || ["empty", "first", "revoked"].includes(selection.scenario);
  const day = reset ? dateBounds(scenario).complete : selection.day;
  const scope = scenario === "first" ? "brokerage" : reset ? "all" : selection.scope;
  switchSelection({ scenario, day, scope }, reset);
}

document.addEventListener("click", event => {
  const trigger = event.target.closest("button");
  if (!trigger || trigger.disabled) return;
  const { action, value, point } = trigger.dataset;
  if (point) inspect(point);
  switch (action) {
    case "all-holdings": setView("holdings", trigger); break;
    case "back-review": setView("review"); break;
    case "holding": showHolding(value, trigger); break;
    case "source": showSource(value, trigger); break;
    case "close-detail": detail.close(); break;
    case "close-picker": picker.close(); break;
    case "choose-date": showPicker("date", trigger); break;
    case "pick-account":
      picker.close();
      switchSelection({ scope: value });
      break;
    case "month":
    case "draft": updateCalendar(action, value); break;
    case "commit-date":
      picker.close();
      switchSelection({ day: draft });
      break;
    case "apply-day":
    case "chart-day":
      if (value !== selection.day) {
        byId("date-picker").focus({ preventScroll: true });
        switchSelection({ day: value }, action !== "chart-day");
      }
      break;
    case "inspect": inspect(value); break;
    case "scenario": chooseScenario(value); break;
    case "retry":
      fetchReview({ retry: true, focusHeading: true });
      break;
    case "retry-history": retryHistory(); break;
    case "retry-evidence": retryEvidence(trigger.closest("details")); break;
    case "clear-search":
      byId("holding-search").value = "";
      renderList();
      byId("holding-search").focus();
      break;
    case "sort-list":
      byId("holding-sort").value = value;
      renderList();
      byId("holding-sort").focus({ preventScroll: true });
      break;
    case "setup":
      detailTrigger = trigger;
      showSimpleDetail("Add account", "Private workspace", '<p>Choose a read-only broker connection or import account activity from CSV.</p>');
      break;
    case "source-setup": {
      const account = accounts[value];
      showSimpleDetail(account.source, account.name, "<p>This fixture represents the entry point for establishing initial account coverage.</p>");
      break;
    }
    case "signin":
      setRevocation(false);
      chooseScenario("private");
      break;
  }
});

document.addEventListener("focusin", event => {
  const { point } = event.target.dataset;
  if (point) inspect(point);
});
document.addEventListener("pointerover", event => {
  if (event.pointerType === "mouse" && event.target.dataset.point) inspect(event.target.dataset.point);
});

picker.addEventListener("close", () => {
  pickerTrigger?.focus({ preventScroll: true });
});
detail.addEventListener("close", () => {
  if (detail.open) return;
  detail.replaceChildren();
  detailData = null;
  if (document.contains(detailTrigger)) detailTrigger.focus({ preventScroll: true });
});
detail.addEventListener("toggle", event => {
  if (event.target.matches("details.evidence[open]")) updateEvidence(event.target);
}, true);
byId("accounts-picker").onclick = event => showPicker("accounts", event.currentTarget);
byId("date-picker").onclick = event => showPicker("date", event.currentTarget);
byId("review-nav").onclick = () => { if (view === "holdings") setView("review"); };
byId("holdings-nav").onclick = event => { if (view !== "holdings") setView("holdings", event.currentTarget); };
byId("holding-search").oninput = renderList;
byId("holding-sort").onchange = renderList;
fixturePicker.innerHTML = Object.entries(fixtures).map(([id, label]) => `<option value="${id}">${label}</option>`).join("");
fixturePicker.onchange = event => chooseScenario(event.target.value);

reviewView.addEventListener("change", event => {
  if (event.target.id !== "history-range") return;
  range = event.target.value;
  anchor = selection.day;
  inspected = anchor;
  loaded.chartRange = range;
  loaded.chartAnchor = anchor;
  saveSelection("replaceState");
  const section = event.target.closest("section");
  section.innerHTML = historyContent(loaded);
  markInspected();
  byId("history-range").focus({ preventScroll: true });
});

function enterSelection() {
  selection = readSelection();
  range = ranges.includes(history.state?.range) ? history.state.range : "30D";
  anchor = history.state?.anchor || selection.day;
  inspected = selection.day;
  if (selection.scenario === "revoked") setRevocation(true);
  if (loaded && privateStates.includes(loaded.scenario) !== privateStates.includes(selection.scenario)) loaded = null;
  if (picker.open) picker.close();
  fetchReview();
}
addEventListener("popstate", enterSelection);
enterSelection();
