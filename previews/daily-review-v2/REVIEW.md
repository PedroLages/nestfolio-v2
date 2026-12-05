# Daily Review — design review and v2 rationale

Reviewed: `previews/daily-review/` (index.html, review.js, fixtures.js, styles.css, fixtures.test.cjs).
Prototype: `previews/daily-review-v2/` reuses `../daily-review/fixtures.js` without changes, so every number and all 17 scenarios match the original.

## What the current preview gets right (keep all of it)

- **The data is honest.** It uses integer cents, keeps coverage per metric ("Across 1 of 2 accounts"), treats internal transfers differently from external flows, and reconciles opening + flows + gain = close. Most retail trackers don't do this; it's Nestfolio's moat.
- **The engineering is solid.** Request numbering prevents stale responses from overwriting newer ones, selection lives in the URL with `pushState`/`popstate`, focus goes back to whatever opened a dialog, there's a live region, and fixtures are tested.
- **Failures are covered:** stale source, missing quote, missing FX rate, unverified flows, pending close, revoked access, empty workspace, history and evidence errors.

The problems are about the product and the interface. The model is fine.

## Findings, ranked by impact

### P0 — trust and correctness of what the user sees

1. **A partial total can pass for the full total.** In `stale`, `quote` and `fx`, the hero shows a big "Closing portfolio value €28,450.00" with a small gold "Across 1 of 2 accounts". At a glance that reads as "my portfolio fell €18k". A partial sum must *look* partial (a badge in the number's style, the excluded account named, and its last confirmed value shown next to it).
2. **Mixed bases in the statement.** In `quote`/`fx`, *Opening value* covers 2 accounts (€47,010) while *Closing value* covers 1 (€28,450), side by side. Every figure on the card needs the same basis. v2 builds the bridge only from accounts where opening, flows, gain and close are all known.
3. **Gold means two things.** The closing value is gold (`--gold`), and so is every warning (`.coverage`, `.issue-copy`, `.notice`). The most important number shares a colour with "something is wrong". v2 keeps amber for warnings only and shows the headline number in plain ink.
4. **"Unavailable" in 52px serif.** When gain can't be computed, the biggest word on screen is "Unavailable". Say what's known, why the rest is missing, and what to do about it.

### P1 — the page doesn't answer the user's question

5. **No headline answer.** The daily question is "How did I do today, and why?" The page opens with an H1 "Daily review" (the largest text on screen, 48px) and then two numbers with equal weight. There's no **% return**, no sentence, and no top driver.
6. **The differentiator is hidden.** The one thing competitors get wrong, that a deposit isn't gain, sits in a collapsed `<details>` as a text equation. It should be a visible bridge: Opening → Money in/out → Market → Closing.
7. **Contributions are cut to 3** with bars capped at 50% width, and there's no price % and no account attribution. A big loser can fall off when gainers dominate.
8. **No FX story for a EUR investor holding USD assets.** The fixtures already carry price and FX for both the opening and closing days. Splitting contribution into *price effect* and *currency effect* is cheap and very valuable (Sharesight charges for it). v2 shows it in the holding drawer.

### P2 — interaction cost

9. **There's no "previous day / next day".** Stepping back one day is the main action in a daily review, and today it takes trigger → modal → pick → **Apply**. v2 adds a ‹ date › stepper, ←/→ keys, single-click calendar selection and a "Latest" jump.
10. **Account scope is a modal for 3 options.** A segmented control shows all three at once, each with a status dot.
11. **The chart costs up to 30 tab stops.** Each point is a `<button>`. A chart should be a single focus target with arrow-key navigation (roving cursor), plus an optional data table.
12. **Chart gaps fall to the bottom.** Missing days are drawn at `y = 97%`, so they look like crashes. v2 breaks the line and puts an amber marker at the top edge instead.
13. **There's no y-axis**, only "€X high". Readouts sit below the chart instead of under the cursor.
14. **Controls are duplicated.** The holdings sort has both a `<select>` and header buttons, and the headers have no `aria-sort` or direction cue. "View dated values" puts two buttons on every row.
15. **Evidence is nested `<details>` inside `<details>` inside a dialog**, three levels deep.

### P3 — polish and product chrome

16. **The developer fixture picker is in product chrome** (bottom of the sidebar). v2 moves it to a floating "Prototype" panel.
17. **Unicode glyph icons** (▤ ▥ ⌄ ←) and 40px bordered boxes on every link make it feel like an admin tool.
18. **Copy is jargon:** "Net external cash flow", "Reporting boundary", "Opening boundary", "Supported by 0 of 2 accounts". v2 uses plain labels and keeps the precise terms in the evidence drawer.
19. **No privacy mode** (hiding balances), which users of comparable apps expect.
20. **Mobile hides navigation entirely.** At 740px and below the nav is `display:none`, so Holdings is only reachable through a link. v2 uses a bottom tab bar.
21. **The sidebar has no icon-only collapse**, which the app shell supports. v2 adds it.

## v2 structure

1. **Header:** date stepper with calendar popover, scope segmented control with per-account status dots, privacy toggle.
2. **Hero:** a one-sentence story; closing value with cents de-emphasised; day change in € and %; a data-health badge. A partial basis is labelled as partial everywhere.
3. **Needs attention** (only when relevant): what's wrong, what it affects, and an action.
4. **Bridge:** Opening → Money in/out → Market → Closing, with a proportional change bar.
5. **What moved:** every holding ranked by contribution, with a diverging bar, price % and accounts.
6. **History:** value line or daily-gain bars, honest gaps, crosshair tooltip, one-stop keyboard navigation; click a day to open it.
7. **Accounts:** each account's value, change and source freshness, and a way to drill into that scope.
8. **Holding drawer:** contribution split into price effect and currency effect, a per-account breakdown, and flat evidence facts.

Shortcuts: `←`/`→` change day, `T` jumps to latest, `H` hides balances, `?` opens help.

## Not built (needs data the fixtures don't have)

- A benchmark comparison (vs MSCI World / S&P 500 in EUR).
- Allocation drift and dividends/income.
- Time-weighted vs money-weighted return toggles for longer ranges.

## Round 2: fixes from the v2 UI/UX review

| # | Issue | Fix |
|---|-------|-----|
| 1 | Chart tooltip ran text together and covered the card subtitle | Each piece of the tooltip is on its own line, and the tooltip sits inside the chart next to the cursor |
| 2 | Axis labels weren't round (€262.5, €46.3K) | Ticks use steps of 1 / 2 / 2.5 / 5 × 10ⁿ euros (€0 / €100 / €200, €46K / €47K) |
| 3 | Sidebar tooltips duplicated the visible labels | Sidebar tooltips only appear when it's collapsed to icons |
| 4 | Days before tracking began looked like errors on the Gain chart | Those days show a quiet grey stub labelled "Not tracked yet"; amber is kept for real data problems |
| 5 | Stale-account warning appeared twice | The summary card's "left out" box gives the specific reason and the action; the attention card only shows issues the summary doesn't cover |
| 6 | "Deposit 81% · Market 19%" was misleading, especially with mixed signs | Bars for money in/out, market and net change, shown as amounts; the bars use a centre axis only when the signs differ |
| 7 | The sentence repeated the figures below it | Figures come first; the sentence now explains why (main driver, biggest drag, deposits) |
| 8 | Prototype pill covered data | Sits at the bottom of the sidebar; becomes a dot when the sidebar is collapsed and on mobile (moved into the tab bar area) |
| 9 | Centred bars wasted half the width | Bars start from the left, are scaled to the biggest move and coloured by sign |
| 10 | Accounts card was a second scope selector | Renamed "By account"; it's a breakdown with each account's share of the total, and links to the source when there's an issue |
| 11 | Holdings couldn't be sorted on mobile | A sort menu next to the search box |
| 12 | "Weight" and "Closing value" duplicated each other | One "Value · weight" column; unpriced holdings are labelled and left out of the weights |
| 13 | The faint grey failed contrast (3.6:1) | Changed to #8193ab: 5.0–6.0:1 on every surface |
| 14 | Opening a day that hasn't closed replaced the whole page | Shows the latest verified close with a slim "hasn't closed yet" banner |
| 15 | "All 3 →" was vague | "See all N holdings" |
| 16 | The design had no signature | Instrument Serif (OFL licence, `assets/`) for the headline figure |
| 17 | "Latest" disappeared on small phones | A short date format keeps "Latest" in view; a "Jump to latest close" button at the top of the calendar |

## Coverage and phone follow-up

- The headline, explanation, contributor list, and contributor detail use the accounts covered by investment gain. The full holdings view and issue evidence remain available for the selected review scope.
- Closing value and investment gain show their own coverage. The bridge labels the change in closing value **Balance change**. During an account or date change, retained figures keep their previous date and scope and their drill-downs are disabled.
- Phones use an account sheet. The headline values, missing account, reason, and evidence action fit above the bottom navigation at 320 × 640 in the stale and missing-price fixtures.

Verified in Chrome at 1440 × 1000, 390 × 844, and 320 × 640. Both incomplete fixtures show a €28,450.00 Brokerage close and +€218.00 Brokerage gain, driven by Microsoft at +€110.00 and Vanguard at +€108.00. The missing Apple quote leaves its independent FX observation visible in evidence.
