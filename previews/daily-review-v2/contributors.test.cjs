const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");

const entry = pathToFileURL(join(__dirname, "index.html")).href;
let browser;
before(async () => { browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || "chrome" }); });
after(async () => { await browser?.close(); });

const topFour = ["Nvidia, +€240.00", "Tesla, −€184.80", "Vanguard S&P 500 ETF, +€154.00", "Astera Labs, +€136.80"];

test("the four largest contributors and the signed remainder account for the expanded sample", async t => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  t.after(() => page.close());
  await page.goto(entry + "?hierarchy=gain");
  const movers = page.getByRole("region", { name: "What moved" });
  const contributors = movers.getByRole("button", { name: /, [−+]?€/ });
  const remainder = movers.getByText("7 other holdings · +€76.80", { exact: true });
  const names = () => contributors.evaluateAll(rows => rows.map(row => row.getAttribute("aria-label")));
  await movers.getByRole("button", { name: topFour[0] }).waitFor();
  assert.deepEqual(await names(), topFour);
  await remainder.click({ timeout: 2000 });
  const expanded = await names();
  assert.deepEqual(expanded.slice(0, 4), topFour);
  assert.equal(expanded.length, 11);
  const cents = label => {
    const [sign, amount] = label.match(/[+−]€([\d.,]+)$/);
    return (sign.startsWith("−") ? -1 : 1) * Number(amount.replace(/[,.]/g, ""));
  };
  assert.equal(expanded.slice(4).reduce((sum, label) => sum + cents(label), 0), 7680);
  assert.equal(expanded.reduce((sum, label) => sum + cents(label), 0), 42280);
  await remainder.click();
  assert.deepEqual(await names(), topFour);
});

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  test(`open and return from dated holding evidence at ${viewport.width}px`, async t => {
    const page = await browser.newPage({ viewport, hasTouch: viewport.width === 390 });
    t.after(() => page.close());
    await page.goto(entry + "?hierarchy=gain&day=2026-12-02&account=all");
    const movers = page.getByRole("region", { name: "What moved" });
    const vanguard = movers.getByRole("button", { name: topFour[2] });
    const astera = movers.getByRole("button", { name: topFour[3] });
    const remainder = movers.getByText("7 other holdings · +€76.80", { exact: true });
    const drawer = page.getByRole("dialog", { name: "Vanguard S&P 500 ETF" });
    const evidence = drawer.getByRole("button", { name: "View evidence" });
    const isFocused = async locator => locator.evaluate(el => el === document.activeElement);
    if (viewport.width === 390) {
      await astera.focus();
      await page.keyboard.press("Tab");
      assert.ok(await isFocused(remainder));
      await page.keyboard.press("Space");
      await page.keyboard.press("Tab");
      assert.ok(await isFocused(movers.getByRole("button", { name: "Microsoft, +€110.00" })));
      await vanguard.focus();
      await page.keyboard.press("Enter");
    } else {
      await remainder.click();
      await vanguard.click();
    }
    await drawer.waitFor();
    assert.match(await drawer.innerText(), /Holding · Wed 2 Dec · All accounts/i);
    assert.match(await drawer.innerText(), /Today's contribution\s*\+€154\.00/i);
    assert.match(await drawer.innerText(), /By account\s*Brokerage[^+]*\+€108\.00\s*Retirement[^+]*\+€46\.00\s*Why it moved\s*Price change\s*\+€154\.00\s*Currency\s*€0\.00/i);
    assert.equal(await drawer.getByText("Closing price", { exact: true }).first().isVisible(), false);
    if (viewport.width === 390) {
      assert.ok(await isFocused(drawer.getByRole("button", { name: "Close" })));
      await page.keyboard.press("Tab");
      assert.ok(await isFocused(evidence));
      await page.keyboard.press("Space");
    } else {
      await evidence.click();
    }
    assert.match(await drawer.innerText(), /Closing price\s*625\.00 USD · 2 Dec 2026/i);
    assert.match(await drawer.innerText(), /Opening price\s*621\.15 USD · 1 Dec 2026/i);
    assert.match(await drawer.innerText(), /Price source\s*Regular-session close \(sample\)/i);
    assert.match(await drawer.innerText(), /USD\/EUR\s*0\.8000 · 2 Dec 2026/i);
    assert.match(await drawer.innerText(), /Opening USD\/EUR\s*0\.8000 · 1 Dec 2026/i);
    assert.match(await drawer.innerText(), /FX source\s*Sample USD\/EUR rate/i);
    if (viewport.width === 390) await page.keyboard.press("Escape");
    else await drawer.getByRole("button", { name: "Close" }).click();
    await drawer.waitFor({ state: "hidden" });
    await page.waitForFunction(label => document.activeElement.getAttribute("aria-label") === label, topFour[2]);
    assert.ok(await page.getByRole("region", { name: /2 Dec 2026 · All accounts/ }).isVisible());
    assert.equal(await movers.getByRole("button", { name: /, [−+]?€/ }).count(), 11);
    if (viewport.width === 390) {
      const microsoftLabel = "Microsoft, +€110.00";
      await movers.getByRole("button", { name: microsoftLabel }).focus();
      await page.keyboard.press("Enter");
      await page.getByRole("dialog", { name: "Microsoft" }).waitFor();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.getByRole("button", { name: "Hide evidence" }).waitFor();
      await page.keyboard.press("Escape");
      await page.waitForFunction(label => document.activeElement.getAttribute("aria-label") === label, microsoftLabel);
    }
  });
}

test("Retirement's stale import leaves only Brokerage contributors and no remainder", async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  t.after(() => page.close());
  await page.goto(entry + "?hierarchy=gain&state=stale");
  const movers = page.getByRole("region", { name: "What moved" });
  const vanguard = movers.getByRole("button", { name: "Vanguard S&P 500 ETF, +€108.00" });
  await vanguard.waitFor();
  assert.deepEqual(await movers.getByRole("button", { name: /, [−+]?€/ }).evaluateAll(rows => rows.map(row => row.getAttribute("aria-label"))), ["Microsoft, +€110.00", "Vanguard S&P 500 ETF, +€108.00"]);
  assert.equal(await movers.getByText(/other holdings?/).count(), 0);
  await vanguard.tap();
  const drawer = page.getByRole("dialog", { name: "Vanguard S&P 500 ETF" });
  assert.match(await drawer.innerText(), /Holding · Wed 2 Dec · Brokerage\s*Vanguard/i);
  assert.match(await drawer.innerText(), /By account\s*Brokerage[^+]*\+€108\.00/i);
  assert.doesNotMatch(await drawer.innerText(), /Retirement/);
});
