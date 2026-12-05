// PROTOTYPE · Daily Review v2. Depends on globals from ../daily-review/fixtures.js
// (resultFor, observationFor, dateBounds, plusDays, sequence, names, accounts, accountIds, fixtures, events, treatment).
(() => {
"use strict";

/* ── Utilities ─────────────────────────────────────────── */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ASSET_DATA = window.NESTFOLIO_ASSET_DATA || {};
const asset = file => ASSET_DATA[file] || "../../docs/design/style-guide/assets/Instruments/" + file;
const store = {
  get(k) { try { return localStorage.getItem("nestfolio-v2:" + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("nestfolio-v2:" + k, v); } catch { /* storage blocked */ } },
};
const session = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* storage blocked */ } },
};

const fmtEUR = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const fmtCompact = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", notation: "compact", maximumFractionDigits: 1 });
const fmtPct = new Intl.NumberFormat("en-IE", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtQty = new Intl.NumberFormat("en-IE", { maximumFractionDigits: 5 });
const fmt2 = new Intl.NumberFormat("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtNative = new Intl.NumberFormat("en-IE", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const dateFmt = opts => { const f = new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }); return d => f.format(new Date(d + "T12:00:00Z")); };
const fullDate = dateFmt({ weekday: "short", day: "numeric", month: "short", year: "numeric" });
const shortDate = dateFmt({ weekday: "short", day: "numeric", month: "short" });
const dm = dateFmt({ day: "numeric", month: "short" });
const evidenceDate = dateFmt({ day: "numeric", month: "short", year: "numeric" });
const weekday = dateFmt({ weekday: "long" });
const monthTitle = dateFmt({ month: "long", year: "numeric" });

const tone = v => v > 0 ? "pos" : v < 0 ? "neg" : "";
const pct = v => v === null || v === undefined || !isFinite(v) ? "—" : (v > 0 ? "+" : v < 0 ? "−" : "") + fmtPct.format(Math.abs(v));

function money(c, { signed = false, mask = true } = {}) {
  if (c === null || c === undefined) return "—";
  const sign = c < 0 ? "−" : signed && c > 0 ? "+" : "";
  if (S.hidden && mask) return (signed ? sign : "") + "€•••••";
  return sign + fmtEUR.format(Math.abs(c) / 100);
}
function bigMoney(c) {
  if (S.hidden) return '<span class="mask">€•••••</span>';
  const s = fmtEUR.format(Math.abs(c) / 100);
  const i = s.lastIndexOf(".");
  return (c < 0 ? "−" : "") + esc(s.slice(0, i)) + `<span class="cents">${s.slice(i)}</span>`;
}
const compact = c => S.hidden ? "•••" : fmtCompact.format(c / 100);

const ICON = {
  warn: '<svg viewBox="0 0 20 20"><path d="M10 3.2 2.6 16.4h14.8L10 3.2Z"/><path d="M10 8.2v3.6M10 14.1v.1"/></svg>',
  info: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.4"/><path d="M10 9.2v4.6M10 6.4v.1"/></svg>',
  clock: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="7.4"/><path d="M10 5.8V10l2.8 1.8"/></svg>',
  link: '<svg viewBox="0 0 20 20"><path d="M8.5 11.5a3.5 3.5 0 0 0 5 0l2.3-2.3a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M11.5 8.5a3.5 3.5 0 0 0-5 0l-2.3 2.3a3.5 3.5 0 0 0 5 5l1-1"/></svg>',
  file: '<svg viewBox="0 0 20 20"><path d="M5.5 2.8h6l3.5 3.5v10.9H5.5z"/><path d="M11.5 2.8v3.5H15M8 10.5h4.5M8 13.5h4.5"/></svg>',
  plus: '<svg viewBox="0 0 20 20"><path d="M10 4.5v11M4.5 10h11"/></svg>',
  lock: '<svg viewBox="0 0 20 20"><rect x="4" y="8.8" width="12" height="8.4" rx="2"/><path d="M6.8 8.8V6.5a3.2 3.2 0 0 1 6.4 0v2.3"/></svg>',
  hourglass: '<svg viewBox="0 0 20 20"><path d="M5.5 2.8h9M5.5 17.2h9M6.5 2.8c0 4 7 4.2 7 7.2s-7 3.2-7 7.2M13.5 2.8c0 4-7 4.2-7 7.2s7 3.2 7 7.2"/></svg>',
  cloud: '<svg viewBox="0 0 20 20"><path d="M6 15.5h8.5a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 5.3 9.6 3 3 0 0 0 6 15.5Z"/><path d="M10 9.5v3M10 14.6v.1"/></svg>',
  close: '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg>',
  back: '<svg viewBox="0 0 20 20"><path d="M12.5 5 7.5 10l5 5"/></svg>',
  search: '<svg viewBox="0 0 20 20"><circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.6 3.6"/></svg>',
  arrow: '<svg viewBox="0 0 20 20"><path d="M4.5 10h11M11 5.5 15.5 10 11 14.5"/></svg>',
  sort: '<svg class="arr" viewBox="0 0 10 14" fill="currentColor"><path d="M5 1 9 6H1zM5 13 1 8h8z" opacity=".9"/></svg>',
  down: '<svg class="arr" viewBox="0 0 10 14" fill="currentColor"><path d="M5 12 9 6H1z"/></svg>',
  up: '<svg class="arr" viewBox="0 0 10 14" fill="currentColor"><path d="M5 2 9 8H1z"/></svg>',
};

/* ── State ─────────────────────────────────────────────── */
const privateStates = ["empty", "private", "revoked", "first"];
const defaultScenario = "portfolio";
const revokeKey = "nestfolio-daily-review:access-revoked";
const ranges = ["1W", "1M", "3M", "YTD", "All"];
const S = {
  day: null, scope: "all", scenario: defaultScenario,
  phase: "loading", data: null, view: "review",
  range: "1M", mode: "value", cursor: null,
  hidden: store.get("hidden") === "1",
  collapsed: store.get("collapsed") === "1",
  revoked: session.get(revokeKey) === "true",
  req: 0, failed: new Set(), evFailed: new Set(), historyPhase: "ready",
  search: "", sort: { key: "impact", dir: "desc" },
  firstLoad: true,
};
const keyOf = s => [s.requested || s.day, s.scope, s.scenario].join("/");
const bounds = () => dateBounds(S.scenario);
const scopeName = scope => scope === "all" ? "All accounts" : accounts[scope].name;
const listNames = ids => ids.map(id => accounts[id].name).join(" and ");
const live = msg => { $("#live").textContent = ""; requestAnimationFrame(() => { $("#live").textContent = msg; }); };

function setRevoked(v) { S.revoked = v; session.set(revokeKey, String(v)); }

/* ── URL ───────────────────────────────────────────────── */
function readURL() {
  const p = new URLSearchParams(location.search);
  const scenario = Object.hasOwn(fixtures, p.get("state")) ? p.get("state") : defaultScenario;
  const scope = accountIds.includes(p.get("account")) ? p.get("account") : "all";
  const d = p.get("day") || "";
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d))
    && new Date(d).toISOString().slice(0, 10) === d && d <= dateBounds(scenario).now;
  const view = p.get("view") === "holdings" ? "holdings" : "review";
  const hierarchy = p.get("hierarchy") ?? document.documentElement.dataset.hierarchy;
  return { gainFirst: hierarchy === "gain", scenario, scope, day: valid ? d : dateBounds(scenario).complete, view };
}
function writeURL(method = "pushState") {
  const u = new URL(location.href);
  u.searchParams.set("day", S.day);
  u.searchParams.set("account", S.scope);
  if (S.scenario === defaultScenario) u.searchParams.delete("state"); else u.searchParams.set("state", S.scenario);
  if (S.view === "holdings") u.searchParams.set("view", "holdings"); else u.searchParams.delete("view");
  history[method]({ range: S.range, mode: S.mode }, "", u);
}

/* ── Model ─────────────────────────────────────────────── */
function lastKnown(sel, id) {
  const { days } = dateBounds(sel.scenario);
  for (let d = plusDays(sel.day, -1); d >= days[0]; d = plusDays(d, -1)) {
    const r = resultFor({ ...sel, scope: id, day: d });
    if (r.state === "completed" && r.close.value !== null) return { day: d, value: r.close.value };
  }
  return null;
}

function issueOf(group, rows) {
  const row = rows.find(r => r.affected === group.symbol)
    || rows.find(r => r.issue === "stale" && group.positions.some(p => p.account === r.id));
  return row ? { stale: "Source behind", quote: "Price missing", fx: "FX rate missing" }[row.issue] || "Incomplete" : "Incomplete";
}

function enrich(group, sel, rows) {
  const info = names[group.symbol];
  const pos = group.positions.find(p => p.value !== null) || group.positions[0];
  let obs = null;
  try { obs = observationFor(pos, sel.day); } catch { obs = null; }
  const priceChg = obs && obs.price !== null && obs.previousPrice ? (obs.price - obs.previousPrice) / obs.previousPrice : null;
  const accts = [...new Set(group.positions.map(p => accounts[p.account].name))];
  return {
    ...group, info, obs, priceChg, accts,
    problem: group.gain.value === null ? issueOf(group, rows) : group.gain.covered < group.gain.count ? "Partial" : null,
  };
}

function build(sel) {
  const pending = resultFor(sel);
  if (pending.state === "pending") {
    const latest = build({ ...sel, day: dateBounds(sel.scenario).complete });
    return { ...latest, requested: sel.day };
  }
  const r = pending;
  const m = { ...sel, r, state: r.state, ids: r.ids };
  if (r.state !== "completed") return m;
  const rows = r.rows;
  const full = rows.filter(x => [x.close, x.gain, x.opening, x.external].every(v => v !== null && v !== undefined));
  const sum = k => full.reduce((a, x) => a + x[k], 0);
  m.basis = full.map(x => x.id);
  m.bridge = full.length ? { opening: sum("opening"), external: sum("external"), gain: sum("gain"), close: sum("close") } : null;
  m.pct = m.bridge?.opening > 0 && m.basis.join() === r.gain.ids.join() ? r.gain.value / m.bridge.opening : null;
  m.close = r.close;
  m.gain = r.gain;
  m.partial = r.close.ids.length > 0 && r.close.ids.length < r.ids.length;
  m.excluded = r.ids.filter(id => !r.close.ids.includes(id)).map(id => ({ id, last: lastKnown(sel, id), row: rows.find(x => x.id === id) }));
  m.issues = rows.filter(x => x.issue);
  m.interest = rows.some(x => r.gain.ids.includes(x.id) && x.interest);
  const synthetic = ["cash", "year"].includes(sel.scenario);
  const factor = sel.scenario === "private" ? 2 : 1;
  m.events = synthetic ? [] : events.filter(e => e.day === sel.day && m.basis.includes(e.account))
    .map(e => ({ ...e, cents: e.cents * factor, internal: treatment(e, m.basis) === "Internal transfer" }));
  m.movers = r.groups.map(g => enrich(g, sel, rows)).sort(byImpact);
  // The fixture supports all accounts or one account. A partial gain uses the covered account.
  m.gainScope = r.gain.ids.length === r.ids.length ? sel.scope : r.gain.ids[0];
  m.drivers = !m.gainScope ? [] : m.gainScope === sel.scope ? m.movers
    : resultFor({ ...sel, scope: m.gainScope }).groups.map(g => enrich(g, sel, rows)).sort(byImpact);
  m.valued = m.movers.reduce((a, g) => a + (g.value.value || 0), 0);
  return m;
}
function byImpact(a, b) {
  const x = a.gain.value, y = b.gain.value;
  if (x === null && y === null) return a.info.name.localeCompare(b.info.name);
  if (x === null) return 1;
  if (y === null) return -1;
  return Math.abs(y) - Math.abs(x) || a.info.name.localeCompare(b.info.name);
}

