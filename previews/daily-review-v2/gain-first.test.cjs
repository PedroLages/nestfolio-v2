const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");

const entry = pathToFileURL(join(__dirname, "index.html")).href;
let browser;
before(async () => { browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" }); });
after(async () => { await browser?.close(); });

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`completed review at ${viewport.width}px opens on the gain and first contributor`, async t => {
    const page = await browser.newPage({ viewport });
    t.after(() => page.close());
    await page.goto(entry + "?hierarchy=gain");
    const result = page.getByRole("region", { name: /2 Dec 2026 · All accounts/ });
    await result.waitFor();
    assert.match(await result.innerText(), /Investment gain\s*\+€422\.80\s*Closing value\s*€77,928\.40/i);
    assert.ok(await page.getByText("Sample workspace", { exact: true }).filter({ visible: true }).count());
    const driver = page.getByRole("button", { name: "Nvidia, +€240.00" });
    const box = await driver.boundingBox();
    assert.ok(box && box.y + box.height <= viewport.height);
    assert.ok(await driver.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 1));
    }));
    await page.goto(entry);
    await result.waitFor();
    assert.match(await result.innerText(), /Closing value\s*€77,928\.40\s*Investment gain/i);
  });

  test(`reconcile the deposit and step between reporting days at ${viewport.width}px`, async t => {
    const page = await browser.newPage({ viewport });
    t.after(() => page.close());
    await page.goto(entry + "?hierarchy=gain");
    const result = page.getByRole("region", { name: /2 Dec 2026 · All accounts/ });
    await result.waitFor();
    assert.match(await result.innerText(), /balance rose by €1,422.80, including a €1,000.00 deposit/i);
    const disclosure = page.getByText("How this adds up", { exact: true });
    const opening = result.getByText("€76,505.60", { exact: true });
    assert.equal(await opening.isVisible(), false);
    await page.getByRole("button", { name: "Hide balances" }).focus();
    await page.keyboard.press("Tab");
    assert.ok(await disclosure.evaluate(el => document.activeElement === el));
    await page.keyboard.press("Enter");
    await opening.waitFor();
    assert.match(await result.innerText(), /Opening value\s*€76,505.60\s*External cash flow\s*\+€1,000.00\s*Investment gain\s*\+€422.80\s*Closing value\s*€77,928.40/i);
    await page.keyboard.press("Space");
    assert.equal(await opening.isVisible(), false);
    await page.getByRole("button", { name: "Previous day" }).click();
    const previous = page.getByRole("region", { name: /1 Dec 2026 · All accounts/ });
    await previous.waitFor();
    assert.doesNotMatch(await previous.innerText(), /including a|deposit/i);
    await page.getByRole("button", { name: "Latest", exact: true }).click();
    await result.waitFor();
    await page.getByRole("button", { name: "Next day" }).click();
    await page.getByText(/hasn't closed yet/).waitFor();
    assert.match(await result.innerText(), /Investment gain\s*\+€422.80/i);
  });

  test(`stale Retirement shows the covered gain before contributors at ${viewport.width}px`, async t => {
    const page = await browser.newPage({ viewport });
    t.after(() => page.close());
    await page.goto(entry + "?hierarchy=gain&state=stale");
    const result = page.getByRole("region", { name: /2 Dec 2026 · All accounts/ });
    await result.waitFor();
    assert.match(await result.innerText(), /\+€218\.00 · Brokerage only\s*1 of 2 accounts included/);
    assert.match(await result.innerText(), /Closing value\s+Brokerage only\s+€28,450\.00/);
    const exception = result.getByText(/Retirement activity is confirmed through 1 Dec/);
    const action = result.getByRole("button", { name: "Review Retirement import" });
    const contributors = page.getByRole("region", { name: "What moved" });
    const review = await page.getByRole("main").ariaSnapshot();
    assert.match(review, /button "Review Retirement import"[\s\S]+heading "What moved"/);
    const exceptionBox = await exception.boundingBox();
    const actionBox = await action.boundingBox();
    const contributorsBox = await contributors.boundingBox();
    assert.ok(exceptionBox.y > 0 && actionBox.y + actionBox.height <= viewport.height);
    assert.ok(actionBox.y + actionBox.height <= contributorsBox.y);
    assert.ok(await action.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.bottom - 1));
    }));

    await page.getByRole("button", { name: "Hide balances" }).focus();
    await page.keyboard.press("Tab");
    assert.ok(await action.evaluate(el => document.activeElement === el));
    await page.keyboard.press("Enter");
    const source = page.getByRole("dialog", { name: "Retirement" });
    await source.waitFor();
    assert.match(await source.innerText(), /Source · Wed,? 2 Dec/i);
    assert.match(await source.innerText(), /Activity confirmed through\s+Tue,? 1 Dec 2026/i);
    await page.keyboard.press("Escape");
    assert.ok(await action.evaluate(el => document.activeElement === el));
  });

  test(`unconfirmed cash movements show only the verified close at ${viewport.width}px`, async t => {
    const page = await browser.newPage({ viewport });
    t.after(() => page.close());
    await page.goto(entry + "?hierarchy=gain&state=flows");
    const result = page.getByRole("region", { name: /2 Dec 2026 · All accounts/ });
    await result.waitFor();
    assert.match(await result.innerText(), /Gain pending\s+Closing value\s+Verified\s+€48,250\.00/);
    const exception = page.getByRole("region", { name: "Needs attention" });
    assert.match(await exception.innerText(), /Confirm Brokerage cash movements/i);
    assert.match(await exception.innerText(), /today's movements came from outside your portfolio/i);
    const review = await page.getByRole("main").ariaSnapshot();
    assert.match(review, /heading "Needs attention"[\s\S]+heading "What moved"/);
    const action = exception.getByRole("button", { name: "Review movements" }).first();
    const actionBox = await action.boundingBox();
    const contributorsBox = await page.getByRole("region", { name: "What moved" }).boundingBox();
    assert.ok(actionBox.y > 0 && actionBox.y + actionBox.height <= viewport.height);
    assert.ok(actionBox.y + actionBox.height <= contributorsBox.y);
    await result.getByText("How this adds up", { exact: true }).click();
    assert.match(await result.innerText(), /Confirm today's cash movements to see how the day reconciles/);
    assert.doesNotMatch(await result.innerText(), /Opening value|External cash flow/);
  });
}
