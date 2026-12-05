# Daily Review v4 — "Porcelain ledger"

Source files of the Design canvas: https://claude.ai/artifact/KhgziFAvq4EW8DKDKe7Gxm
(snapshot of version 1796477438-b158, 5 Dec 2026).

| File | Board | Size |
|---|---|---|
| `Main.dc.html` | Today · desktop (interactive: day calendar and stepper, account picker, hide balances, holdings search) | 1440 × 2660, fluid |
| `Holdings.dc.html` | Holdings · desktop (interactive: accounts, sort, filter, search, expandable rows, hide balances, theme) | 1440 × 1800, fluid |
| `Activity.dc.html` | Activity · desktop (interactive: accounts, Show filter, expandable rows, hide balances, theme; unconfirmed-deposit specimen) | 1440 × 2200, fluid |
| `Accounts.dc.html` | Accounts · desktop (interactive: source and evidence per account, hide balances, theme; eight not-up-to-date states) | 1440 × 2520, fluid |
| `Performance.dc.html` | Performance · desktop (interactive: period 1M/3M/YTD/1Y/Since 30 Nov, chart hover and arrow keys, table view, sortable contribution, hide balances, theme; 12-month sample history) | 1440 × 2700, fluid |
| `Settings.dc.html` | Settings · desktop (interactive: section list, profile, passkeys, connected accounts, notification channels, display, exports, delete workspace; theme shared with the header) | 1440 × 2960, fluid |
| `ContributionField.dc.html` | What moved · interactive (embedded in `Main`, and in `Phone` with `compact`) | 1280 × 940 |
| `Phone.dc.html` | Today · phone (interactive: swipe the card between days, calendar and account bottom sheets, compact What moved, hide balances) | 390 × 844, scrolls inside |
| `PhoneConfirm.dc.html` | Confirm a deposit · phone (two-step, interactive) | 390 × 844 |
| `SignIn.dc.html` | Sign in · desktop, page "Sign in & onboarding" (interactive: the whole sign-in, create-workspace and first-account state machine; prototype strip starts it from any state; theme) | 1440 × 1180, fluid |
| `SignInPhoneQR.dc.html` | Sign in · phone passkey (QR) · desktop: imports `SignIn` with `start="phoneqr"`, page "Sign in & onboarding" at x 6640 | 1280 × 1420, fluid |
| `SignInCard.dc.html` | Component: the one card every auth screen uses (props `step`, `error`, `mode`, `email`, `theme`, `compact`, `links`, `returnTo`, `onStep`, `nonce`) | 460 × 720 |
| `AccountMenu.dc.html`, `SampleBanner.dc.html` | Components: header account menu (signed in) or sample chip + Sign in (sample); the slim sample banner | 360 × 340, 1280 × 56 |
| `AuthPhone.dc.html`, `PhoneAuth*.dc.html` | Phone shell (prop `screen`) and the 16 phone screens + 16 dark, linked as a prototype | 390 × 844 |
| `AuthFlow.dc.html` | Flow map: every path and where each error returns to (separate placed elements) | 2880 × 1840 |
| `MainSample.dc.html` | Today opened as the read-only sample (`session="sample"`) | 1440 × 2720, fluid |
| `System.dc.html` | Design language | 860 × 1280 |
| `*Dark.dc.html` | Dark theme of each board above (`MainDark` and `ContributionFieldDark` are wrappers that open the light file in dark) | same |
| `canvas.json` | Canvas index: board positions, titles, notes | |
| `tools/` | `themeify.py IN OUT` (light Main with hex colours → Main with the runtime theme switch), `todark.py IN OUT` (light → dark hex map; still the source of every dark value), `contrast.py` (WCAG AA check), `run.js FILE [state…]` (runs a board's script), `runact.js FILE [state…]` (the same for Activity), `runacc.js FILE [state…]` (the same for Accounts, checks loop keys too), `runperf.js FILE [stateJSON…]` (Performance: figures for every period, unresolved holes incl. loop keys), `runauth.js FILE [stateJSON…]` (SignInCard: words and actions of every step and error, preview figures, unresolved holes), `flowmap.py` (writes AuthFlow from a coordinate table; arrows land on card edges per diagrams.md), `layout.py CANVAS.json` (adds the auth page, its boards and notes to an index) | |

The `.dc.html` files are Design-canvas components (they load the canvas runtime `support.js`), so they
render inside the canvas, not when opened straight in a browser. Every figure comes from
`previews/daily-review/fixtures.js` (`portfolio` scenario; `flows` for the confirm flow).

## Day calendar (this version)
- A review of closed days, not a scheduler. Pickable: 30 Nov (starting value, no gain), 1 Dec (totals by
  account; the €300 Retirement → Brokerage transfer is never counted as gain), 2 Dec (full detail).
  3 Dec is still closing and can't be picked. Weekends and the 26 Nov US holiday have no prices.
- Cells show the day's result in whole euros with ▲/▼ (colour is never the only signal). In hide mode the
  amount is masked and the arrow stays (`▲ •••`), matching the % that stays visible in the hero.
- Keyboard: ←/→ in the header stepper skip to pickable days; in the grid arrows, Home/End, PageUp/PageDown,
  Enter, Esc; Tab stays inside the dialog. `[` `]` still switch accounts.
- Holding logos: AAPL, MSFT, SPCX, TSLA and VOO use the files in `previews/dashboard/assets/` (uploaded to the canvas;
  the `LOGO` map in `Main` and `ContributionField` holds their canvas addresses and an inset per mark). Logo chips
  stay white in both themes. Other holdings keep letter monograms.
- Quick periods (1W · MTD · YTD) are deliberately not in this version.

## Dark palette (all text passes WCAG AA)
- Surfaces: page `#0E1013`, card `#16191E`, raised `#1C1F25`, statement panel `#20242A` + edge `#343A43` + top inner light.
- Text: primary `#F4F5F1`, body `#D5D8DD`, secondary `#A9AEB6`; hairlines `#2A2E35` / rows `#23272E`.
- Roles: gain `#3ECF8E` (soft `#7BE3B3`), loss `#FF5E45`, moved text `#B3A6FF` / fill `#8B78FF`, waiting `#F5C26B`.
- Calendar: pending (closing) days are graphite with a dashed edge, never amber; no-price stripes `#F0F1EC` (dark `#191C21`).
- Contribution field: strong `#3ECF8E` / `#E8704A` (labels `#062A1B` / `#1F0801`), small `#1D5A41` / `#7A3826` (labels `#BFF2DA` / `#FFD9CB`).

## Palette fixes (5 Dec, approved)
- Loss is a vivid vermilion, darker than gain so they differ in lightness, not just hue: light `#B8300A`
  (was `#C23D12`, L* 42 vs gain 45, AA 6.1), dark and on ink `#FF5E45` (was `#FF9A78`, L* 61 vs gain 75, AA 5.8).
  Protanopia distance from gain: light ΔE 26, dark ΔE 25 (dark was 9). A true red was rejected: closer to gain for
  colour-blind users and reads as an error.
- Focus is an ink ring (`#0E1013`; `#F4F5F1` on dark surfaces and the statement panel). Violet only means money moved.
- Waiting/pending is graphite + dashed edge on light surfaces (amber collided with loss for deuteranopia, ΔE 3.5).
  Amber `#F5C26B` stays only for "needs you" on ink.
- No chromatic brand accent; accounts stay colourless (monogram tiles).

## Colour theme switch (5 Dec)
- `Main` has a Light / Dark / Match system control at the right of the header (radio group, arrow keys,
  Home/End; the chosen one is ink-filled). Match system follows `prefers-color-scheme` live. The board's
  `theme` prop (light/dark/auto) sets where it starts; the light board starts light.
- Every colour that `todark.py` swaps is now a CSS variable on `.nf`: `--p-xxxxxx` on the page, `--h-xxxxxx`
  inside the statement panel, plus `--h-panel` (the dark panel edge) and `--p-area` (chart fill opacity).
  Light and dark values sit in two blocks in `<helmet>`; dark values are todark's maps, and resolving the
  variables reproduces the old light and dark boards exactly. `fill`/`stroke` attributes moved into `style`,
  because SVG attributes can't hold `var()`. Logo chips stay white.
- What moved follows the switch (`theme="{{themeName}}"`).
- `MainDark` is no longer generated: it imports `Main` with `theme="dark"`, so the two can't drift. To change a
  colour in Main, edit the hex in the variable blocks, not inline. Phone still uses the todark copy.
- `contrast.py` covers the new control (idle icon and chosen state, both themes): all 36 pairs pass AA.

## Holdings page (5 Dec)
- New board `Holdings.dc.html`, with `HoldingsDark.dc.html` as a wrapper that opens it in dark. The Holdings tab on
  Today links to it, and its Today tab links back.
- All figures come from `previews/daily-review/fixtures.js` (portfolio scenario): quantity × USD close ×
  USD/EUR 4/5, rounded the same way as `positionsAt()`. Totals match Today: €77,928.40, day +€422.80 (+0.55%),
  since 30 Nov +€714.20 (+0.93%, time-weighted, with half of each day's external flow in the base, like `dayRet`).
- Layout: total and positions count with the price date and the FX rate; four tiles (invested, cash, day, since
  tracking started); "Where your money sits" (one 100% bar in neutral greys, so gain and loss colours stay
  reserved for change; cash is hatched), plus three computed facts (largest position and top-three share, USD
  exposure, ETF share); positions table (holding, quantity, price and day move, value, weight, day, since 30 Nov)
  with a total row.
- Interaction: account switch (radio group, arrow keys), Stocks/ETFs filter, search, sortable columns
  (`aria-sort`), a row opens the accounts holding it, its three closes, how the value is worked out, and a
  cost-basis empty state. Hovering the bar highlights the row.
- Honesty: there is no cost basis in the fixtures, so there's no total-return figure. Cash never shows a gain.
  Hide balances masks euros and keeps percentages.
- Under 860px the table keeps holding, value and day; rows stay at least 44px tall.

## Visual check (5 Dec, morning)
- Holdings checked in light, dark and at 390px. Fixed: the page scrolled sideways on phones (the account switcher
  now fills the width, without the BR/RT tiles); the header no longer stays pinned under 860px; account
  badges hide on phones so the VOO row doesn't overlap; the row chevron moved to the left of the holding; the cash
  row reads "Euro cash" with BR/RT tiles; shorter tile notes.
- Today: the "What today's numbers rest on" list had a stray quote in its `<li>` style since before this session,
  so ticks sat above the text; fixed. `componentDidUpdate` now tolerates a missing previous state, which only
  happens when another board imports Main (the dark wrapper).
- Your hand edit on Today (account cards 327 × 156) is kept.

## Activity page (5 Dec)
- New board `Activity.dc.html` at x 5340, with `ActivityDark.dc.html` (wrapper, `theme="dark"`) below it at y 3060. The Activity
  tab on Today and on Holdings now links to it. Title note and a blue sticky explain it on the canvas.
- The question it answers: how much of the change is money you moved, and how much is the market? Hero sentence: "You
  added €1,000.00. The market added €714.20." with €76,214.20 → €77,928.40, +0.93% time-weighted, and "58% of the growth
  is your own money". Per account: Brokerage +€1,300.00 moved / +€648.45 market (€40,085.55 → €42,034.00); Retirement
  −€300.00 / +€65.75 (€36,128.65 → €35,894.40: lower, yet it lost nothing).
- "Where the change came from": one diverging scale, zero line, for Since 30 Nov, 2 Dec and 1 Dec. Money moved is violet
  **with stripes** (so it doesn't rely on colour), market is gain/loss. Every bar row also prints both numbers.
- "Everything that happened", newest first: 3 Dec still closing (graphite, dashed, not openable), 2 Dec deposit
  LINK-042 + market result, 1 Dec transfer + result, 30 Nov tracking started. Across all accounts the transfer is one
  matched row (CSV-014 ↔ LINK-041, "Between your accounts", nets to €0); in one account it's a violet money in/out
  leg, as `treatment()` says. Rows open: source, reference, cash before → after, how it's counted, the
  open + moved + market = close sum, the day's biggest four moves, a link to Today. Show: All / Money moved / Day results.
- Side: Totals since 30 Nov (money in, money out, between accounts, market, trades and dividends: none), Cash after
  each close (Brokerage below zero all three days), and How Nestfolio counts it.
- "Other states this page handles", each labelled with its fixtures scenario: Unverified cash flows (the 2 Dec deposit
  unconfirmed; picking an answer shows the consequence), Holding evidence and sale (sold 1 ASML for €720.00 at a
  €700.00 open, +€20.00 market), New private workspace (empty).
- Every figure is computed in the board from the fixture quantities, closes, cash and events (same `valueC` rounding as
  Holdings), and matches Today and Holdings: 1 Dec +€291.40 (+0.38%), 2 Dec +€422.80 (+0.55%).
- Visual check: light, dark, 390 and 330 px. Fixed: cash table collided with names in the side column; chevron kept its
  grid cell on phones (inline display beat the media rule); bar rows stack on phones; account switch shortens to
  "All" under 420 px; specimen and detail grids use `min(…, 100%)`, so no sideways scroll at 330 px; signs no longer
  wrap away from amounts (U+2060); segment buttons 44 px on phones.
- `contrast.py`: 14 new pairs (violet on white, porcelain, panel and soft violet; dark equivalents; detail-panel
  gain/loss/secondary). All 50 pass AA. Violet and dashed-edge marks pass 3:1 as non-text.

## Accounts page (5 Dec)
- New board `Accounts.dc.html` at x 6860, with `AccountsDark.dc.html` (wrapper, `theme="dark"`) below it at y 3060. The Accounts
  tab on Today, Holdings and Activity now links to it (it was `href="#"`). Title note and a blue sticky explain it on the canvas.
- The question it answers: where does each account's number come from, and can I trust it today? Ink panel: €77,928.40 in
  2 accounts, day ▲ +€422.80 (+0.55%), +€1,000.00 moved and ▲ +€714.20 market since 30 Nov (+0.93% time-weighted); a
  "Needs you" box (nothing right now; 3 Dec still closing); one neutral split bar, Brokerage solid 53.9%, Retirement hatched 46.1%.
- One card per account (monogram tile, no colour): value, Wed 2 Dec result, "Confirmed through Wed 2 Dec", the since-30-Nov
  split on one shared diverging scale (violet striped = moved, green/red = market), a plain-words reading, holdings vs euro cash,
  "Source and evidence" (source, reporting boundary, references with amounts, cash at each close, required from you, and the
  start + moved + market = close sum), links to Holdings and Activity.
  Brokerage €42,034.00, ▲ +€467.60 (+1.14%), €40,085.55 → €42,034.00, +€1,300.00 moved, ▲ +€648.45 (+1.59%), 67% of the rise is
  own money; holdings €42,116.47, cash −€82.47 (below zero at all three closes). Retirement €35,894.40, ▼ −€44.80 (−0.12%),
  €36,128.65 → €35,894.40, −€300.00 moved, ▲ +€65.75 (+0.18%): lower, yet it lost nothing; holdings €32,061.93, cash €3,832.47.
- Side by side: both accounts and All accounts (value, share, day, moved, market, time-weighted); the €300 transfer shows in
  both rows and cancels in the total. Every close on record: days × accounts, 3 Dec as dashed graphite "Closing".
- "When an account isn't up to date", each card named with its fixtures scenario: Retirement stale (1 Dec close €35,939.20,
  last import 2 Dec 07:40 Amsterdam, total across 1 of 2 accounts), Missing Apple quote, Missing USD/EUR rate (AAPL $212.50
  recorded), Unverified cash flows (LINK-042 links to the Confirm a deposit board), Awaiting first data (Open connection),
  Private workspace (amounts ×2, same %), New private workspace, Workspace access revoked. "Needs you" is amber on ink,
  waiting is graphite with a dashed edge. Wording follows `issueDescription()` and `showSource()` in review.js.
- Visual check: light, dark, 390 and 330 px, no sideways scroll. Fixed during the check: open evidence on one card left a hole
  beside the other (cards now top-aligned, evidence closed by default); a square legend mark read as a checkbox (now a tick);
  the table dropped the day column at 390 (now kept; mono tiles hide under 420 px instead); "Money you moved" wrapped to three
  lines at 330 (label nowrap, note on its own line).
- `contrast.py`: 10 new pairs (amber on ink chip, hero text on ink and on the lifted dark panel, Needs-you box note). All 60 pass AA.

## Performance page (5 Dec)
- New board `Performance.dc.html` at x 8380, with `PerformanceDark.dc.html` (wrapper, `theme="dark"`) below it at y 3060. A
  Performance tab after Accounts on Today, Holdings, Activity and Accounts links to it (the nav wraps on phones; fits at 330 px).
  Title note and a blue sticky explain it on the canvas.
- The question it answers: how did my investments do (time-weighted), and how did my money do (money-weighted)? The two differ
  only because money moved, and the hero says why in one sentence with numbers. Opens on 1Y, the period where the gap shows.
- **Sample history, Performance only.** `fixtures.js` gains `historyScenario()` (listed in `performanceScenarios`, not in the
  review picker): a seeded mulberry32 generator, arithmetic only (no exp/log, so every engine agrees), that walks 12 months of
  closes back from the real 30 Nov closes, quantities and cash. Days: Mon 1 Dec 2025 → Mon 30 Nov 2026, weekdays only, US holidays
  removed (26 Nov too). Brokerage deposits €1,000 around the 2nd (LINK-028…040), Retirement contributes €400 around the 15th
  (CSV-002…013), each buys VOO the same day at the close (cost = change in rounded value, so a buy never shows as gain); one
  Brokerage withdrawal of €2,500 on 14 Aug; VOO pays $1.78 a share quarterly into cash (counts as market result, credited to VOO).
  USD/EUR stays 0.80 throughout. Market drift slides mid-Feb → early Apr, recovers by late May; noise is demeaned so the shape is
  set, not luck. The board carries the same code between `HISTORY-GEN:BEGIN/END`; `previews/daily-review/performance-board.test.cjs` checks the text is
  identical, the outputs are deep-equal, 30 Nov lands exactly on the fixtures, quantities never fall going forward, and the
  real-day figures below. 5 of 5 tests pass. Today, Holdings, Activity and Accounts are unchanged and still claim nothing before 30 Nov.
- Figures (all accounts). Since 30 Nov: +0.93% time-weighted, +0.93% money-weighted, +€1,000.00 moved, ▲ +€714.20 market;
  Brokerage +1.59%, Retirement +0.18%; €76,214.20 / €76,505.60 / €77,928.40 at the three closes. 1Y (sample): +19.89% vs +19.04%,
  €52,300.22 → €77,928.40, +€14,300.00 moved, +€11,328.18 market, VOO +15.13% (+4.76 points); worst fall −10.06% (Tue 17 Feb →
  Tue 7 Apr, back Tue 28 Apr, 21 days after the low). YTD +20.54% vs +19.40%. 1M −4.78%, 3M −4.79%.
- Methods: time-weighted chains daily market result ÷ (open + half the day's external flow), as Today. Money-weighted is
  Modified Dietz over the period (each flow weighted by the share of calendar days it was invested, mid-day), never annualised.
  Contribution by holding is linked (each day's holding result ÷ base × index so far), so points sum exactly to time-weighted.
  Drawdown is measured on the time-weighted index. Benchmark: VOO price plus its dividends, rebased to 0% at period start.
- Charts (dataviz rules): value line (ink) + market-only line (graphite, start value + cumulative market result), the gap filled
  striped violet = money moved; deposit/withdrawal marks in a lane under the plot; benchmark on one % axis; underwater sparkline.
  Sample stretch has a flat tint with an 8 px hatched band along its bottom edge (a full-plot hatch read as noise over the
  lines, fixed 5 Dec), lines at 70–80% and a "Sample history · generated" chip; a solid line and
  "Tracking starts · Mon 30 Nov" chip mark the start of real data. Plots measure themselves (ResizeObserver) so lines stay 2 px;
  crosshair + tooltip on pointer and on arrow keys/Home/End/PageUp/PageDown when focused; Show as table for the value series.
- Honesty: periods under a year say "Not annualised" (Since 30 Nov notes 2 days at +0.93% would read as about +220% a year).
  Hide balances masks euros and axis ticks, keeps percentages and points.
- Visual check: light, dark (switch and wrapper), 1440, 390 and 330 px, no sideways scroll. Fixed during the check: chart chips
  covered the top axis label (chips moved to the bottom band); empty drawdown sparkline when there was no fall (hidden);
  "Since 30 Nov" wrapped on its own row at 330 (period control is a 5-column grid with "30 Nov" under 420 px).
- `contrast.py`: 14 new pairs (axis labels over the hatch, chart chips, period control on ink, hero note and violet on ink,
  tooltip text, drawdown loss, axis labels on the sample tint). All 74 pass AA. Sample lines: ink at 70% ≥ 7:1, graphite at 80% ≥ 3.3:1 over a hatch stripe.

## Performance: benchmark picker, no sample marking (5 Dec, later)
- Sample-history marking removed from the page, as asked: no tint or hatched band, no "Sample history" or "Tracking starts"
  chips or line, no lighter pre-30-Nov lines, no hero note, no "sample" in tooltips, table or notes. The data is unchanged and
  still generated before 30 Nov; only the "How these numbers are worked out" card says so in one sentence.
- Against benchmarks: choose 2 to 4 of S&P 500 (VOO, with dividends), Nasdaq-100 (QQQ), MSCI World (URTH), Semiconductors (SMH),
  US bonds (AGG), Gold (GLD). Toggle chips (`aria-pressed`); the last two can't be removed and a fifth can't be added
  (`aria-disabled`, title says why). Default: S&P 500 + MSCI World.
- Form: one small chart per benchmark (your time-weighted line in ink, the benchmark in graphite) on one shared % scale,
  each headed by the gap in points. Not one chart with four coloured lines: the dataviz validator fails 5 categorical hues
  all-pairs (orange/yellow ΔE 12.4 normal vision, pink/aqua 4.4 deutan), and green, red and violet are already reserved
  for gain, loss and money moved. Each chart has its own crosshair, tooltip and arrow keys.
- Data: `historyScenario()` adds `bench` closes for QQQ, URTH, SMH, AGG and GLD (beta to the same market factor plus their
  own demeaned noise, drawn after all earlier draws, so every earlier figure is unchanged). `fixtures.js` gains `benchmarks`
  and `benchmarkCloses` (30 Nov, 1 Dec, 2 Dec; sample values, since the fixtures had none). The test checks the board
  offers the same six with the same closes and keeps 2–4 selected. 5 of 5 tests pass.
- 1Y: S&P 500 +15.13% (+4.76 points), Nasdaq-100 +19.03% (+0.86), MSCI World +8.58% (+11.31), Semiconductors +39.70% (−19.81),
  US bonds +3.25% (+16.64), Gold +14.03% (+5.86).
- Layout: benchmarks are now full width (2 to 4 charts in a row at 1440, stacked on phones); Worst fall moved into the right
  column above By account. Board height 2960. Checked light, dark, 1440 and 330 px; no sideways scroll.

## Performance: one benchmark allowed, coloured lines (5 Dec, later)
- Benchmarks: choose 1 to 4 (was 2 to 4). Only the last one left can't be removed; with one chosen its chart is taller (280 px,
  210 px on phones) and the "Ahead of n of m" count is dropped.
- Benchmark charts: your portfolio is blue, the benchmark orange (light `#1F6FD6` / `#E0621A`, dark `#338CED` / `#E76624`,
  CSS vars `--c-you` / `--c-bm`). Dataviz validator, both modes: CVD ΔE 27 (protan), normal vision 34, both ≥ 3:1 on their
  surface. They stay clear of the reserved roles: blue isn't used where the violet money band is (blue/violet fails, ΔE 12.4),
  and orange never shares a chart with loss red (orange/vermilion fails normal vision, 13.0). Value over time keeps ink +
  graphite for that reason. Your portfolio line is 2.25 px, the benchmark 2 px.
- Merged on top of the sign-in session's edit (AccountMenu in the header, SampleBanner, `session` prop): both kept.

## Performance: benchmarks Together view (5 Dec, later)
- A Separate / Together switch (radio group, arrow keys) beside the benchmark legend. Separate (default) keeps one small chart
  per benchmark; Together puts you and every chosen benchmark on one shared % axis.
- Together colours: you in blue (2.5 px), benchmarks in context grey (`--c-ctx` light `#878D95` 3.35:1, dark `#6E747D` 3.74:1,
  1.5 px), and one highlighted benchmark in orange, drawn on top. Never more than two hues at once, so the passing blue/orange
  pair still holds; four categorical hues would fail the CVD validator.
- Identity never by colour alone: end labels (name + return) at the right edge, pushed 18 px apart, tied to their line ends by
  leaders; tooltip lists all lines sorted by value; a ranked list under the chart (rank, name, return, your gap in points).
- Highlight: point at or focus an end label or a ranked row (temporary), click or tap to pin (`aria-pressed`). Under 520 px the
  end labels drop and the ranked list carries names; crosshair and arrow keys work as on the other charts.
- Checked light, dark, 1440 and 330 px, no sideways scroll; 5 of 5 tests pass. Board height unchanged (Separate is the default).

## Performance: a colour per benchmark (5 Dec, later)
- Four grey benchmark lines in Together couldn't be told apart, so each chosen benchmark now holds a colour slot:
  light rust `#9B4805`, gold `#B18E15`, teal `#139C96`, plum `#9A3289`; dark `#B95115`, `#B79420`, `#25AEA7`, `#A84D97`
  (`--c-s0`…`--c-s3`). With your blue they pass the dataviz validator all-pairs in both modes (light: CVD ΔE 12.6,
  normal 18.1, all ≥ 3:1; dark: CVD 11.7, normal 16.2, all ≥ 3:1), found by a search over hue and lightness: rust and gold
  differ in lightness, not hue alone. Green, red and violet stay reserved.
- Slots follow the entity: a benchmark keeps its slot while chosen; removing one never repaints the others; a new pick takes
  the first free slot. The chip shows the slot colour as a dot. The same colour is used in Separate and Together.
- Bringing one forward (hover, focus or tap a name) now fades the other benchmarks to 22% and your line to 55%, instead of
  greying everything. End labels, ranked list and tooltip keep identity off colour alone.

## Sign in and onboarding (5 Dec)
- New canvas page "Sign in & onboarding" (`pages`: review, auth). Existing boards keep no `page`; every new board and note has
  `"page":"auth"`, placed from x 0, y 0: SignIn (+ SignInDark below), components column at x 1520 (SignInCard, AccountMenu,
  AuthPhone, SampleBanner), flow map at x 1520 y 1300, MainSample at x 4480, phone row at y 3800 and its dark row at y 5064
  (16 × 470 px). Title notes and blue stickies explain each row and the decisions.
- Decisions built: no password field anywhere; passkey first, 6-digit email code as fallback; Apple and Google as plain labelled
  monochrome buttons (no marks we couldn't draw faithfully). Never reveals whether an email has an account ("If there's a
  workspace for this email, we've sent a code."; create mode: "If this email already has a workspace, the code signs you in to
  it."). Every auth screen ends with "Nestfolio only reads your accounts. It can't trade or move money." Explore sample needs no
  account (entry, locked, empty workspace, session ended). Sign-in returns to the page and day you were on (session ended →
  Holdings · Wed 2 Dec), not Today by default. Only you@example.com.
- SignInCard runs the state machine itself; the page drives it with props and hears `onStep`; the phone boards pass `links`
  (action → board) so each action becomes a prototype link and Play walks the row. Code: one real input under six boxes
  (`autocomplete="one-time-code"`, `inputmode="numeric"`, paste strips non-digits, submits at six), expires in 10:00, resend
  after 0:30 (plain ticking text, tabular figures). Any 6 digits sign in; 000000 is wrong (attempts left); the fifth wrong code
  pauses code sign-in for 15 minutes with a live countdown and the time it reopens, sample and passkey still offered.
  Errors: loss colour + icon + words, `role="alert"`, tied with `aria-describedby`, focus moves to the field (or the alert).
  Esc and Back never lose the typed email. Waiting (device prompt, broker hand-off, syncing rows, first close) is graphite with
  a dashed edge, never amber.
- First account: Add account → Read-only connection (pick broker: monogram tiles → consent listing what's read: holdings, cash,
  activity; and what can't happen: trades, money movement, changes at the broker → hand-off → syncing → Awaiting first data →
  first close → Today) or CSV import (upload or example file → column mapping with real labelled selects; Quantity unmatched is
  an error → preview → confirm → Awaiting first data). The CSV preview is Retirement at the 30 Nov close from fixtures.js
  (VOO €7,408.98, AAPL €8,500.00, TSM €3,878.40, AVGO €5,812.80, MU €3,470.40, PLTR €2,925.60, cash €4,132.47 = €36,128.65,
  the same start Accounts shows). Wording reuses review.js: "Add your first account", "Awaiting first data", "Workspace access ended".
- Headers on Today, Holdings, Activity, Accounts and Performance: new `session` prop (signed-in default, sample). Signed in: account
  menu after the theme switch (Private workspace, you@example.com, how you sign in, Sign out → "Nothing is lost…" confirm →
  SignIn). Sample: "Read-only sample" chip + Sign in, and the ink banner "You're looking at a read-only sample" · Create workspace.
  Hide balances stays where it was. Figures untouched.
- Visual check: SignIn light and dark at 1440, 390 and 330 (no sideways scroll), card flows clicked through (email error →
  passkey → code → signed in; session ended → Holdings; first account → CSV mapping → preview), phone boards light and dark,
  flow map, Accounts and Performance headers with the menu open at 1440, 390 and 330. Fixed during the check: identity chip
  duplicated the account menu when signed in; facts list stacks under 420 px; menu opens leftward on phones; sample chip hides
  under 420 px (the banner says it). Today scrolling sideways at 390 px was fixed on 5 Dec (review fixes): Today now has a ≤860 px layout.
- `contrast.py`: 26 new auth pairs (error panel, saved note, disabled button, hints, device prompt, primary hover, banner, ink
  panel, flow map). All 100 pass AA.

## Code boxes: where to type (5 Dec)
- The code field now shows what it does on hover and focus. Hover: boxes lift to the raised surface and empty edges darken.
  Focus: the next empty box gets an ink 2 px ring with a soft halo and a blinking caret (1.06 s; the caret stays still under
  reduced motion). After a wrong code the other boxes stay loss-coloured and the box you type into is ink, so you can see
  where to start. The fix: the ring used to be an inline style, which beat the focus rule, so focus never showed. Box states
  are now classes (`box-fill`, `box-err`, `box-cur`, `box-caret`), and focus wins over hover.
- Empty code boxes and the email field have an edge of `#858B94` light / `#6B717B` dark (3.4:1 and 3.6:1, the 3:1 an input
  boundary needs). Before, `#E3E5DF` / `#2A2E35` was about 1.3:1 and almost invisible in dark.

## Settings page, notifications bell and avatar (5 Dec)
- New board `Settings.dc.html` at x 9900, with `SettingsDark.dc.html` (wrapper, `theme="dark"`) below it at y 3060. Title note and
  two blue stickies on the canvas. Reached from the avatar menu (Settings) and the bell panel (Notification settings); not in the
  primary nav. "Saved · …" status chip (`aria-live`) confirms every change.
- Sections (sticky list on the left, a scrolling row on phones): Profile (display name drives the avatar letters, empty = "Y" from
  you@example.com; workspace name, required; email change by 6-digit code, the address only changes once the code is entered;
  time zone sets when day results arrive: US close 16:00 New York = 22:00 Amsterdam, 21:00 Lisbon/London). Sign-in & security
  (passkeys with add → dashed graphite "Waiting for your device" → added; emailed codes switch, locked on with no passkey, and the
  last passkey can't be removed while codes are off; only this device signed in; no password anywhere). Connected accounts
  (Brokerage read-only €42,034.00, Retirement CSV €35,894.40, confirmed through Wed 2 Dec; Sync now / Import new CSV, Source and
  evidence → Accounts, Disconnect/Remove with a consequence sentence, history to 2 Dec kept). Notifications (in app vs email per
  kind: a day closes, money moves, something needs you (in app can't be switched off), a day is late, weekly summary; quiet hours
  for email). Display (theme radio shared with the header switch, hide balances on open, opening page and account, number format
  €77,928.40 / € 77.928,40 / 77 928,40 € previewed on the real total, EUR base fixed). Data & privacy (three exports, what's kept,
  delete workspace by typing its name; destructive buttons use loss colour + words).
- `AccountMenu` (shared header component, all five pages): bell + round avatar replace the "Private workspace" button. Bell shows
  a numeric count (not colour alone) and a panel of six events from the fixtures, newest first: Thu 3 Dec still closing (graphite,
  dashed), Wed 2 Dec close ▲ +€422.80 (+0.55%), LINK-042 deposit matched, Brokerage cash −€82.47 below zero, Tue 1 Dec close
  ▲ +€291.40 (+0.38%) with the €300 transfer, tracking started €76,214.20. Two start unread; opening one or Mark all read clears
  them. Pages pass `hide` so the bell masks euros too. Avatar menu gains Settings and Connected accounts above Sign out.
  New prop `startOpen` (none / notifications / account; old `true` still opens the account menu).

## Phone passkey (QR) (5 Dec)
- Cross-device passkey sign-in (FIDO hybrid): the browser draws the QR and the phone signs for the site's address over
  Bluetooth. We never draw a QR or offer our own "scan to sign in" code; a blue sticky (`auth-phone-qr`, x 6640 y 1540)
  says why (QR login hijacking; a custom pairing only later for a desktop/TV app paired with a signed-in phone app, with
  number matching).
- SignInCard: "Use a passkey on your phone" on the passkey step (with Use a code instead), on No passkey on this device
  (with Email me a code, still primary: it works for everyone) and on Passkey sign-in was cancelled. Desktop only: it
  shows when `compact` is off, because on a phone the passkey is already on the phone. So the 16 phone screens and
  `AuthPhone`'s links are unchanged.
- New step `phonePasskey`: the plain explanation ("Your browser shows a QR code. Scan it with your phone’s camera, then
  confirm on the phone. Your phone needs Bluetooth on and to be near this computer."), a labelled mock "Your browser
  shows" (dashed QR placeholder, never a drawn code, three steps, Cancel) and a dashed graphite waiting line
  (`role="status"`). Cancel and Esc go back to the passkey step with the email kept, and back to No passkey on this
  device if that is where you came from (`qrFrom`). "Phone confirms (prototype)" stands in for the phone.
- New errors (`error` prop): `unreachable` "Couldn’t reach your phone." (Bluetooth off or too far: Try again · Email me
  a code) and `phonecancelled` "Cancelled on your phone." (Try again · Use a code instead). Offline on this step keeps
  the email (Try again · Email me a code). Loss colour + icon + words, `role="alert"`, as the others.
- New step `addHere` after a phone sign-in: "Add a passkey on this computer too?" (Add a passkey · Not now), then
  Signed in, which returns to the page and day you were on; Add shows "Passkey saved on this computer. Next time, no
  phone needed." New action keys for `links`: `phone-passkey`, `phone-ok`, `phone-retry`, `add-here`, `not-now-here`.
- SignIn: prototype strip gains "Phone passkey (QR)" (`start="phoneqr"`); No passkey here now reads "Phone passkey or a
  code"; the Sign-in fact mentions the phone; `addHere` counts as signed in (header shows the account menu).
- Flow map (`flowmap.py`, regenerated): its own path in the sign-in lane, apart from the emailed code: Passkey prompt
  (over the top) and No passkey here (under row C) → Phone passkey (QR, dashed: a wait) → Signed in → Add a passkey
  here? → Same page and day; Couldn’t reach your phone (there and back: Try again) and Cancelled on the phone, each
  "Returns to: QR, or a code". To make room, Signed in and Same page and day for the passkey path moved one column left.
- `runauth.js` covers the two new steps, the two new errors, offline on the QR step and the compact passkey step (no
  phone option): no missing holes. `contrast.py`: 8 new pairs (steps on the browser mock, QR placeholder label, waiting
  text, step numbers, light and dark). All 108 pass AA.
- Visual check: SignIn light and dark at 1440, 390 and 330 px, no sideways scroll; clicked No passkey → phone → Cancel
  (back to No passkey), QR → phone confirms → Add a passkey → Signed in with the note, both errors and Try again; the
  new 1280 board; the flow map. Fixed during the check: "Confirm on the phone (prototype)" wrapped at 330 (now
  "Phone confirms (prototype)").

## Profile picture (5 Dec)
- Settings → Profile: an 80 px avatar with Upload photo / Change photo (a real file input behind a labelled button, keyboard
  focus ring on the label) and Remove. JPG, PNG or WebP up to 10 MB, at least 64 px a side; anything else gets loss colour + icon
  + words (`role="alert"`). The image is centre-cropped to a square and scaled to 320 px JPEG in the browser; while it's prepared
  the avatar shows the dashed graphite waiting edge. No picture: the initials as before.
- The header avatar (32 px) and the account menu (40 px) show the picture. Settings passes it to `AccountMenu` as the `photo`
  prop (with `initials`); on the other pages `AccountMenu` reads what Settings saved in this browser (`localStorage`
  key `nestfolio.avatar`, try/catch) and updates live through the `storage` event. It's per viewer and not shared through the canvas.

## Review fixes (5 Dec, afternoon)
An independent review (`REVIEW.md`, 41 findings: 3 high, 18 medium, 20 low) was fixed by five parallel agents, each owning separate
files, then checked by a render pass (light and dark at 1440, 1000, 860, 390, 330). Snapshot above = version 1796477438-b158.
- Shared rules on every page: theme, Hide and account scope persist per browser tab (sessionStorage `nestfolio.theme`,
  `nestfolio.hidden`, `nestfolio.scope`); read notifications, initials, photo and "hide on open" persist per browser (localStorage
  `nestfolio.read`, `nestfolio.initials`, `nestfolio.avatar`, `nestfolio.hideOnOpen`). Every write goes through `nfPut` and fires
  `nestfolio-sync`, so boards side by side update live. `theme="dark"` boards always stay dark.
- Header: skip link; Hide button reads Hide/Show with a matching label (no aria-pressed); at ≤860 the tabs scroll in one row, Hide +
  bell + avatar share a row, and the theme control moves into the avatar menu. When a desktop header wraps, controls sit right.
  Today, scrolled (account chip shown): the wordmark hides and gaps tighten so everything stays on one row at 1440 and 1280.
- Vocabulary: Market result (euros), Return (%), Money you moved (in/out), Confirmed through Wed 2 Dec, "Confirmed close";
  ▲/▼ before every market result, never before money moved; short dates "Wed 2 Dec", "Since Mon 30 Nov".
- Colour: status ticks are ink/graphite (green only means money went up); waiting edges #5B616B / #A9AEB6 everywhere (sign-in was
  #9AA0A8, 2.6:1); off switches #858B94 / #6B717B; no text on loss buttons in #FFFFFF.
- Today: responsive (one-column top, 2×2 reconciliation, compact What moved under 600 px); "Biggest movers today" top 5 + All holdings.
- Performance: opens on Since 30 Nov. Longer periods carry "Performance · example history before Mon 30 Nov" and one line under the
  headline (no chart tint or chips, as decided earlier). Benchmark colours never set text.
- Hide balances: masks Holdings quantities and the value formula, Settings' format samples (now €1,234.56), the bell and every note.
- Holdings: drops Weight and Since columns at 861–1100 px; ETF badge hides under 360 px. Activity: pill and filter shorten under 420 px.
- Accounts/Activity: the 11 dead span buttons are real links (Confirm the deposit → PhoneConfirm, Sign in, Explore sample, …).
- AccountMenu: popovers stay on screen at any width, close on outside click, focus their heading; bell items say what they open;
  Brokerage cash is information, not a task; Connected accounts count comes from Settings.
- Settings: passkey removal confirms; "Start page"; Delete workspace goes to SignInDeleted.
- Sample mode stays in the sample: HoldingsSample, ActivitySample, AccountsSample, PerformanceSample (auth page, x 8000+);
  "Create workspace" opens SignInCreate. New SignInDeleted. The sample chip is off (the banner says it).
- Phone: five working tabs incl. Performance; bell and avatar in the header; pie / calendar-day icons; compact What moved no longer
  overprints. PhoneConfirm: real 2 Dec figures (€77,928.40; deposit → ▲ +€422.80, income → ▲ +€1,422.80), scenario eyebrow, Back,
  aria-modal sheet with Esc, radiogroup + checkbox. Phone, PhoneConfirm and System now use CSS variables; their Dark boards are wrappers.
- What moved: the offset band is a neutral graphite strip at the zero line ("€372.00 of gains offset by losses (not any one holding)").
- System board: rebuilt as the design-language reference (roles, contribution ramp, chart colours, controls, vocabulary, patterns),
  860 × 2320, moved beside Settings (x 11420).
- Canvas: frame heights match content; stale stickies fixed; green "Review fixes" sticky at x 13300.
- Known, left as is: console noise from SVG `d`/`x1`/`points` and `<img src>` holes; header heights differ slightly on phones
  (111–181 px); SignIn's theme switch wraps at 390.

## Where your money sits, improved (Sat 5 Dec)

Holdings only: same card (one 100% stacked bar, legend, three facts), rebuilt so the bar and legend agree.
- Groups: top 4 holdings, one "N more", then Cash (hatched in bar and legend); recomputed per scope. Brokerage has no cash
  segment (cash −€82.47), with a line saying the holdings add up to 100.2%.
- Colour: one ink ramp by rank as CSS variables, light #0E1013 #3D424A #5B616B #858B94, "N more" #C9CCC4 + #858B94 edge;
  dark #F4F5F1 #D5D8DD #A9AEB6 #6B717B, #4A515C + #6B717B edge. 2 px gaps.
- Direct labels inside segments ≥12% ("VOO 32.1%") only where they fit (container queries); legend always complete.
- Bracket under the top 3: "Top 3 · 57.1%" (Brokerage 79.1%, Retirement 60.6%).
- Legend: Geist 600 ticker, 450 tabular %, no mono. Geist link now loads the 400..700 range so 450 renders.
- Facts in one row (stacked ≤860 px): 57.1% in the top three; 95.2% priced in US dollars, a 1% move in USD/EUR ≈ €740;
  32.1% in VOO.
- Segments and legend items are buttons (aria "VOO, 32.1%, €25,000.00", € masked by Hide); hover/focus syncs bar, legend
  and table row; select scrolls to the row (clearing filters if needed) and opens it; "N more" expands its holdings.
- Frame heights: Holdings and HoldingsDark 1730, HoldingsSample 1790 (wrappers' hint-size and $preview to match).