function flowLabel(m) {
  const ext = m.events.filter(e => !e.internal);
  const v = m.bridge.external;
  if (ext.length === 1) {
    const e = ext[0];
    if (e.kind === "Transfer") return e.cents < 0 ? "Transfer out" : "Transfer in";
    return e.kind;
  }
  return v > 0 ? "Money in" : v < 0 ? "Money out" : "Money in / out";
}

/* ── Loading ───────────────────────────────────────────── */
function load({ retry = false, focus = false } = {}) {
  const sel = { day: S.day, scope: S.scope, scenario: S.scenario };
  const n = ++S.req;
  const key = keyOf(sel);
  closeDialogs();
  if (sel.scenario === "revoked" || (privateStates.includes(sel.scenario) && S.revoked)) {
    S.data = null; S.phase = "revoked"; render(); live("Workspace access ended."); return;
  }
  if (sel.scenario === "empty") { S.data = null; S.phase = "empty"; render(); return; }
  S.phase = "loading";
  render();
  live("Loading " + fullDate(sel.day) + ", " + scopeName(sel.scope));
  const late = sel.scope === "brokerage";
  const delay = sel.scenario === "slow" ? (S.firstLoad && sel.scope === "all" ? 1600 : late ? 1250 : 360) : late ? 260 : 140;
  S.firstLoad = false;
  setTimeout(() => {
    if (n !== S.req) return;
    if (sel.scenario === "reviewError" && !retry && !S.failed.has(key)) {
      S.failed.add(key); S.phase = "error"; render(); live("Review failed to load."); return;
    }
    S.data = build(sel);
    S.historyPhase = sel.scenario === "historyError" ? "error" : "ready";
    S.phase = "ready";
    S.cursor = sel.day;
    render();
    live(`Review loaded: ${fullDate(sel.day)}, ${scopeName(sel.scope)}.`);
    if (focus) $("#hero-title")?.focus({ preventScroll: true });
  }, delay);
}

function go(patch, { push = true } = {}) {
  const next = { day: S.day, scope: S.scope, scenario: S.scenario, ...patch };
  if (keyOf(next) === keyOf(S)) return;
  if (next.scenario !== S.scenario) {
    S.failed = new Set(); S.evFailed = new Set();
    if (privateStates.includes(next.scenario) !== privateStates.includes(S.scenario)) S.data = null;
  }
  Object.assign(S, next);
  if (push) writeURL();
  load();
}

function chooseScenario(scenario) {
  if (scenario === "revoked") setRevoked(true);
  const newCal = (scenario === "year") !== (S.scenario === "year");
  const reset = newCal || ["empty", "first", "revoked"].includes(S.scenario);
  const day = reset ? dateBounds(scenario).complete : S.day;
  const scope = scenario === "first" ? "brokerage" : reset ? "all" : S.scope;
  if (S.view === "holdings" && ["empty", "first", "revoked"].includes(scenario)) S.view = "review";
  go({ scenario, day, scope });
}

function stepDay(delta) {
  const { days, now } = bounds();
  const d = plusDays(S.day, delta);
  if (d < days[0] && delta < 0) return;
  if (d > now) return;
  go({ day: d });
}

/* ── Render: chrome ────────────────────────────────────── */
function renderChrome() {
  const { days, now, complete } = bounds();
  const ready = S.phase === "ready" && S.data?.state === "completed";
  document.body.classList.toggle("private", S.hidden);
  document.body.classList.toggle("collapsed", S.collapsed);
  document.body.classList.toggle("gain-first", S.gainFirst);
  const workspace = privateStates.includes(S.scenario) ? "Private workspace" : "Sample workspace";
  $("#identity").textContent = workspace;
  $("#compact-identity").textContent = workspace;
  $("#date-label").innerHTML = `<span class="d-long">${fullDate(S.day)}</span><span class="d-short">${shortDate(S.day)}</span>`;
  $("#prev-day").disabled = S.day <= days[0];
  $("#next-day").disabled = S.day >= now;
  $("#latest-btn").disabled = S.day === complete;
  $("#privacy").setAttribute("aria-pressed", String(S.hidden));
  $("#privacy").setAttribute("aria-label", S.hidden ? "Show balances" : "Hide balances");
  $("#rail-toggle").setAttribute("aria-expanded", String(!S.collapsed));
  $("#rail-toggle").setAttribute("aria-label", S.collapsed ? "Expand sidebar" : "Collapse sidebar");
  $("#rail-toggle").dataset.tip = S.collapsed ? "Expand" : "Collapse";
  $("#controls").hidden = S.phase === "empty" || S.phase === "revoked";
  $("#progress").classList.toggle("on", S.phase === "loading");
  $("#page-title").textContent = S.view === "holdings" ? "Holdings" : "Daily review";
  document.title = (S.view === "holdings" ? "Holdings" : "Daily review") + " · " + shortDate(S.day) + " · Nestfolio";
  for (const b of $$("[data-nav]")) {
    const on = b.dataset.nav === S.view;
    b.setAttribute("aria-current", on ? "page" : "false");
    if (b.dataset.nav === "holdings") b.disabled = !ready && S.view !== "holdings";
  }
  // Scope segmented control with per-account status dots
  const status = scopeStatus();
  const scope = $("#scope");
  const restoreScopeFocus = scope.contains(document.activeElement);
  scope.innerHTML = ["all", ...accountIds].map(id => {
    const st = status[id];
    return `<button role="radio" aria-checked="${S.scope === id}" tabindex="${S.scope === id ? 0 : -1}" data-scope="${id}">
      ${st !== null ? `<span class="dot ${st}" aria-hidden="true"></span>` : ""}${scopeName(id)}${st === "warn" ? '<span class="sr-only"> (needs attention)</span>' : ""}</button>`;
  }).join("");
  if (restoreScopeFocus) $('[aria-checked="true"]', scope)?.focus({ preventScroll: true });
  $("#scope-button").textContent = scopeName(S.scope);
  $("#scope-button").setAttribute("aria-label", `Accounts: ${scopeName(S.scope)}`);
  // Rail sources widget
  $("#sync").innerHTML = `<div class="sync-title">Sources</div>` + accountIds.map(id => {
    const { st: raw, row } = accountStatus(id);
    const st = raw || "";
    const text = st === "warn" ? shortIssue(row) : st === "idle" ? "—" : "Up to date";
    return `<div class="sync-row"><span class="dot ${st}"></span><span>${accounts[id].name}</span><span>${text}</span></div>`;
  }).join("");
  $("#dev-current").textContent = fixtures[S.scenario];
  $("#dev-pill").setAttribute("aria-label", "Prototype scenario: " + fixtures[S.scenario]);
  $("#dev-pill").title = "Prototype scenario: " + fixtures[S.scenario];
  $("#dev-menu").innerHTML = devGroups.map(([title, ids]) => `<h3>${title}</h3>` + ids.map(id =>
    `<button role="menuitemradio" aria-checked="${S.scenario === id}" data-scenario="${id}">${fixtures[id]}</button>`).join("")).join("");
}

function accountStatus(id) {
  if (!S.data || S.data.state !== "completed") return { st: "idle", row: null };
  const r = resultFor({ day: S.data.day, scope: id, scenario: S.data.scenario });
  const row = r.rows?.[0] || null;
  return { st: row && warnIssue(row.issue) ? "warn" : "", row };
}
function scopeStatus() {
  const out = { all: null };
  for (const id of accountIds) out[id] = accountStatus(id).st;
  return out;
}
const warnIssue = issue => issue && issue !== "opening";
function shortIssue(row) {
  return { stale: "Behind", quote: "Price missing", fx: "FX missing", flows: "Unconfirmed", history: "No close", opening: "No opening" }[row?.issue] || "Check";
}

const devGroups = [
  ["Healthy days", [defaultScenario, "normal", "private", "evidence", "cash", "year"]],
  ["Data quality", ["stale", "quote", "fx", "flows", "pending"]],
  ["Lifecycle", ["empty", "first", "revoked"]],
  ["Network", ["slow", "reviewError", "historyError", "evidenceError"]],
];

/* ── Render: main ──────────────────────────────────────── */
const showingPriorSelection = () => !!S.data && keyOf(S.data) !== keyOf(S);

function render() {
  renderChrome();
  renderResults();
  const prior = showingPriorSelection();
  const status = $("#selection-status");
  const loadingPrior = S.phase === "loading" && prior;
  const failedWithPrior = S.phase === "error" && S.data;
  status.hidden = !loadingPrior && !failedWithPrior;
  if (!status.hidden) {
    const request = `${fullDate(S.day)} · ${scopeName(S.scope)}`;
    const shown = `${fullDate(S.data.day)} · ${scopeName(S.data.scope)}`;
    status.innerHTML = S.phase === "error"
      ? `<span><strong>Couldn’t load ${request}.</strong> Showing ${shown}.</span><button class="btn sm" data-act="retry">Retry</button>`
      : `<span><strong>Loading ${request}.</strong> Showing ${shown}.</span>`;
  }
  if (prior) {
    for (const control of $$("#review button, #holdings button, #holdings input, #holdings select")) control.disabled = true;
    $("#chart")?.setAttribute("tabindex", "-1");
  }
}

function renderResults() {
  const review = $("#review"), holdings = $("#holdings");
  review.hidden = S.view !== "review";
  holdings.hidden = S.view !== "holdings";
  const busy = String(S.phase === "loading");
  review.setAttribute("aria-busy", busy);
  holdings.setAttribute("aria-busy", busy);
  if (!S.data) { review.hidden = false; holdings.hidden = true; holdings.replaceChildren(); }

  if (S.phase === "empty") return void (review.innerHTML = stateCard("plus", "Add your first account",
    "Connect a broker read-only or import a CSV. Nestfolio reconciles every day so deposits never get mistaken for returns.",
    `<button class="btn primary" data-act="setup">${ICON.link} Connect a broker</button><button class="btn" data-act="setup">${ICON.file} Import CSV</button><button class="btn ghost" data-scenario="${defaultScenario}">Explore the sample</button>`));
  if (S.phase === "revoked") return void (review.innerHTML = stateCard("lock", "Your session ended",
    "Sign in again to get back to your private workspace. Nothing on this device shows your balances until you do.",
    `<button class="btn primary" data-act="signin">Sign in</button><button class="btn ghost" data-scenario="${defaultScenario}">Explore the sample</button>`, "warn"));
  if (S.phase === "error" && !S.data) return void (review.innerHTML = stateCard("cloud", `Couldn't load ${shortDate(S.day)}`,
    "The review service didn't respond. Your data is safe; this is a connection problem.",
    `<button class="btn primary" data-act="retry">Try again</button>`, "warn"));
  if (!S.data) return void (review.innerHTML = skeleton());
  const m = S.data;
  if (S.view === "holdings") { if (m.state === "completed") { renderHoldings(); return; } S.view = "review"; return render(); }
  holdings.replaceChildren();
  if (m.state !== "completed") { review.innerHTML = notReady(m); return; }
  const pendingBanner = m.requested ? `<div class="banner" role="status"><span>${ICON.hourglass.replace("<svg", '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"')}
    <strong>${shortDate(m.requested)} hasn't closed yet.</strong> <span class="muted">Showing ${shortDate(m.day)}, the latest verified close. Nestfolio publishes a day once every price and FX rate is in.</span></span></div>` : "";
  const exceptionFirst = S.gainFirst && m.issues.some(i => warnIssue(i.issue));
  review.innerHTML = pendingBanner + `<div class="grid review-grid${exceptionFirst ? " with-exception" : ""}">
    <div class="stack">${hero(m)}${attention(m)}${S.gainFirst ? "" : bridge(m)}</div>
    <div class="stack">${movers(m)}${accountsCard(m)}</div>
  </div><div class="full">${historyCard(m)}</div>`;
  mountChart();
}

