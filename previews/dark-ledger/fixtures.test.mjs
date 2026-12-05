import assert from "node:assert/strict";
import { test } from "node:test";
import { firstReviewDay, latestDay, openingDay, pendingDay, review, total, treatment } from "./fixtures.js";

const all = ["brokerage", "retirement"];

test("2 December reconciles the deposit, closing values, and holding contributions", () => {
  const combined = review(latestDay, all);
  assert.deepEqual([combined.opening, combined.external, combined.gain, combined.close], [4701000, 100000, 24000, 4825000]);
  assert.deepEqual(all.map(account => {
    const result = review(latestDay, [account]);
    return [result.close, result.gain];
  }), [[2845000, 21800], [1980000, 2200]]);
  assert.deepEqual(combined.positions.filter(row => row.symbol === "VOO").map(row => row.gain), [10800, 4600]);
  assert.deepEqual(["VOO", "MSFT", "AAPL", "EUR"].map(symbol =>
    total(combined.positions.filter(row => row.symbol === symbol), row => row.value)),
  [2500000, 1100000, 850000, 375000]);
});

test("1 December classifies matched transfer legs at the scope boundary", () => {
  const combined = review(firstReviewDay, all);
  const brokerage = review(firstReviewDay, ["brokerage"]);
  const retirement = review(firstReviewDay, ["retirement"]);
  assert.deepEqual([combined.external, brokerage.external, retirement.external], [0, 30000, -30000]);
  assert.equal(combined.gain, brokerage.gain + retirement.gain);
  assert(combined.activity.every(event => treatment(event, all) === "Internal transfer"));
});

test("each supported result reconciles holding contributions, and unsupported dates yield no daily result", () => {
  for (const day of [firstReviewDay, latestDay]) {
    for (const scope of [all, ["brokerage"], ["retirement"]]) {
      const { positions, close, gain } = review(day, scope);
      assert.equal(total(positions, row => row.value), close);
      assert.equal(total(positions, row => row.gain), gain);
    }
  }
  assert.equal(review(openingDay, all), null);
  assert.equal(review(pendingDay, all), null);
});
