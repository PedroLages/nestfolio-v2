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