function stateCard(icon, title, body, actions, kind = "") {
  return `<section class="card state"><div class="state-icon ${kind}">${ICON[icon]}</div>
    <h2 id="hero-title" tabindex="-1">${title}</h2><p>${body}</p><div class="row">${actions}</div></section>`;
}

function skeleton() {
  const bar = (w, h = 14, mt = 10) => `<div class="sk" style="width:${w};height:${h}px;margin-top:${mt}px"></div>`;
  return `<div class="grid" aria-hidden="true">
    <div class="stack"><div class="card hero">${bar("30%", 12, 0)}${bar("80%", 18, 18)}${bar("60%", 18)}${bar("45%", 52, 26)}</div>
    <div class="card">${bar("25%", 12, 0)}${bar("100%", 40, 18)}${bar("100%", 10, 18)}</div>
    <div class="card">${bar("25%", 12, 0)}${bar("100%", 220, 18)}</div></div>
    <div class="stack"><div class="card">${bar("40%", 12, 0)}${[1, 2, 3, 4].map(() => bar("100%", 36, 16)).join("")}</div></div></div>`;
}

function notReady(m) {
  const { complete, days } = dateBounds(m.scenario);
  if (m.state === "pending") return stateCard("hourglass", `${shortDate(m.day)} is still closing`,
    "Nestfolio publishes a day once every closing price and FX rate for it is in, so the numbers you see never change after the fact.",
    `<button class="btn primary" data-day="${complete}">View ${shortDate(complete)}</button>`);
  if (m.state === "first") return stateCard("clock", "Waiting for first data",
    `${scopeName(m.scope)} is connected. Its first update or activity import will appear here, usually within a few minutes.`,
    `<button class="btn primary" data-source="${m.ids[0]}">Check connection</button>`);
  return stateCard("clock", "Before tracking began",
    `Nestfolio started tracking on ${fullDate(days[0])}. Pick a later day to see a review.`,
    `<button class="btn primary" data-day="${days[0]}">View ${shortDate(days[0])}</button><button class="btn" data-act="calendar">Choose a date</button>`);
}

/* ── Hero ──────────────────────────────────────────────── */
function storyHTML(m) {
  // The figures above already say how much and how much in %. The sentence explains why.
  const b = m.bridge;
  const wd = weekday(m.day);
  if (m.gain.value === null) {
    if (m.issues.some(i => i.issue === "flows")) return `The closing value is verified. Performance for ${wd} is on hold until today's cash movements are confirmed.`;
    if (m.close.value === null) return `There’s no verified close for ${wd}. Check the affected accounts below.`;
    return `There's no verified close the day before to compare against, so ${wd}'s gain can't be measured. Daily gain starts once two consecutive closes are recorded.`;
  }
  const ranked = m.drivers.filter(g => g.gain.value);
  const gain = m.gain.value;
  const amt = v => `<span class="${tone(v)}">${money(v, { signed: true })}</span>`;
  let s = "";
  if (m.interest) s = gain ? `All of ${wd}'s gain came from cash interest.` : "";
  else if (!ranked.length) s = gain === 0 ? `There was no investment gain or loss on ${wd}.` : "";
  else if (gain === 0) s = `Gains and losses cancelled out on ${wd}.`;
  else {
    const top = ranked[0];
    if (Math.sign(top.gain.value) === Math.sign(gain)) {
      s = `<strong>${esc(top.info.name)}</strong> ${gain > 0 ? "led the day" : "drove most of the loss"} (${amt(top.gain.value)}).`;
      const drag = ranked.find(g => Math.sign(g.gain.value) === -Math.sign(gain));
      if (drag) s += ` ${esc(drag.info.name)} pulled the other way (${amt(drag.gain.value)}).`;
    } else s = `The biggest single move was <strong>${esc(top.info.name)}</strong> (${amt(top.gain.value)}), but the rest of the portfolio outweighed it.`;
  }
  const sameBasis = m.basis.join() === m.gain.ids.join();
  if (sameBasis && b?.external) {
    const label = flowLabel(m).toLowerCase();
    s += b.external > 0
      ? ` The <strong class="flow">${money(b.external)}</strong> ${label === "money in" ? "you added" : label} is money in, not performance.`
      : ` The <strong class="flow">${money(-b.external)}</strong> ${label === "money out" ? "you took out" : label} is money out, not a loss.`;
  }
  const internal = m.events.filter(e => e.internal && e.cents > 0);
  if (sameBasis && internal.length) s += ` A ${money(internal[0].cents)} transfer between your accounts doesn't change the total.`;
  return s.trim();
}

// ── 5. One place for "this account is left out": the hero, with the specific reason and the action.
function exclusionReason(row, m) {
  if (!row?.issue) return "";
  const d = dm(m.day);
  return {
    stale: `its activity is only confirmed through ${dm(firstReviewDay)}`,
    quote: `the ${d} closing price for ${names[row.affected]?.name || row.affected} is missing`,
    fx: `there's no ${d} USD/EUR rate yet for ${row.affected}`,
    history: `its closing evidence for ${d} is missing`,
  }[row.issue] || "its data for this day is incomplete";
}
function exclusionActions(row) {
  if (row?.affected) return `<button class="btn sm" data-holding="${row.affected}:${row.id}">View evidence</button>`;
  if (S.gainFirst && row?.issue === "stale") {
    return `<button class="btn sm" data-source="${row.id}">Review ${accounts[row.id].name} import</button>`;
  }
  const extra = row?.issue === "stale" ? `<button class="btn sm ghost" data-scenario="normal" title="Prototype: simulate a fresh import">Simulate import</button>` : "";
  return `<button class="btn sm" data-source="${row.id}">Review source</button>${extra}`;
}

function balanceChangeSentence(m) {
  const b = m.bridge;
  if (!b?.external || m.basis.join() !== m.gain.ids.join()) return "";
  const change = b.close - b.opening;
  const amount = cents => `<span class="num money-inline">${money(Math.abs(cents))}</span>`;
  const movement = change ? `${change > 0 ? "rose" : "fell"} by ${amount(change)}` : "stayed the same";
  const flow = flowLabel(m).toLowerCase();
  const kind = flow.startsWith("money") ? (b.external > 0 ? "inflow" : "outflow") : flow;
  const scope = m.basis.length < m.ids.length ? listNames(m.basis) + " balance" : "balance";
  return `<p class="story">Your ${scope} ${movement}, including a ${amount(b.external)} ${kind}.</p>`;
}

function gainCalculation(m) {
  const b = m.bridge;
  let content = `<p class="sub">${reconciliationReason(m)}</p>`;
  if (b && m.basis.join() === m.gain.ids.join()) {
    const rows = [
      ["Opening value", b.opening, false], ["External cash flow", b.external, true],
      ["Investment gain", b.gain, true], ["Closing value", b.close, false],
    ];
    content = `<p class="sub">${fullDate(m.day)} · ${listNames(m.basis)}</p>
      <dl class="calculation-terms">${rows.map(([label, cents, signed]) =>
        `<div><dt>${label}</dt><dd class="num">${money(cents, { signed })}</dd></div>`).join("")}</dl>`;
  }
  return `<details class="gain-calculation"><summary>How this adds up</summary>${content}</details>`;
}

function hero(m) {
  const warnings = m.issues.filter(i => warnIssue(i.issue));
  const health = warnings.length
    ? `<span class="chip warn"><span class="dot warn"></span>${warnings.length === 1 ? "1 issue" : warnings.length + " issues"}</span>`
    : `<span class="chip ok" title="Every price, FX rate and cash movement for this day is verified"><span class="dot"></span>Verified close</span>`;
  const closeLabel = m.partial ? `Closing value <span class="chip warn">${listNames(m.close.ids)} only</span>` : "Closing value";
  const gain = m.gain.value;
  const partialGain = gain !== null && m.gain.ids.length < m.ids.length;
  const gainCoverage = partialGain
    ? `<span class="chip warn">${listNames(m.gain.ids)} only</span>` : "";
  const onHold = m.issues.some(i => i.issue === "flows");
  const gainFirstCloseLabel = onHold && m.close.ids.length === m.ids.length
    ? 'Closing value <span class="chip ok">Verified</span>' : closeLabel;
  const changeBlock = `<div><div class="figure-label">Investment gain ${gainCoverage}</div>
      <div class="change">${gain === null ? `<span class="amt muted">${onHold ? "On hold" : "Not available"}</span>`
        : `<span class="amt num ${tone(gain)}">${money(gain, { signed: true })}</span>${m.pct === null ? "" : `<span class="pct num ${tone(gain)}">${pct(m.pct)}</span>`}`}</div></div>`;
  const excluded = m.close.value === null ? "" : m.excluded.map(e => `<div class="excluded">
      <span class="ex-icon">${ICON.warn}</span>
      <div class="ex-text">${S.gainFirst && e.row?.issue === "stale"
        ? `<strong>${accounts[e.id].name} activity is confirmed through ${dm(firstReviewDay)}.</strong> Update the import to include this account.`
        : `<strong>${accounts[e.id].name} is left out</strong> because ${exclusionReason(e.row, m)}.`}
        ${e.last ? `<span class="muted">Last confirmed at <span class="num">${money(e.last.value)}</span> on ${dm(e.last.day)}.</span>` : ""}</div>
      <div class="ex-actions">${exclusionActions(e.row)}</div></div>`).join("");
  if (S.gainFirst) return `<section class="card hero" aria-labelledby="hero-title">
    <div class="hero-top"><h2 class="eyebrow" id="hero-title" tabindex="-1">${fullDate(m.day)} · ${scopeName(m.scope)}</h2>${health}</div>
    <div class="figures">
      <div><div class="figure-label">Investment gain</div>
        <div class="big num gain-headline ${tone(gain)}">${gain === null ? "Gain pending" : `<span class="money-inline">${gain > 0 && !S.hidden ? "+" : ""}${bigMoney(gain)}</span>`}${partialGain ? ` <span class="gain-basis">· ${listNames(m.gain.ids)} only</span>` : ""}</div>
        ${partialGain ? `<div class="figure-label">${m.gain.ids.length} of ${m.ids.length} accounts included</div>` : ""}</div>
      <div><div class="figure-label">${gainFirstCloseLabel}</div><div class="change"><span class="amt num">${money(m.close.value)}</span></div></div>
    </div>
    ${balanceChangeSentence(m)}${excluded}${gainCalculation(m)}
  </section>`;
  const story = storyHTML(m);
  return `<section class="card hero" aria-labelledby="hero-title">
    <div class="hero-top"><h2 class="eyebrow" id="hero-title" tabindex="-1">${fullDate(m.day)} · ${scopeName(m.scope)}</h2>${health}</div>
    <div class="figures">
      <div><div class="figure-label">${closeLabel}</div>${m.close.value === null ? '<div class="change"><span class="amt muted">Not available</span></div>'
        : `<div class="big num ${m.partial ? "partial" : ""}">${bigMoney(m.close.value)}</div>`}</div>
      ${changeBlock}
    </div>
    ${excluded}
    ${story ? `<p class="story">${story}</p>` : ""}
  </section>`;
}

