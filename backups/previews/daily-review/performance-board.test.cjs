const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const source = readFileSync(path.join(__dirname, "fixtures.js"), "utf8");
test("the Performance board reproduces the financial fixtures", () => {
  const { historyScenario, benchmarks, benchmarkCloses } = vm.runInNewContext(
    source + "\n({ historyScenario, benchmarks, benchmarkCloses })",
  );
  const plain = x => JSON.parse(JSON.stringify(x));
  const H = plain(historyScenario());
  const last = H.days.at(-1);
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
