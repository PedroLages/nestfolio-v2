const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = readFileSync(path.join(__dirname, "fixtures.js"), "utf8");
const { resultFor, observationFor } = vm.runInNewContext(
  source + "\n({ resultFor, observationFor })",
);
const worked = (scenario = "normal", scope = "all", day = "2026-12-02") =>
  resultFor({ day, scope, scenario });

test("the combined prototype reconciles the deposit and respects the transfer boundary", () => {
  const { close, opening, external, gain, groups, equation } = worked();
  assert.deepEqual([opening.value, external.value, gain.value, close.value], [4701000, 100000, 24000, 4825000]);
  assert.equal(equation, true);
  assert.equal(groups.find(group => group.symbol === "VOO").gain.value, 15400);
  assert.deepEqual(["all", "brokerage", "retirement"].map(scope => worked("normal", scope, "2026-12-01").external.value), [0, 30000, -30000]);
});

test("close and gain coverage are independent of each other and of priced positions", () => {
  const unverified = worked("flows");
  assert.equal(unverified.close.value, 4825000);
  assert.equal(unverified.gain.value, null);
  assert.equal(unverified.equation, false);

  const stale = worked("stale");
  assert.deepEqual([stale.close.value, stale.close.ids.length, stale.gain.value, stale.gain.ids.length], [2845000, 1, 21800, 1]);
  assert.equal(worked("stale", "retirement").close.value, null);
  assert.equal(worked("quote").close.value, 2845000);
});

test("the expanded portfolio reconciles across both accounts and reporting days", () => {
  const { day, groups, gain, close, external, equation } = worked("portfolio");
  assert.equal(Array.from(groups, g => g.symbol).sort().join(","),
    "AAPL,ALAB,AVGO,MSFT,MU,NVDA,PLTR,SPCX,TSLA,TSM,VOO");
  assert.equal(equation, true);
  assert.equal(external.value, 100000);
  assert.equal(groups.reduce((sum, group) => sum + group.gain.value, 0), gain.value);
  assert.equal(worked("portfolio", "brokerage").close.value + worked("portfolio", "retirement").close.value, close.value);
  assert.equal(worked("portfolio", "all", "2026-12-01").close.value, worked("portfolio").opening.value);
  assert.equal(worked("portfolio", "all", "2026-11-30").close.value, worked("portfolio", "all", "2026-12-01").opening.value);
  const nvidia = groups.find(group => group.symbol === "NVDA").positions[0];
  assert.equal(observationFor(nvidia, day).price, 190.5);
  assert.equal(nvidia.gain, 24000);
});

test("holding evidence keeps missing prices, missing FX, and sold positions distinct", () => {
  function evidence(scenario, symbol) {
    const data = worked(scenario);
    const position = data.groups.find(group => group.symbol === symbol).positions[0];
    return { position, observation: observationFor(position, data.day) };
  }

  const missingPrice = evidence("quote", "AAPL").observation;
  assert.equal(missingPrice.price, null);
  assert.equal(missingPrice.fx, .8);
  const missingRate = evidence("fx", "AAPL").observation;
  assert.equal(missingRate.fx, null);
  assert.equal(missingRate.price, 212.5);
  const { position: sale } = evidence("evidence", "ASML");
  assert.deepEqual([sale.quantity, sale.value, sale.gain], [0, 0, 2000]);
  assert.equal(evidence("evidence", "IWDA").observation.day, "2026-12-01");
});