/* ── Attention ─────────────────────────────────────────── */
function issueCopy(row, m) {
  const name = accounts[row.id].name;
  const sym = row.affected ? names[row.affected] : null;
  const d = dm(m.day);
  return {
    stale: [`${name} is behind`, `Activity is confirmed through ${dm(firstReviewDay)}. An import covering ${d} is needed before ${name} can be valued.`, "warn",
      [exclusionActions(row)]],
    quote: [`${sym?.name} closing price is missing`, `The ${d} close for ${row.affected} hasn't arrived from the price source, so ${name} is left out of today's value and gain.`, "warn",
      [`<button class="btn sm" data-holding="${row.affected}:${row.id}">View evidence</button>`]],
    fx: [`USD → EUR rate is missing`, `${row.affected}'s price is in, but there's no ${d} USD/EUR rate to convert it. ${name} is left out until the rate arrives.`, "warn",
      [`<button class="btn sm" data-holding="${row.affected}:${row.id}">View evidence</button>`]],
    flows: [`Confirm ${name} cash movements`, `Nestfolio can't yet tell whether today's movements came from outside your portfolio. The closing value is verified; performance waits for this.`, "warn",
      [`<button class="btn sm" data-source="${row.id}">Review movements</button>`]],
    history: [`No close for ${name}`, `Closing evidence for ${d} is missing.`, "warn", [`<button class="btn sm" data-source="${row.id}">View source</button>`]],
    opening: [`No opening value`, `There's no verified close the day before, so today's gain can't be measured.`, "info", []],
  }[row.issue];
}

function attention(m) {
  const covered = new Set(m.close.value === null ? [] : m.excluded.map(e => e.id));
  const seen = new Map();
  for (const row of m.issues) {
    if (covered.has(row.id)) continue;               // already explained in the hero
    const k = row.issue === "opening" ? "opening" : row.issue + row.id;
    if (!seen.has(k)) seen.set(k, row);
  }
  const items = [...seen.values()].map(row => [row, issueCopy(row, m)]);
  // "No opening value" is already explained by the sentence and the open-to-close card.
  const shown = items.filter(([row]) => row.issue !== "opening");
  if (!shown.length) return "";
  return `<section class="card attention" aria-labelledby="attn-title">
    <div class="card-head"><h2 id="attn-title">Needs attention</h2></div>
    ${shown.map(([row, [title, body, kind, actions]]) => `<div class="issue">
      <div class="issue-icon">${kind === "warn" ? ICON.warn : ICON.info}</div>
      <div><h3>${esc(title)}</h3><p>${body}</p></div>
      <div class="issue-actions">${actions.join("")}</div></div>`).join("")}
  </section>`;
}

/* ── Bridge ────────────────────────────────────────────── */
function barRows(rows) {
  // rows: [label, cents, cls]. Left-anchored when all values share a sign; centre axis only when they don't.
  const max = Math.max(1, ...rows.map(r => Math.abs(r[1])));
  const mixed = rows.some(r => r[1] < 0) && rows.some(r => r[1] > 0);
  return `<div class="bars ${mixed ? "mixed" : ""}">${rows.map(([label, v, cls]) => {
    const w = v ? Math.max(1.5, Math.abs(v) / max * (mixed ? 50 : 100)) : 0;
    return `<div class="bar-row"><span class="bar-label">${esc(label)}</span>
      <span class="bar-track"><i class="${cls} ${v < 0 ? "is-neg" : ""}" style="width:${w}%"></i></span>
      <b class="num ${cls === "flow" ? "flow" : tone(v)}">${money(v, { signed: true })}</b></div>`;
  }).join("")}</div>`;
}

function reconciliationReason(m) {
  if (m.issues.some(i => i.issue === "flows")) return "Confirm today's cash movements to see how the day reconciles.";
  if (m.close.value === null) return "A closing value is needed to reconcile this day.";
  return "Needs the previous day's close, which isn't available for this day.";
}

function bridge(m) {
  const b = m.bridge;
  const prev = plusDays(m.day, -1);
  if (!b) {
    const why = reconciliationReason(m);
    return `<section class="card" aria-labelledby="bridge-title"><div class="card-head"><div><h2 id="bridge-title">From open to close</h2>
      <div class="sub">${why}</div></div></div></section>`;
  }
  const label = flowLabel(m);
  const net = b.close - b.opening;
  const basisNote = m.basis.length < m.ids.length ? `${listNames(m.basis)} only · ${dm(prev)} → ${dm(m.day)}` : `${dm(prev)} close → ${dm(m.day)} close`;
  const internal = m.events.filter(e => e.internal && e.cents > 0);
  const rows = [];
  if (b.external) rows.push([label, b.external, "flow"]);
  const gainLabel = b.gain < 0 ? "Investment loss" : "Investment gain";
  rows.push([gainLabel, b.gain, tone(b.gain) || "zero"]);
  rows.push(["Balance change", net, "net"]);
  return `<section class="card" aria-labelledby="bridge-title">
    <div class="card-head"><div><h2 id="bridge-title">From open to close</h2><div class="sub">${basisNote}</div></div></div>
    <div class="bridge">
      ${term("Opening", b.opening)}<span class="op" aria-hidden="true">${b.external < 0 ? "−" : "+"}</span>
      ${term(label, Math.abs(b.external), false, b.external ? "flow" : "muted")}<span class="op" aria-hidden="true">${b.gain < 0 ? "−" : "+"}</span>
      ${term(gainLabel, Math.abs(b.gain), false, tone(b.gain) || "muted")}<span class="op" aria-hidden="true">=</span>
      ${term("Closing", b.close, true)}
    </div>
    ${net || b.external ? barRows(rows) : `<p class="note">${ICON.info}<span>Nothing changed between open and close.</span></p>`}
    ${b.external ? `<p class="note">${ICON.info}<span>Deposits, withdrawals and transfers from outside this view change your balance, but Nestfolio never counts them as gains or losses.</span></p>` : ""}
    ${internal.length ? `<p class="note">${ICON.info}<span>${money(internal[0].cents)} moved between ${listNames(m.basis)}. Internal transfers cancel out in the total.</span></p>` : ""}
  </section>`;
}
function term(label, value, total = false, cls = "") {
  return `<div class="term ${total ? "total" : ""}"><div class="term-label">${esc(label)}</div>
    <div class="term-val num ${cls}">${value === null ? '<span class="muted">—</span>' : money(value)}</div></div>`;
}

/* ── Movers ────────────────────────────────────────────── */
function logo(symbol, big = false) {
  const info = names[symbol];
  if (info.image) return `<span class="inst-logo${symbol === "AAPL" ? " inv" : " brand-mark"}"><img alt="" src="${asset(info.image)}"></span>`;
  const hues = { SAP: 212, ASML: 266, IWDA: 190 };
  const h = hues[symbol] ?? 220;
  return `<span class="inst-logo" style="background:linear-gradient(135deg,hsl(${h} 45% 34%),hsl(${h} 50% 24%))">${esc(symbol.slice(0, big ? 4 : 3))}</span>`;
}

function holdingIdentity(g, compact = false) {
  const context = compact ? (g.accts.length > 1 ? ` · ${g.accts.length} accounts` : "") : ` · ${g.accts.join(", ")}`;
  return `${logo(g.symbol)}<span class="inst-name"><b>${esc(g.info.name)}</b><small>${g.symbol}${context}</small></span>`;
}

function moverRow(g, max) {
  const v = g.gain.value;
  const w = v === null ? 0 : Math.abs(v) / max * 50;
  const sub = g.problem && g.problem !== "Partial"
    ? `<small class="warn">${g.problem}</small>`
    : `<small class="num ${tone(g.priceChg)}">${g.obs?.sale ? "Sold" : g.obs?.closed ? "Market closed" : "Price " + pct(g.priceChg)}</small>`;
  return `<button class="mover" data-holding="${g.symbol}" data-driver aria-label="${esc(g.info.name)}, ${v === null ? g.problem : money(v, { signed: true })}">
    <span class="inst">${holdingIdentity(g)}</span>
    <span class="mbar" aria-hidden="true">${v === null ? "" : `<i class="${tone(v)}" style="width:${w}%"></i>`}</span>
    <span class="mover-val"><b class="num ${tone(v)}">${v === null ? '<span class="warn">—</span>' : money(v, { signed: true })}</b>${sub}</span>
  </button>`;
}

function movers(m) {
  const list = m.drivers.filter(g => g.gain.value !== null && g.gain.value !== 0);
  const max = Math.max(1, ...list.map(g => Math.abs(g.gain.value)));
  const shown = list.slice(0, 4);
  const remaining = list.slice(4);
  const remainderGain = remaining.reduce((sum, group) => sum + group.gain.value, 0);
  const missing = m.drivers.filter(g => g.gain.value === null).length;
  const empty = !m.gainScope ? "Contributors will appear when the investment gain is available."
    : m.day < firstReviewDay && m.scenario !== "year"
    ? "Holding-level detail starts on " + dm(firstReviewDay) + "."
    : m.scenario === "year" ? "This synthetic period only has account-level data."
    : m.drivers.length ? "No holdings contributed to the investment gain."
    : "Only cash was held, so no holdings moved.";
  const arrow = ICON.arrow.replace("<svg", '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"');
  const summary = shown.length < list.length ? `${shown.length} largest contributions by amount` : "Contribution to investment gain";
  return `<section class="card" aria-labelledby="movers-title">
    <div class="card-head"><div><h2 id="movers-title">What moved</h2><div class="sub">${summary}${m.gainScope && m.gainScope !== m.scope ? ` · ${scopeName(m.gainScope)} only` : ""}</div></div></div>
    ${list.length ? `<div class="movers">${shown.map(g => moverRow(g, max)).join("")}</div>` : `<p class="muted">${empty}</p>`}
    ${remaining.length ? `<details class="mover-remainder">
      <summary>${remaining.length} other ${remaining.length === 1 ? "holding" : "holdings"} · <span class="num ${tone(remainderGain)}">${money(remainderGain, { signed: true })}</span></summary>
      <div class="movers">${remaining.map(g => moverRow(g, max)).join("")}</div>
    </details>` : ""}
    ${m.movers.length ? `<div class="card-foot">${missing ? `<span class="chip warn">${m.drivers.length - missing} of ${m.drivers.length} holdings with contribution</span>` : "<span></span>"}
      <button class="link" data-nav="holdings">See all ${m.movers.length} holdings ${arrow}</button></div>` : ""}
  </section>`;
}

/* ── Accounts ──────────────────────────────────────────── */
function accountsCard(m) {
  const rows = accountIds.map(id => {
    const r = resultFor({ day: m.day, scope: id, scenario: m.scenario });
    const row = r.rows?.[0];
    const close = row?.close ?? null, gain = row?.gain ?? null;
    const opening = row?.opening ?? null;
    const p = gain !== null && opening ? gain / opening : null;
    const st = row && warnIssue(row.issue) ? "warn" : "";
    const ic = accounts[id].icon === "receipt" ? ICON.file : ICON.link;
    const share = close !== null && m.close.value && m.scope === "all" && m.close.ids.includes(id) ? close / m.close.value : null;
    return `<div class="account ${m.scope !== "all" && m.scope !== id ? "dim" : ""}">
      <span class="account-ic">${ic}</span>
      <span style="min-width:0"><b>${accounts[id].name}</b><small><span class="dot ${st}"></span>${st ? `<button class="link" data-source="${id}">${shortIssue(row)}</button>` : accounts[id].source}</small></span>
      <span class="v"><b class="num">${close === null ? '<span class="muted">—</span>' : money(close)}</b>
        <small class="num ${tone(gain)}">${gain === null ? "—" : money(gain, { signed: true }) + " · " + pct(p)}</small></span>
      ${share !== null ? `<span class="share" aria-label="${(share * 100).toFixed(0)}% of total"><i style="width:${(share * 100).toFixed(1)}%"></i></span>` : ""}
    </div>`;
  }).join("");
  return `<section class="card" aria-labelledby="acct-title">
    <div class="card-head"><div><h2 id="acct-title">By account</h2><div class="sub">${m.scope === "all" ? "Share of closing value and investment gain" : `Viewing ${scopeName(m.scope)} · change scope at the top`}</div></div></div>
    <div class="accounts">${rows}</div></section>`;
}

/* ── History chart ─────────────────────────────────────── */
function series() {
  const m = S.data;
  const { days, complete } = dateBounds(m.scenario);
  const end = complete;
  let start = { "1W": plusDays(end, -6), "1M": plusDays(end, -29), "3M": plusDays(end, -89), YTD: end.slice(0, 4) + "-01-01", All: days[0] }[S.range];
  if (start < days[0]) start = days[0];
  if (m.day >= days[0] && m.day < start) start = m.day;
  return days.filter(d => d >= start && d <= end).map(d => {
    const r = resultFor({ day: d, scope: m.scope, scenario: m.scenario });
    const done = r.state === "completed";
    const full = done && r.close.value !== null && r.close.ids.length === r.ids.length;
    const gainFull = done && r.gain.value !== null && r.gain.ids.length === r.ids.length;
    const issueRow = done ? r.rows.find(x => warnIssue(x.issue)) : null;
    // "untracked": the only reason gain is missing is that tracking hadn't started (no opening value). Not a fault.
    const untracked = done && !gainFull && r.rows.every(x => !x.issue || x.issue === "opening");
    return {
      day: d, value: full ? r.close.value : null, gain: gainFull ? r.gain.value : null,
      valueKind: full ? "ok" : "issue",
      gainKind: gainFull ? "ok" : untracked ? "untracked" : "issue",
      note: issueRow ? `${accounts[issueRow.id].name}: ${shortIssue(issueRow).toLowerCase()}` : untracked ? "No opening value yet" : "",
    };
  });
}

function historyCard(m) {
  const { days } = dateBounds(m.scenario);
  const head = `<div class="card-head"><div><h2 id="hist-title">${S.mode === "value" ? "Closing value" : "Daily gain"}</h2>
      <div class="sub">Click a day to open it · tracking since ${dm(days[0])}</div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
      <div class="segmented small" role="radiogroup" aria-label="Chart type">
        ${[["value", "Value"], ["gain", "Gain"]].map(([k, l]) => `<button role="radio" aria-checked="${S.mode === k}" tabindex="${S.mode === k ? 0 : -1}" data-mode="${k}">${l}</button>`).join("")}</div>
      <div class="segmented small" role="radiogroup" aria-label="Range">
        ${ranges.map(r => `<button role="radio" aria-checked="${S.range === r}" tabindex="${S.range === r ? 0 : -1}" data-range="${r}">${r}</button>`).join("")}</div></div></div>`;
  if (S.historyPhase === "error") return `<section class="card" aria-labelledby="hist-title">${head}
    <div class="banner err"><span>History couldn't load. The rest of the review is unaffected.</span><button class="btn sm" data-act="retry-history">Retry</button></div></section>`;
  if (S.historyPhase === "loading") return `<section class="card" aria-labelledby="hist-title">${head}<div class="sk" style="height:260px"></div></section>`;
  const pts = series();
  const kinds = pts.map(p => S.mode === "value" ? p.valueKind : p.gainKind);
  const gaps = kinds.includes("issue"), untracked = kinds.includes("untracked");
  return `<section class="card" aria-labelledby="hist-title" id="hist-card">${head}
    <div class="chart-wrap">
      <div class="chart" id="chart" tabindex="0" role="application" aria-roledescription="chart"
        aria-label="${S.mode === "value" ? "Closing value" : "Daily gain"} by day, ${pts.length} days. Use left and right arrows to move, Enter to open a day."></div>
      <div class="chart-tip" id="chart-tip" hidden></div>
    </div>
    <div class="sr-only" id="chart-live" aria-live="polite"></div>
    <div class="chart-foot"><span class="legend">
      <span><span class="sw"></span>${S.mode === "value" ? "Verified close" : "Daily gain"}</span>
      ${gaps ? `<span><span class="sw gap"></span>Incomplete day</span>` : ""}
      ${untracked ? `<span><span class="sw untracked"></span>Not tracked yet</span>` : ""}</span>
      <details class="table"><summary>Show as table</summary>
        <table class="mini-table num"><thead><tr><th scope="col">Day</th><th scope="col">Close</th><th scope="col">Gain</th></tr></thead>
        <tbody>${pts.map(p => `<tr><td><button class="link" data-day="${p.day}">${shortDate(p.day)}</button></td><td>${p.value === null ? `<span class="warn">${p.note || "Incomplete"}</span>` : money(p.value)}</td>
          <td class="${tone(p.gain)}">${p.gain === null ? "—" : money(p.gain, { signed: true })}</td></tr>`).join("")}</tbody></table></details>
    </div>
  </section>`;
}

let chartState = null;
let chartObserver = null;
function mountChart() {
  const el = $("#chart");
  chartObserver?.disconnect();
  if (!el) { chartState = null; return; }
  const pts = series();
  const idx = Math.max(0, pts.findIndex(p => p.day === S.data.day));
  chartState = { el, pts, cursor: pts.findIndex(p => p.day === S.data.day), sel: pts.findIndex(p => p.day === S.data.day), hover: false, idxFallback: idx };
  drawChart();
  chartObserver = new ResizeObserver(() => requestAnimationFrame(drawChart));
  chartObserver.observe(el);
}

function niceStep(span, count) {
  const raw = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map(f => f * mag).find(st => st >= raw) || 10 * mag;
}