test("the history scenario ends exactly on the real 30 Nov close and the Performance board carries the same generator", () => {
  const { historyScenario, usdCloses, cashAtOpening, quantities, extraQuantities, benchmarks, benchmarkCloses } = vm.runInNewContext(
    source + "\n({ historyScenario, usdCloses, cashAtOpening, quantities, extraQuantities, benchmarks, benchmarkCloses })",
  );
  const plain = x => JSON.parse(JSON.stringify(x));
  const H = plain(historyScenario());
  const last = H.days[H.days.length - 1];
  assert.equal(last, "2026-11-30");
  assert.equal(H.days[0], "2025-12-01");
  assert.deepEqual(H.closes[last], plain(usdCloses["2026-11-30"]));
  assert.deepEqual(H.cash[last], plain(cashAtOpening));
  assert.deepEqual(H.qty[last].brokerage, plain({ ...quantities.brokerage, ...extraQuantities.brokerage }));
  assert.deepEqual(H.qty[last].retirement, plain({ ...quantities.retirement, ...extraQuantities.retirement }));
  // no prices on weekends or US holidays, 26 Nov included
  assert.ok(H.days.every(d => ![0, 6].includes(new Date(d + "T12:00:00Z").getUTCDay())));
  assert.ok(!H.days.includes("2026-11-26") && !H.days.includes("2025-12-25"));
  // quantities only grow (monthly buys); earlier is never higher
  H.days.slice(1).forEach((d, i) => {
    for (const a of ["brokerage", "retirement"]) for (const s of Object.keys(H.qty[d][a])) assert.ok(H.qty[H.days[i]][a][s] <= H.qty[d][a][s]);
  });
  assert.deepEqual(H.flows.filter(f => f.cents < 0).map(f => [f.day, f.cents]), [["2026-08-14", -250000]]);
  assert.equal(H.dividends.length, 8);
  assert.deepEqual(plain(historyScenario()), H, "deterministic");

  // the board's copy: same text between the markers, same output
  const board = readFileSync(path.join(__dirname, "..", "daily-review-v4", "Performance.dc.html"), "utf8");
  const between = text => text.slice(text.indexOf("/* HISTORY-GEN:BEGIN"), text.indexOf("/* HISTORY-GEN:END */"));
  assert.ok(between(board).length > 1000);
  assert.equal(between(board), between(source));
  const script = board.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  class DCLogic { constructor(p) { this.props = p || {}; } setState(o) { this.state = { ...this.state, ...o }; } }
  const Component = new Function("DCLogic", "document", script + "\nreturn Component;")(DCLogic, { getElementById: () => null });
  const perf = new Component({});
  const model = perf.model();
  assert.deepEqual(plain(model.H), H);

  // benchmarks: the board offers the same six, with the same closes from 30 Nov on, and each ends on that close
  assert.deepEqual(H.bench[last], plain(benchmarkCloses["2026-11-30"]));
  assert.deepEqual(plain(model.BENCH.map(b => [b.tk, b.name])), Object.entries(plain(benchmarks)).map(([k, v]) => [k, v.name]));
  for (const day of ["2026-11-30", "2026-12-01", "2026-12-02"]) assert.deepEqual(plain(model.BCLOSE[day]), plain(benchmarkCloses[day]));
  perf.state = { ...perf.state, bmSel: ["VOO", "QQQ", "URTH", "SMH"] };
  assert.equal(perf.renderVals().bms.length, 4);
  perf.state = { ...perf.state, bmSel: ["VOO"] };
  assert.equal(perf.renderVals().bms.length, 1, "one benchmark alone is allowed");
  perf.state = { ...perf.state, bmSel: [] };
  assert.equal(perf.renderVals().bms.length, 1, "never none");

  // the real days still agree with Today, Activity and Accounts
  const at = (scope, day) => model.S[scope].close[model.DAYS.indexOf(day)];
  assert.deepEqual(["2026-11-30", "2026-12-01", "2026-12-02"].map(d => at("all", d)), [7621420, 7650560, 7792840]);
  assert.deepEqual(["2026-11-30", "2026-12-01", "2026-12-02"].map(d => at("brokerage", d)), [4008555, 4056640, 4203400]);
  assert.deepEqual(["2026-11-30", "2026-12-01", "2026-12-02"].map(d => at("retirement", d)), [3612865, 3593920, 3589440]);
  const track = perf.period("track");
  assert.deepEqual([track.all.moved, track.all.market], [100000, 71420]);
  assert.deepEqual([track.all.twr, track.br.twr, track.rt.twr].map(v => (v * 100).toFixed(2)), ["0.93", "1.59", "0.18"]);
  // the sample has a fall of about 10% that recovers
  const year = perf.period("1y");
  assert.ok(year.dd.depth < -0.09 && year.dd.depth > -0.12 && year.dd.rec > 0);
});