function geometry() {
  const { el, pts } = chartState;
  const W = el.clientWidth || 640, H = el.clientHeight || 260;
  const pad = { l: 8, r: 60, t: 16, b: 28 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  const n = pts.length;
  const band = pw / Math.max(1, n);
  const x = i => pad.l + band * (i + .5);
  const key = S.mode === "value" ? "value" : "gain";
  const vals = pts.map(p => p[key]).filter(v => v !== null);
  let mn = Math.min(...vals), mx = Math.max(...vals);
  if (S.mode === "gain") { mn = Math.min(0, mn); mx = Math.max(0, mx); }
  if (mn === mx) { mn -= 10000; mx += 10000; }
  // Round tick values (in cents): steps of 1 / 2 / 2.5 / 5 × 10ⁿ euros.
  const step = Math.max(100, niceStep(mx - mn, 3));
  let lo = Math.floor(mn / step) * step, hi = Math.ceil(mx / step) * step;
  if (S.mode === "value" && lo === mn) lo -= step;   // keep the line off the floor
  if (hi === mx && mx !== 0) hi += step;              // and off the ceiling
  if (hi === lo) hi = lo + step;
  const ticks = [];
  for (let t = lo; t <= hi + 1e-6; t += step) ticks.push(t);
  const y = v => pad.t + ph * (1 - (v - lo) / ((hi - lo) || 1));
  return { W, H, pad, pw, ph, n, band, x, y, lo, hi, key, vals, ticks, step };
}

function tickLabel(t, step) {
  if (S.hidden) return "•••";
  const e = t / 100;
  if (Math.abs(e) >= 1000) {
    const digits = step / 100 >= 1000 ? 0 : step / 100 >= 100 ? 1 : 2;
    return (e < 0 ? "−" : "") + "€" + (Math.abs(e) / 1000).toFixed(digits).replace(/\.0+$/, "") + "K";
  }
  return (e < 0 ? "−" : "") + "€" + Math.abs(e).toFixed(step % 100 ? 2 : 0);
}

function drawChart() {
  if (!chartState || !chartState.el.isConnected) return;
  const { el, pts, cursor, sel } = chartState;
  const g = geometry();
  const { W, H, pad, x, y, key, band } = g;
  if (!g.vals.length) {
    el.innerHTML = `<div class="state" style="padding:60px 0"><p>No complete days in this range.</p></div>`;
    chartState.geo = null;
    return;
  }
  let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
    <defs><linearGradient id="area-grad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5fd6ec" stop-opacity=".28"/><stop offset="1" stop-color="#5fd6ec" stop-opacity="0"/></linearGradient></defs>`;
  for (const t of g.ticks) svg += `<line class="grid-line${t === 0 && S.mode === "gain" ? " zero" : ""}" x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text class="axis-label" x="${W - pad.r + 10}" y="${y(t) + 4}">${tickLabel(t, g.step)}</text>`;
  if (sel >= 0) svg += `<rect class="sel-band" x="${x(sel) - band / 2}" y="${pad.t}" width="${band}" height="${H - pad.t - pad.b}" rx="6"/>`;
  const every = Math.ceil(pts.length / Math.max(2, Math.floor(g.pw / 70)));
  const lastX = x(pts.length - 1);
  pts.forEach((p, i) => {
    const isLast = i === pts.length - 1;
    if ((i % every === 0 && (isLast || lastX - x(i) > 56)) || isLast) svg += `<text class="axis-label" text-anchor="middle" x="${x(i)}" y="${H - 8}">${dm(p.day)}</text>`;
  });
  if (S.mode === "value") {
    const segs = []; let cur = [];
    pts.forEach((p, i) => { if (p.value === null) { if (cur.length) segs.push(cur); cur = []; } else cur.push(i); });
    if (cur.length) segs.push(cur);
    const base = H - pad.b;
    for (const s of segs) {
      const d = s.map((i, k) => `${k ? "L" : "M"}${x(i).toFixed(1)},${y(pts[i].value).toFixed(1)}`).join("");
      if (s.length > 1) svg += `<path class="area" d="${d}L${x(s.at(-1)).toFixed(1)},${base}L${x(s[0]).toFixed(1)},${base}Z"/><path class="line" d="${d}"/>`;
      else svg += `<circle class="pt" cx="${x(s[0])}" cy="${y(pts[s[0]].value)}" r="3.5"/>`;
    }
  } else {
    const zero = y(0);
    const bw = Math.min(28, band * .56);
    pts.forEach((p, i) => {
      if (p.gain === null) {
        // Untracked days: a quiet grey stub on the zero line. Real problems get the amber marker below.
        if (p.gainKind === "untracked") svg += `<rect class="bar-untracked" x="${x(i) - bw / 2}" y="${zero - 1}" width="${bw}" height="2" rx="1"/>`;
        return;
      }
      const top = Math.min(y(p.gain), zero), h = Math.max(1.5, Math.abs(y(p.gain) - zero));
      svg += `<rect class="${p.gain < 0 ? "bar-neg" : "bar-pos"}" x="${x(i) - bw / 2}" y="${top}" width="${bw}" height="${h}" rx="3" opacity="${i === sel ? 1 : .78}"/>`;
    });
  }
  pts.forEach((p, i) => {
    const kind = S.mode === "value" ? p.valueKind : p.gainKind;
    if (kind !== "issue") return;
    svg += `<line class="gap-line" x1="${x(i)}" x2="${x(i)}" y1="${pad.t + 10}" y2="${H - pad.b}"/>
      <rect class="gap-mark" x="${x(i) - 4.5}" y="${pad.t + 1}" width="9" height="9" transform="rotate(45 ${x(i)} ${pad.t + 5.5})"/>`;
  });
  if (cursor >= 0) {
    const p = pts[cursor];
    svg += `<line class="cursor-line" x1="${x(cursor)}" x2="${x(cursor)}" y1="${pad.t}" y2="${H - pad.b}"/>`;
    if (S.mode === "value" && p.value !== null) svg += `<circle class="cursor-dot" cx="${x(cursor)}" cy="${y(p.value)}" r="5"/>`;
  }
  el.innerHTML = svg + "</svg>";
  chartState.geo = g;
}

function tipFor(i, show) {
  const tip = $("#chart-tip");
  if (!tip || !chartState?.geo) return;
  if (!show || i < 0) { tip.hidden = true; return; }
  const { pts, geo } = chartState;
  const p = pts[i];
  const val = S.mode === "value" ? p.value : p.gain;
  const lines = [`<span class="tip-date">${fullDate(p.day)}</span>`];
  if (val === null) lines.push(`<span class="${(S.mode === "value" ? p.valueKind : p.gainKind) === "issue" ? "warn" : "muted"}">${p.note || "Incomplete"}</span>`);
  else if (S.mode === "value") {
    lines.push(`<b class="num">${money(p.value)}</b>`);
    if (p.gain !== null) lines.push(`<span class="num ${tone(p.gain)}">${money(p.gain, { signed: true })} that day</span>`);
  } else lines.push(`<b class="num ${tone(p.gain)}">${money(p.gain, { signed: true })}</b>`);
  if (p.day !== S.data.day) lines.push(`<span class="tip-hint">Click to open</span>`);
  tip.innerHTML = lines.join("");
  tip.hidden = false;
  const cx = geo.x(i);
  const right = cx < geo.W / 2;
  tip.style.left = (right ? cx + 14 : cx - 14) + "px";
  tip.style.top = (geo.pad.t + 4) + "px";
  tip.style.transform = right ? "none" : "translateX(-100%)";
}

function setCursor(i, { show = true, announce = false } = {}) {
  if (!chartState) return;
  i = Math.max(0, Math.min(chartState.pts.length - 1, i));
  chartState.cursor = i;
  drawChart();
  tipFor(i, show);
  if (announce) {
    const p = chartState.pts[i];
    const v = S.mode === "value" ? p.value : p.gain;
    $("#chart-live").textContent = `${fullDate(p.day)}: ${v === null ? (p.note || "incomplete") : money(v, { signed: S.mode === "gain" })}`;
  }
}

function chartIndexFromEvent(e) {
  const r = chartState.el.getBoundingClientRect();
  const g = chartState.geo;
  return Math.floor((e.clientX - r.left - g.pad.l) / g.band);
}

/* ── Holdings view ─────────────────────────────────────── */
function renderHoldings() {
  const m = S.data;
  const el = $("#holdings");
  if (!m || m.state !== "completed") { el.innerHTML = ""; return; }
  const q = S.search.trim().toLowerCase();
  const total = m.valued || 1;
  const { key, dir } = S.sort;
  const val = g => ({ name: g.info.name, price: g.priceChg, value: g.value.value, gain: g.gain.value, impact: g.gain.value === null ? null : Math.abs(g.gain.value) }[key]);
  const rows = m.movers.filter(g => `${g.symbol} ${g.info.name}`.toLowerCase().includes(q)).sort((a, b) => {
    const x = val(a), y = val(b);
    if (key === "name") return dir === "asc" ? x.localeCompare(y) : y.localeCompare(x);
    if (x === null && y === null) return 0;
    if (x === null) return 1;
    if (y === null) return -1;
    return dir === "asc" ? x - y : y - x;
  });
  const sortOptions = [["impact:desc", "Biggest move"], ["gain:desc", "Largest gain"], ["gain:asc", "Largest loss"], ["value:desc", "Highest value"], ["name:asc", "Name"]];
  const th = (k, label) => {
    const active = key === k || (k === "gain" && key === "impact");
    const sort = key === "impact" ? "other" : dir === "asc" ? "ascending" : "descending";
    return `<th scope="col"${active ? ` aria-sort="${sort}"` : ""}><button data-sort="${k}">${label}${active && sort !== "other" ? (dir === "asc" ? ICON.up : ICON.down) : ICON.sort}</button></th>`;
  };
  const body = rows.map(g => {
    const w = g.value.value === null ? null : g.value.value / total;
    return `<tr data-holding="${g.symbol}">
      <td><button class="row-btn inst" data-holding="${g.symbol}">${holdingIdentity(g)}</button></td>
      <td class="num ${tone(g.priceChg)}">${g.problem && g.problem !== "Partial" && g.priceChg === null ? '<span class="warn">—</span>' : g.obs?.sale ? "Sold" : pct(g.priceChg)}</td>
      <td class="num">${money(g.value.value)}${g.value.covered < g.value.count && g.value.value !== null ? "<small class='warn'>Partial</small>"
        : w === null ? "<small class='warn'>Not priced</small>" : `<small><span class="weight"><i style="--w:${(w * 100).toFixed(1)}%"></i>${(w * 100).toFixed(1)}%</span></small>`}</td>
      <td class="num ${tone(g.gain.value)}">${g.gain.value === null ? `<span class="warn">${g.problem}</span>` : money(g.gain.value, { signed: true })}</td></tr>`;
  }).join("");
  const mobileRows = rows.map(g => {
    const value = money(g.value.value);
    const coverage = g.value.covered < g.value.count && g.value.value !== null ? "Partial · " : "";
    const gain = g.gain.value === null ? g.problem : money(g.gain.value, { signed: true });
    const gainCoverage = g.problem === "Partial" ? "Partial " : "";
    return `<button class="mover holding-row" data-holding="${g.symbol}">
      <span class="inst">${holdingIdentity(g, true)}</span>
      <span class="mover-val num"><b><span class="sr-only">Closing value </span>${coverage}${value}</b>
        <small class="${g.gain.value === null ? "warn" : tone(g.gain.value)}"><span class="sr-only">Contribution </span>${gainCoverage}${gain}</small></span>
    </button>`;
  }).join("");
  el.innerHTML = `<div class="toolbar">
      <div><div class="eyebrow">${fullDate(m.day)} · ${scopeName(m.scope)}</div><div class="muted" style="font-size:13px">${rows.length} of ${m.movers.length} holdings · ${money(m.valued)} priced${m.movers.some(g => g.value.value === null) ? " · weights exclude unpriced holdings" : ""}</div></div>
      <div class="toolbar-r"><label class="msort"><span class="sr-only">Sort by</span><select id="h-sort">${sortOptions.map(([v, l]) => `<option value="${v}" ${v === key + ":" + dir ? "selected" : ""}>${l}</option>`).join("")}</select></label>
      <label class="search">${ICON.search}<span class="sr-only">Search holdings by name or ticker</span><input id="h-search" type="search" placeholder="Search" value="${esc(S.search)}" autocomplete="off"></label></div>
    </div>
    ${m.movers.length === 0 ? `<div class="card state"><h2>No holdings</h2><p>${scopeName(m.scope)} held only cash on ${shortDate(m.day)}.</p></div>`
    : rows.length === 0 ? `<div class="card state"><h2>No matches</h2><p>Nothing matches “${esc(S.search)}”.</p><div class="row"><button class="btn" data-act="clear-search">Clear search</button></div></div>`
    : `<div class="card table-card"><table class="htable">
      <caption class="sr-only">Holdings on ${fullDate(m.day)}, sortable</caption>
      <thead><tr>${th("name", "Holding")}${th("price", "Price move")}${th("value", "Value · weight")}${th("gain", "Contribution")}</tr></thead>
      <tbody>${body}</tbody></table>
      <div class="mcards"><div class="holdings-labels"><span>Holding</span><span>Value · contribution</span></div>${mobileRows}</div></div>`}`;
}

/* ── Drawer: holding ───────────────────────────────────── */
const drawer = $("#drawer");
let drawerTrigger = null;
let drawerHolding = null;
function openDrawer(html, trigger) {
  drawerTrigger = trigger;
  drawer.innerHTML = html;
  if (!drawer.open) drawer.showModal();
  document.body.classList.add("dialog-open");
  drawer.scrollTop = 0;
  $("[data-autofocus]", drawer)?.focus() || $("button", drawer)?.focus();
}
function drawerHead(context) {
  return `<div class="drawer-head"><span class="eyebrow">${context}</span>
    <button class="icon-btn" data-close aria-label="Close" data-autofocus>${ICON.close}</button></div>`;
}

function decompose(g, day) {
  // Split contribution into price effect (at the opening FX rate) and currency effect.
  let price = 0, fx = 0;
  for (const p of g.positions) {
    let o; try { o = observationFor(p, day); } catch { return null; }
    if (!o || o.sale || o.closed || p.gain === null || o.price === null) return null;
    if (o.currency === "EUR") { price += p.gain; continue; }
    if (o.fx === null || o.previousFx === null) return null;
    const fxPart = Math.round(p.quantity * o.price * (o.fx - o.previousFx) * 100);
    fx += fxPart; price += p.gain - fxPart;
  }
  return { price, fx, obs: g.obs };
}

function showHolding(value, trigger) {
  const m = S.data;
  const [symbol, account] = value.split(":");
  const driver = trigger.hasAttribute("data-driver");
  const g = (driver ? m.drivers : m.movers).find(x => x.symbol === symbol);
  if (!g) return;
  const o = g.obs;
  const cur = o?.currency || names[symbol].currency || "USD";
  const parts = decompose(g, m.day);
  const max = parts ? Math.max(1, Math.abs(parts.price), Math.abs(parts.fx)) : 1;
  const bar = v => `<span class="diverge"><i class="${v < 0 ? "neg" : "pos"}" style="width:${Math.max(v ? 2 : 0, Math.abs(v) / max * 50)}%"></i></span>`;
  const callouts = [];
  if (g.problem && g.problem !== "Partial") callouts.push(`<div class="callout"><b>${g.problem}.</b> ${{
    "Price missing": `The ${dm(m.day)} close hasn't arrived. Value and contribution are left out rather than guessed.`,
    "FX rate missing": `The ${cur} price is in, but there's no ${dm(m.day)} USD/EUR rate yet. The EUR value is left out until it arrives.`,
    "Source behind": `The account's activity is only confirmed through ${dm(firstReviewDay)}, so quantities for ${dm(m.day)} can't be verified.`,
  }[g.problem] || ""}</div>`);
  if (o?.closed) callouts.push(`<div class="callout info"><b>Market closed.</b> No session on ${dm(m.day)}; the last eligible price was carried forward.</div>`);
  if (o?.sale) callouts.push(`<div class="callout info"><b>Position sold.</b> One share sold for €720.00 during the day. The contribution includes the gain realised on the sale.</div>`);
  const ctx = `${shortDate(m.day)} · ${scopeName(driver ? m.gainScope : m.scope)}`;
  const priceTxt = o && o.price !== null ? `${fmtNative.format(o.price)} ${cur}` : "—";
  const html = drawerHead("Holding · " + ctx) + `<div class="drawer-body">
    <div class="d-title">${logo(symbol, true)}<div><h2 id="drawer-title">${esc(names[symbol].name)}</h2><div class="muted">${esc(names[symbol].listing)}</div></div></div>
    <div class="kpis">
      <div class="kpi"><div class="term-label">Today's contribution</div><div class="term-val num ${tone(g.gain.value)}">${g.gain.value === null ? '<span class="warn">—</span>' : money(g.gain.value, { signed: true })}</div></div>
      <div class="kpi"><div class="term-label">Closing value</div><div class="term-val num">${money(g.value.value)}</div></div>
      <div class="kpi"><div class="term-label">Price</div><div class="term-val num">${priceTxt}</div><div class="num ${tone(g.priceChg)}" style="font-size:12.5px">${pct(g.priceChg)}</div></div>
    </div>
    ${callouts.join("")}
    <section><h3 class="section-title">By account</h3><div class="acct-break">
      ${g.positions.map(p => `<div class="acct-row"><span><b>${accounts[p.account].name}</b><br><span class="muted num">${p.quantity === null ? "Quantity unverified" : fmtQty.format(p.quantity) + " shares"} · ${money(p.value)}</span></span>
        <b class="num ${tone(p.gain)}">${p.gain === null ? '<span class="warn">—</span>' : money(p.gain, { signed: true })}</b></div>`).join("")}
    </div></section>
    ${parts ? `<section><h3 class="section-title">Why it moved</h3><div class="split">
      <div class="split-row"><span>Price change</span>${bar(parts.price)}<b class="num ${tone(parts.price)}" style="text-align:end">${money(parts.price, { signed: true })}</b></div>
      <div class="split-row"><span>Currency</span>${bar(parts.fx)}<b class="num ${tone(parts.fx)}" style="text-align:end">${cur === "EUR" ? '<span class="muted">n/a</span>' : money(parts.fx, { signed: true })}</b></div>
      </div><p class="note">${ICON.info}<span>${cur === "EUR" ? "Priced in euros, so there's no currency effect." : `USD/EUR went from ${o.previousFx.toFixed(4)} to ${o.fx.toFixed(4)}${o.fx === o.previousFx ? ", unchanged, so the whole move came from the share price" : ""}.`}</span></p></section>` : ""}
    <section><button class="btn evidence-toggle" data-act="toggle-evidence" aria-expanded="false" aria-controls="evidence-body">View evidence</button>
      <div id="evidence-body" hidden></div></section>
  </div>`;
  openDrawer(html, trigger);
  drawerHolding = g;
  drawer.dataset.symbol = symbol;
  if (account) toggleEvidence(true);
}

function toggleEvidence(open) {
  const btn = $('[data-act="toggle-evidence"]', drawer), body = $("#evidence-body");
  if (!btn || !body) return;
  const show = open ?? btn.getAttribute("aria-expanded") !== "true";
  btn.setAttribute("aria-expanded", String(show));
  btn.textContent = show ? "Hide evidence" : "View evidence";
  body.hidden = !show;
  if (show) fillEvidence();
}

function fillEvidence(retry = false) {
  const m = S.data, body = $("#evidence-body");
  const symbol = drawer.dataset.symbol;
  const g = drawerHolding;
  const key = keyOf(m) + "/" + symbol;
  if (m.scenario === "evidenceError" && !retry && !S.evFailed.has(key)) {
    body.innerHTML = `<div class="banner err"><span>Evidence couldn't load.</span><button class="btn sm" data-act="retry-evidence">Retry</button></div>`;
    return;
  }
  body.innerHTML = g.positions.map(p => {
    let o = null; try { o = observationFor(p, m.day); } catch { o = null; }
    const cur = o?.currency || "USD";
    if (!o) return `<div class="section-title muted" style="margin-top:6px">${accounts[p.account].name}</div><div class="callout">Activity confirmed through ${fullDate(firstReviewDay)}. A source update covering ${fullDate(m.day)} is needed to verify quantity, value and gain.</div>`;
    const facts = [
      ["Closing price", o.price === null ? `<span class="warn">Missing · ${evidenceDate(m.day)}</span>` : `${fmtNative.format(o.price)} ${cur} · ${evidenceDate(o.day)}`],
      ["Price source", o.closed ? "Exchange calendar · last session carried" : "Regular-session close (sample)"],
      ...(cur === "EUR" ? [] : [["USD/EUR", o.fx === null ? `<span class="warn">Missing · ${evidenceDate(m.day)}</span>` : `${o.fx.toFixed(4)} · ${evidenceDate(m.day)}`]]),
      ["Opening price", `${fmtNative.format(o.previousPrice)} ${cur} · ${evidenceDate(o.previousDay)}`],
      ...(cur === "EUR" ? [] : [["Opening USD/EUR", `${o.previousFx.toFixed(4)} · ${evidenceDate(o.previousDay)}`], ["FX source", "Sample USD/EUR rate"]]),
      ["Quantity", p.quantity === null ? "—" : fmtQty.format(p.quantity)],
      ["Native value", o.price === null || cur === "EUR" ? (cur === "EUR" ? money(p.value) : "—") : `${fmt2.format(p.quantity * o.price)} ${cur}`],
      ["EUR value", money(p.value)],
    ];
    return `<div class="section-title muted" style="margin-top:6px">${accounts[p.account].name} · ${accounts[p.account].source}</div>
      <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  }).join("");
}

function showSource(id, trigger) {
  const m = S.data;
  const src = accounts[id];
  const row = m?.r?.rows?.find(x => x.id === id);
  const issue = row?.issue;
  const facts = [["Account", src.name], ["Source", src.source], ["Day boundary", "Midnight · Europe/Amsterdam"]];
  let body = "";
  if (issue === "stale") {
    facts.push(["Activity confirmed through", fullDate(firstReviewDay)], ["Last import", fullDate(latestDay) + " · 07:40"]);
    body = `<div class="callout">Nestfolio needs activity through ${fullDate(m.day)}, including confirmation of days with no activity, before it can value ${src.name}.</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="setup">${ICON.file} Import CSV</button><button class="btn ghost" data-scenario="normal">Simulate import (prototype)</button></div>`;
  } else if (issue === "flows") {
    body = `<div class="callout">Mark each cash movement as coming from outside your portfolio (deposit or withdrawal) or as an internal transfer. The closing value is already verified.</div>`;
  } else if (m?.state === "first") {
    body = `<div class="callout info">Connected. Waiting for the first holdings snapshot or activity import.</div>
      <div><button class="btn primary" data-act="setup">${src.source === "CSV import" ? "Open import" : "Open connection"}</button></div>`;
  } else if (issue === "quote" || issue === "fx") {
    body = `<div class="callout">${issue === "quote" ? "A closing price" : "A USD/EUR rate"} for ${row.affected} on ${fullDate(m.day)} is missing. Nestfolio retries automatically; nothing is estimated in the meantime.</div>`;
  } else {
    body = `<div class="callout info">This source is up to date.</div>`;
  }
  openDrawer(drawerHead("Source · " + (m ? shortDate(m.day) : "")) + `<div class="drawer-body">
    <div class="d-title"><span class="account-ic" style="width:48px;height:48px;border-radius:14px">${src.icon === "receipt" ? ICON.file : ICON.link}</span>
      <div><h2 id="drawer-title">${src.name}</h2><div class="muted">${src.source}</div></div></div>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>${body}</div>`, trigger);
}

/* ── Calendar popover ──────────────────────────────────── */
const cal = $("#calendar");
let calMonth = null;
function openCalendar(trigger) {
  calMonth = S.day.slice(0, 7) + "-01";
  renderCalendar();
  const r = trigger.getBoundingClientRect();
  cal.style.setProperty("--top", Math.min(r.bottom + 8, innerHeight - 440) + "px");
  cal.style.setProperty("--left", Math.max(12, Math.min(r.left, innerWidth - 328)) + "px");
  cal.showModal();
  ($('.cal [aria-pressed="true"]', cal) || $(".cal button:not(:disabled)", cal))?.focus();
}
function renderCalendar(focusDay) {
  const { days, now, complete } = bounds();
  const first = new Date(calMonth + "T12:00:00Z");
  const len = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const monthDays = sequence(calMonth, len);
  const tabDay = focusDay || (monthDays.includes(S.day) ? S.day : monthDays.find(d => d <= now) || monthDays[0]);
  cal.innerHTML = `<button class="btn primary cal-latest" data-cal-day="${complete}" ${S.day === complete ? "disabled" : ""}>Jump to latest close · ${shortDate(complete)}</button>
    <div class="cal-head">
      <button class="icon-btn" data-cal-month="-1" aria-label="Previous month">${ICON.back}</button>
      <h2 id="cal-title" aria-live="polite">${monthTitle(calMonth)}</h2>
      <button class="icon-btn" data-cal-month="1" aria-label="Next month" ${calMonth >= now.slice(0, 7) + "-01" ? "disabled" : ""}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m7.5 5 5 5-5 5"/></svg></button></div>
    <div class="cal" role="grid" aria-labelledby="cal-title">
      ${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => `<span class="dow" aria-hidden="true">${d}</span>`).join("")}
      ${"<span></span>".repeat(lead)}
      ${monthDays.map(d => {
        const tracked = days.includes(d);
        let partial = false;
        if (tracked) { const r = resultFor({ day: d, scope: S.scope, scenario: S.scenario }); partial = r.state !== "completed" || r.close.value === null || r.close.ids.length < r.ids.length; }
        return `<button data-cal-day="${d}" class="${tracked ? "tracked" : ""} ${partial ? "partial" : ""} ${d === now ? "today" : ""}" aria-pressed="${d === S.day}"
          tabindex="${d === tabDay ? 0 : -1}" aria-label="${fullDate(d)}${tracked ? (partial ? ", incomplete" : ", verified") : ""}${d === now ? ", today" : ""}" ${d > now ? "disabled" : ""}>${Number(d.slice(8))}</button>`;
      }).join("")}
    </div>
    <div class="cal-foot"><span class="legend"><span>Verified</span><span class="p">Incomplete</span></span></div>`;
}

/* ── Help / tooltip / dev menu ─────────────────────────── */
function closeDialogs() {
  for (const d of [cal, drawer, $("#help"), $("#scope-sheet")]) if (d.open) d.close();
  $("#dev-menu").hidden = true;
  $("#dev-pill").setAttribute("aria-expanded", "false");
}
const tip = $("#tip");
function showTip(el) {
  const t = el.dataset.tip;
  if (!t || window.matchMedia("(hover: none)").matches) return;
  if (el.classList.contains("nav-item") && !S.collapsed) return;
  tip.textContent = t;
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const w = tip.offsetWidth;
  tip.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 8)) + "px";
  tip.style.top = (r.bottom + 8) + "px";
}

/* ── Events ────────────────────────────────────────────── */
document.addEventListener("click", e => {
  const t = e.target.closest("button, tr[data-holding]");
  if (!t || t.disabled) return;
  if (showingPriorSelection() && t.closest("#review, #holdings")) return;
  const d = t.dataset;
  if (d.close !== undefined) { t.closest("dialog")?.close(); return; }
  if (d.scenario) { closeDialogs(); chooseScenario(d.scenario); return; }
  if (d.nav) { setView(d.nav); return; }
  if (d.scope) { t.closest("dialog")?.close(); go({ scope: d.scope }); return; }
  if (d.day && !d.calDay) { closeDialogs(); go({ day: d.day }); return; }
  if (d.holding) { showHolding(d.holding, t.closest("tr") ? t.closest("tr").querySelector("button") : t); return; }
  if (d.source) { showSource(d.source, t); return; }
  if (d.mode) { S.mode = d.mode; refreshHistory(); return; }
  if (d.range) { S.range = d.range; refreshHistory(); return; }
  if (d.sort) {
    const k = d.sort;
    S.sort = S.sort.key === k
      ? { key: k, dir: S.sort.dir === "desc" ? "asc" : "desc" } : { key: k, dir: k === "name" ? "asc" : "desc" };
    renderHoldings();
    $(`[data-sort="${k}"]`)?.focus();
    return;
  }
  if (d.calMonth) {
    const mm = new Date(calMonth + "T12:00:00Z"); mm.setUTCMonth(mm.getUTCMonth() + Number(d.calMonth));
    calMonth = mm.toISOString().slice(0, 10); renderCalendar(); $(`[data-cal-month="${d.calMonth}"]`, cal)?.focus(); return;
  }
  if (d.calDay) { cal.close(); go({ day: d.calDay }); return; }
  switch (d.act) {
    case "retry": load({ retry: true, focus: true }); break;
    case "retry-history":
      S.historyPhase = "loading"; refreshHistory();
      setTimeout(() => { S.historyPhase = "ready"; refreshHistory(); live("History loaded."); }, 420); break;
    case "retry-evidence":
      $("#evidence-body").innerHTML = '<div class="sk" style="height:120px"></div>';
      setTimeout(() => { if (!drawer.open) return; S.evFailed.add(keyOf(S.data) + "/" + drawer.dataset.symbol); fillEvidence(true); }, 380); break;
    case "toggle-evidence": toggleEvidence(); break;
    case "calendar": openCalendar($("#date-btn")); break;
    case "clear-search": S.search = ""; renderHoldings(); $("#h-search")?.focus(); break;
    case "setup":
      openDrawer(drawerHead("Add account") + `<div class="drawer-body"><h2 id="drawer-title">Add an account</h2>
        <button class="account" style="width:100%"><span class="account-ic">${ICON.link}</span><span><b>Connect a broker</b><small>Read-only · balances and activity sync daily</small></span><span></span></button>
        <button class="account" style="width:100%"><span class="account-ic">${ICON.file}</span><span><b>Import a CSV</b><small>Holdings, cash and activity from any broker</small></span><span></span></button>
        <p class="muted" style="font-size:12.5px">Prototype: these entry points aren't wired up.</p></div>`, t); break;
    case "signin": setRevoked(false); chooseScenario("private"); break;
  }
});

function refreshHistory() {
  const card = $("#hist-card") || $("#hist-title")?.closest("section");
  if (!card || !S.data) return;
  const active = document.activeElement?.dataset;
  const tmp = document.createElement("div");
  tmp.innerHTML = historyCard(S.data);
  card.replaceWith(tmp.firstElementChild);
  mountChart();
  if (active?.mode) $(`[data-mode="${active.mode}"]`)?.focus();
  if (active?.range) $(`[data-range="${active.range}"]`)?.focus();
  writeURL("replaceState");
}

function setView(v) {
  if (v === "holdings" && !(S.data?.state === "completed")) return;
  if (S.view === v) { if (v === "review") scrollTo({ top: 0, behavior: "smooth" }); return; }
  S.view = v;
  if (v === "holdings") S.search = "";
  writeURL();
  render();
  scrollTo(0, 0);
  $("#page-title").focus({ preventScroll: true });
}

// Chart pointer + keyboard
document.addEventListener("pointermove", e => {
  if (showingPriorSelection() || !chartState?.geo || !e.target.closest?.("#chart")) return;
  chartState.hover = true;
  setCursor(chartIndexFromEvent(e));
});
document.addEventListener("pointerout", e => {
  if (!chartState || !e.target.closest?.("#chart") || e.relatedTarget?.closest?.("#chart")) return;
  chartState.hover = false;
  chartState.cursor = chartState.sel;
  drawChart();
  tipFor(-1, false);
});
document.addEventListener("click", e => {
  if (showingPriorSelection() || !chartState?.geo || !e.target.closest?.("#chart")) return;
  const i = Math.max(0, Math.min(chartState.pts.length - 1, chartIndexFromEvent(e)));
  const day = chartState.pts[i].day;
  if (day !== S.day) go({ day });
});
document.addEventListener("focusin", e => {
  if (e.target.id === "chart" && chartState) setCursor(chartState.cursor >= 0 ? chartState.cursor : chartState.pts.length - 1, { announce: true });
  if (e.target.dataset?.tip) showTip(e.target);
});
document.addEventListener("focusout", e => {
  if (e.target.id === "chart" && chartState) { tipFor(-1, false); chartState.cursor = chartState.sel; drawChart(); }
  tip.hidden = true;
});
document.addEventListener("pointerover", e => { const el = e.target.closest?.("[data-tip]"); if (el) showTip(el); });
document.addEventListener("pointerout", e => { if (e.target.closest?.("[data-tip]")) tip.hidden = true; });

document.addEventListener("keydown", e => {
  const tgt = e.target;
  // Chart roving cursor
  if (tgt.id === "chart" && chartState && !showingPriorSelection()) {
    const n = chartState.pts.length;
    const moves = { ArrowLeft: -1, ArrowRight: 1, Home: -n, End: n };
    if (e.key in moves) { e.preventDefault(); setCursor(chartState.cursor + moves[e.key], { announce: true }); return; }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const d = chartState.pts[chartState.cursor]?.day; if (d && d !== S.day) go({ day: d }); return; }
  }
  // Radio groups (segmented controls): arrow keys move selection
  const radio = tgt.closest?.('[role="radiogroup"]');
  if (radio && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    const items = $$('[role="radio"]', radio);
    const i = items.indexOf(tgt.closest('[role="radio"]'));
    const next = items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length];
    next.click();
    requestAnimationFrame(() => {
      const sel = next.dataset.scope ? `[data-scope="${next.dataset.scope}"]` : next.dataset.mode ? `[data-mode="${next.dataset.mode}"]` : `[data-range="${next.dataset.range}"]`;
      $(`[role="radiogroup"] ${sel}`)?.focus();
    });
    return;
  }
  // Calendar grid arrows
  if (tgt.dataset?.calDay && cal.contains(tgt)) {
    const steps = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in steps) {
      e.preventDefault();
      const nd = plusDays(tgt.dataset.calDay, steps[e.key]);
      if (nd > bounds().now) return;
      if (nd.slice(0, 7) !== calMonth.slice(0, 7)) calMonth = nd.slice(0, 7) + "-01";
      renderCalendar(nd);
      $(`[data-cal-day="${nd}"]`, cal)?.focus();
    }
    return;
  }
  if (e.key === "Escape" && !$("#dev-menu").hidden) { $("#dev-menu").hidden = true; $("#dev-pill").setAttribute("aria-expanded", "false"); $("#dev-pill").focus(); return; }
  // Global shortcuts
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (tgt.matches?.("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
  if (S.phase === "empty" || S.phase === "revoked") return;
  if (e.key === "ArrowLeft" && !radio) { e.preventDefault(); stepDay(-1); }
  else if (e.key === "ArrowRight" && !radio) { e.preventDefault(); stepDay(1); }
  else if (e.key.toLowerCase() === "t") go({ day: bounds().complete });
  else if (e.key.toLowerCase() === "h") togglePrivacy();
  else if (e.key === "1") setView("review");
  else if (e.key === "2") setView("holdings");
  else if (e.key === "?") { $("#help").showModal(); }
});

$("#prev-day").onclick = () => stepDay(-1);
$("#next-day").onclick = () => stepDay(1);
$("#latest-btn").onclick = () => go({ day: bounds().complete });
$("#date-btn").onclick = e => openCalendar(e.currentTarget);
$("#scope-button").onclick = () => {
  const sheet = $("#scope-sheet");
  const status = scopeStatus();
  $("#scope-options").innerHTML = ["all", ...accountIds].map(id =>
    `<button class="btn" data-scope="${id}" aria-pressed="${id === S.scope}">${scopeName(id)}
      ${status[id] === "warn" ? '<span class="warn">Needs attention</span>' : ""}</button>`).join("");
  sheet.showModal();
  $('[aria-pressed="true"]', sheet)?.focus();
};
function togglePrivacy() {
  S.hidden = !S.hidden;
  store.set("hidden", S.hidden ? "1" : "0");
  live(S.hidden ? "Balances hidden." : "Balances shown.");
  const f = document.activeElement?.id;
  render();
  if (f) document.getElementById(f)?.focus({ preventScroll: true });
}
$("#privacy").onclick = togglePrivacy;
$("#rail-toggle").onclick = () => {
  S.collapsed = !S.collapsed; store.set("collapsed", S.collapsed ? "1" : "0"); renderChrome();
  requestAnimationFrame(drawChart);
};
$("#dev-pill").onclick = () => {
  const menu = $("#dev-menu");
  menu.hidden = !menu.hidden;
  $("#dev-pill").setAttribute("aria-expanded", String(!menu.hidden));
  if (!menu.hidden) $('[aria-checked="true"]', menu)?.focus();
};
document.addEventListener("pointerdown", e => {
  if (!$("#dev-menu").hidden && !e.target.closest("#devbar")) { $("#dev-menu").hidden = true; $("#dev-pill").setAttribute("aria-expanded", "false"); }
});
document.addEventListener("change", e => {
  if (e.target.id !== "h-sort") return;
  const [key, dir] = e.target.value.split(":");
  S.sort = { key, dir };
  renderHoldings();
  $("#h-sort")?.focus();
});
document.addEventListener("input", e => {
  if (e.target.id !== "h-search") return;
  S.search = e.target.value;
  const pos = e.target.selectionStart;
  renderHoldings();
  const input = $("#h-search");
  if (input) { input.focus(); input.setSelectionRange(pos, pos); }
});
for (const d of [cal, drawer, $("#help"), $("#scope-sheet")]) {
  d.addEventListener("click", e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
  d.addEventListener("close", () => {
    document.body.classList.remove("dialog-open");
    if (d === drawer) { drawer.replaceChildren(); if (document.contains(drawerTrigger)) drawerTrigger.focus({ preventScroll: true }); }
    if (d === cal && $("#date-btn")) $("#date-btn").focus({ preventScroll: true });
    if (d.id === "scope-sheet") $("#scope-button").focus({ preventScroll: true });
  });
}

/* ── Boot ──────────────────────────────────────────────── */
function enter() {
  const u = readURL();
  Object.assign(S, u);
  if (ranges.includes(history.state?.range)) S.range = history.state.range;
  if (["value", "gain"].includes(history.state?.mode)) S.mode = history.state.mode;
  if (S.scenario === "revoked") setRevoked(true);
  if (S.data && privateStates.includes(S.data.scenario) !== privateStates.includes(S.scenario)) S.data = null;
  load();
}
addEventListener("popstate", enter);
enter();
})();
