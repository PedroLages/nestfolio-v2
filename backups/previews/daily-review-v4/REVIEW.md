# Nestfolio v2 · Daily Review canvas — independent design review

Reviewed 5 Dec 2026 against artifact version `1796465859-8f0e`. The SSD snapshot is byte-identical to the artifact: every `project/` file's sha256 matches.
Evidence: every board was rendered in the real canvas viewer (light, dark, 1440 / 1000 / 390 / 330 px, with clicks on Hide, the bell, the avatar menu and Sign out). Every board script was run with a DCLogic stub. That run resolved nested `<sc-for>` scopes, fired every handler once with Enter/Esc/arrow keys, then made a 4,000-step random walk of handlers and checked every `{{hole}}` after each step. The stub also scanned every value for euro amounts while Hide balances was on. `tools/contrast.py` ran on the Mac (108/108 pass), and I computed 55 extra pairs.
Limits: uploaded logos and Geist don't load in the check, so the screenshots use fallback fonts and broken-image icons. In the viewer at ≥1300 px, a pointer click on the bell or avatar didn't register, but keyboard and `el.click()` did. That's an emulator overlay, not counted as a bug.

## 1. Summary

The core idea holds and is carried through rigorously: money you moved is never counted as gain, and every figure ties out across Today, Holdings, Activity and Accounts (€77,928.40, +€422.80, +€714.20). Copy is plain and honest, and the colour roles are disciplined. All 108 existing contrast pairs pass, there are no unresolved holes, no handler throws on reachable paths, and no global key handlers.
The gaps are at the edges:
- **Today**, the most important page, isn't responsive. It scrolls sideways at 390 px.
- **Performance** shows 12 months of *generated* history as the user's own +19.89% with no on-page marker. That contradicts the "nothing before 30 Nov is claimed" promise on every other page.
- **Hide balances** leaks the real total in Settings, and quantities in Holdings.
- **Newer components** (AccountMenu, Settings, phone boards) are less finished than the core pages: the menu opens off-screen at mid widths, off switches are near-invisible, waiting edges in the auth flow fail 3:1, scenario "buttons" do nothing, and theme/hide/read state resets on every page change.

Counts: **High 3 · Medium 18 · Low 20**.

### Top 10 fixes by impact
1. **Make Today responsive** (D1). It has zero layout media queries, so the whole page scrolls sideways at 390 and 330.
2. **Mark or gate Performance's sample history** (A1). Default to "Since 30 Nov", or label 1M/3M/YTD/1Y "Sample history".
3. **Mask the number-format previews when Hide is on** (B1). Settings shows €77,928.40 three ways.
4. **Keep the account menu and bell panel on screen at 421–1100 px** (B4). At 1000 px the menu opens at x = −50.
5. **Settings switch off-track: 1.63:1 → ≥3:1** (C2). Use `#858B94` light and `#6B717B` dark.
6. **Auth waiting edges: `--c-dash`/`--p-dash` #9AA0A8 (2.64:1) → #5B616B** (C1). Dark: #5E646D (2.95:1) → #A9AEB6. This matches every other page.
7. **Persist theme, Hide, account scope, read notifications and initials across pages** (B6). Today only the photo carries over.
8. **Make scenario "buttons" real links, or mark them as specimens** (B9). There are 11 `<span>`s styled as buttons in Accounts and Activity.
9. **Fix the phone What moved header overlap, and the zero line over the tab bar** (D4).
10. **Mask quantity and the value formula in Holdings when Hide is on** (B2). Today 50 × $625.00 × 0.80 still gives €25,000.

## 2. Findings

Legend: **[C]** Confirmed (rendered, ran, or read the exact line) · **[L]** Likely.

### A. Pages: question, hierarchy, copy, honesty

**A1 · High · [C] · `Performance.dc.html` (whole page; the only disclosure is line 391)**
- What's wrong: 1Y, YTD, 3M and 1M show generated history (Dec 2025 → Nov 2026) as the user's own returns: "+19.89%", "€52,300.22 → €77,928.40", "Worst fall −10.06% Tue 17 Feb → Tue 7 Apr". The page opens on 1Y. The only disclosure is one sentence in the bottom card, "How these numbers are worked out".
- Why it matters: the other pages promise the opposite.
  - Today: "Before 30 Nov, activity isn't confirmed, so no gain is claimed" and "Your Nestfolio history starts on 23 Nov".
  - Activity: "Before Mon 30 Nov … nothing earlier is listed or counted".
  - Accounts: "Nothing earlier is confirmed".
  Two pages of the same product now disagree about what the user owns. This breaks the core honesty rule.
- Fix, either one:
  - (a) Open on "Since 30 Nov" and keep the longer periods, but give each chart and the hero a chip "Sample history · generated" and an eyebrow "PERFORMANCE · SAMPLE HISTORY BEFORE 30 NOV".
  - (b) For real data, show an empty state for periods longer than the record: "1Y needs a year of closes. Tracking started Mon 30 Nov (2 closed days)."
  Then remove "(not marked on the page)" from the canvas sticky.

**A2 · Medium · [C] · `PhoneConfirm.dc.html` (hero, sheet) · `Accounts.dc.html:487`**
- What's wrong: the confirm flow says "Wed 2 Dec · All accounts" but shows closing value **€48,250.00** and day gain **+€240.00 / +€1,240.00**. Every other board shows €77,928.40 and +€422.80 for that day, and Activity's unverified specimen says "value changed +€1,422.80 on 2 Dec". The README says Accounts' "Confirm the deposit" links to this board, but it is a `<span>` (see B9).
- Fix:
  - Recompute from the `portfolio` scenario: Money in from outside → +€422.80 (+0.55%); Income → +€1,422.80; close €77,928.40.
  - Or add the same "SCENARIO · UNVERIFIED CASH FLOWS" eyebrow the specimen cards use.
  - Make the Accounts action `<a href="PhoneConfirm.dc.html">`.

**A3 · Medium · [C] · `Settings.dc.html:363` "Open on"**
- What's wrong: "The page and account you land on after signing in." That contradicts the sign-in rule (README; SignIn: "After you sign in, you go back to the last page you had open").
- Fix: retitle "Start page" and change the copy to "Where Nestfolio opens on a new device or a new session. After a sign-in prompt you go back to the page you were on."

**A4 · Medium · [L] · `ContributionField.dc.html` (fold/hatch)**
- What's wrong: the "€372.00 cancelled out" hatch lies over the NVDA and VOO tiles, so it reads as "Nvidia's gain was cancelled". The hero story says "Nvidia led the day".
- Fix: start the fold from the smallest gains (TSM, SPCX, PLTR …), or draw the cancelled band as a neutral strip at the zero line rather than over named tiles. The legend line could then read: "€372.00 of gains offset by losses (not any one holding)".

**A5 · Low · [C] · `AccountMenu.dc.html:146` vs `Accounts.dc.html` "Needs you"**
- What's wrong: the bell says "Brokerage cash is below zero … Check with your broker", while Accounts says "Needs you · Nothing right now".
- Fix: either count it ("1 note: Brokerage cash below zero at all three closes") or make the bell item informational: "Brokerage cash was below zero at all three closes (−€82.47 on Wed 2 Dec)", with no call to action.

**A6 · Low · [C] · `Settings.dc.html:431` delete done**
- What's wrong: "Workspace deleted. You've been signed out on this device." The header still shows the bell and avatar, and both accounts and their figures stay on the page.
- Fix: after the confirm, go to `SignIn.dc.html` with an entry note ("Workspace deleted"), or swap the page to the empty-workspace state.

**A7 · Low · [C] · Main and Phone story**
- What's wrong: "Tesla gave back −€184.80" is a double negative.
- Fix: "Tesla gave back €184.80".

**A8 · Low · [C] · stale notes and docs**
- What's wrong:
  - Canvas sticky `cal-desktop` says "The dashed **amber** day is still closing" (the rule is graphite).
  - `performance-how` says "pick 2 to 4" and "each gets its own small chart" (now 1–4, plus the Together view).
  - `auth-sample-how` lists four pages (Performance is missing).
  - The README "Contribution field" colours (small #1D5A41/#7A3826) don't match the code (see C7).
  - The System board has no benchmark hues and no Settings or bell patterns.
- Fix: update the text of each.

### B. Interactions

**B1 · High · [C] · `Settings.dc.html:683` `fmts` labels**
- What's wrong: with Hide on, the Number format segmented control still shows **€77,928.40 / € 77.928,40 / 77 928,40 €**. Only the "Your total reads" line is masked. Rendered and seen.
- Fix: label the options with a neutral sample, "€1,234.56 / € 1.234,56 / 1 234,56 €". Keep the masked real total on the preview line.

**B2 · Medium · [C] · `Holdings.dc.html:401` and the Quantity column**
- What's wrong: with Hide on, Quantity, USD price and the formula "50 × $625.00 × 0.80 = € ••••••" stay visible, so every euro value can be worked back out.
- Fix: when hidden, show quantity as "•••" and the formula as "quantity × $625.00 × 0.80". The price is market data and can stay.

**B3 · Low · [C] · `Performance.dc.html:822` and `accNote`**
- What's wrong: with Hide on, "The €300 transfer …" stays in two notes.
- Fix: use `money(30000)`.

**B4 · Medium · [C] · `AccountMenu.dc.html:49, 83` (`.pop` `right:0`)**
- What's wrong: between 421 px and about 1100 px the header wraps, and the avatar and bell sit at the left of row 2. The right-anchored popover then opens off-screen. At 1000 px the account menu's x was −50 px, clipping the avatar and icons.
- Fix: use the fixed-position rule (`left:16px; right:16px; top:72px`) up to 1100 px as well, or anchor `left:0` when the trigger's left edge is < 340 px.

**B5 · Medium · [C] · `AccountMenu.dc.html:188–192`**
- What's wrong:
  - Popovers close only by toggling or Esc. A click outside does nothing, while Today's calendar closes on outside click (`Main.dc.html:375`).
  - Opening the account menu leaves focus on the trigger; opening the bell moves it to the heading.
- Fix: add a `pointerdown` outside-check as in Main. On open, focus the first menu item.

**B6 · Medium · [C] · every page's `state`**
- What's wrong: theme, Hide, account scope, read notifications and Settings' display-name initials reset whenever you change page. Only the photo persists, through `localStorage nestfolio.avatar`. Settings promises the theme is "Also switchable from the header on every page" and offers "Hide balances when Nestfolio opens". In the prototype, choosing Dark on Today and then clicking Holdings comes back Light.
- Fix: persist `nestfolio.theme`, `nestfolio.hidden`, `nestfolio.scope`, `nestfolio.read` and `nestfolio.initials` exactly like the avatar (try/catch plus the `storage` event).

**B7 · Medium · [C] · `MainSample` → nav · `SampleBanner.dc.html`**
- What's wrong:
  - In sample mode the tabs link to `Holdings.dc.html` and the others, which open **signed in** (the `session` default). The sample silently becomes a private workspace.
  - The banner's "Create workspace" opens the SignIn entry, not create mode.
- Fix:
  - Add `HoldingsSample` and the other sample boards (wrappers with `session="sample"`), or make the tabs say "Sample: Today only".
  - Point "Create workspace" at a SignIn wrapper with `start="create"`.

**B8 · Medium · [C] · `Phone.dc.html:105–110`**
- What's wrong:
  - All four tab-bar links are `href="#"`.
  - There's no Performance tab, and no bell, avatar, Settings or theme anywhere on the phone.
  - The Holdings icon is a rising trend line (it reads as Performance), and the Today icon is a check-circle.
- Fix:
  - Link the tabs to the fluid desktop boards (they work at 390).
  - Add Performance, or a fifth "More" tab holding Performance, Settings and Notifications.
  - Put the bell and avatar in the phone header.
  - Holdings icon: a stacked-bars or pie glyph.

**B9 · Medium · [C] · `Accounts.dc.html:276` (`s.acts`) · `Activity.dc.html:289`**
- What's wrong: 11 actions look like buttons but are `<span>`s. They can't be tabbed to and do nothing:
  - Accounts: Open import, View source, View evidence ×2, Confirm the deposit, Open connection, Add account, Explore sample, Sign in.
  - Activity: Connect an account, Import CSV.
- Fix: make them `<a href>` (Confirm → `PhoneConfirm`, Sign in → `SignIn`, Explore sample → `MainSample`, Add account / Connect → the SignIn first-account state). Or restyle them as plain text: "Actions in the real state: Open import · View source".

**B10 · Medium · [C] · `PhoneConfirm.dc.html`**
- What's wrong:
  - Step 2 has no Back.
  - The sheet has no close, Esc or scrim tap, and is `role="dialog"` without `aria-modal`, and focus doesn't move into it.
  - The options are `role="radio"` without a `radiogroup` or arrow keys.
  - Step 2's single "Nothing else happened" option is really a checkbox.
  - The fuzzer also found that `next()` throws when step 1 has no choice. It's unreachable while `disabled`, but a guard costs one line.
- Fix:
  - Add "Back" on step 2.
  - Add `aria-modal="true"`, move focus to the heading, close on Esc, and wrap the options in `role="radiogroup"` with arrow keys.
  - Make step 2 `role="checkbox"`.
  - Add `if (!choice) return;` to `next()`.

**B11 · Medium · [C] · `Settings.dc.html:609` passkey Remove**
- What's wrong: removing a passkey happens at once, with no confirm or undo. Disconnect and Remove account have an inline confirm, Delete workspace needs the name typed, and Sign out confirms. A security-sensitive action has the weakest guard.
- Fix: use the same inline confirm, "Remove 'Passkey on this device'? You'll sign in with an emailed code until you add another." with Cancel / Remove passkey, and return focus to the row.

**B12 · Low · [C] · header Hide button (all pages)**
- What's wrong: the visible text toggles between "Hide" and "Show", but the name stays `aria-label="Hide balances"` with `aria-pressed` (WCAG 2.5.3 label in name).
- Fix: keep the visible text "Hide" and show the pressed state with ink fill (the theme-switch pattern). Or drop `aria-pressed` and let the visible text be the name: "Hide balances" / "Show balances".

**B13 · Low · [C] · `Main.dc.html:315`**
- What's wrong: the Today holdings list header "Contribution ↓" looks sortable, but it's a static div grid with no table semantics. It also duplicates the Holdings page.
- Fix: drop the arrow, or make it `role="table"` with headers. Consider showing the top 5 plus "All holdings →".

**B14 · Low · [C] · notification and row links**
- What's wrong: "Opens Today" (bell) and "Open Today" on the Tue 1 Dec row (Activity) always land on Wed 2 Dec.
- Fix: "Open Today · Wed 2 Dec" for the 2 Dec rows, and for 1 Dec link to Activity's row.

**B15 · Low · [C] · console on load (every board)**
- What's wrong: `<line> attribute y1: Expected length "{{g1}}"`, plus `{{r.d0.x}}`, `{{markX}}` and `{{r.pts}}`. The SVG geometry attributes are parsed before binding. It's harmless, but it's console noise on every page.
- Fix: move the geometry into `style` (`cx`/`cy`/`x1` as CSS properties where supported), or keep it as is and accept the noise.

**B16 · Low · [C] · `AccountMenu.dc.html:95`**
- What's wrong: "Connected accounts 2" is hard-coded and doesn't drop after Disconnect in Settings.
- Fix: pass the count as a prop from Settings.

Format rules otherwise hold: no global keydown handlers, no `innerHTML`/`appendChild` (Settings uses a canvas only for image resizing), no iframes, and no handler throws on reachable states. The random walk across 13 boards found 0 missing holes. `runauth.js` reports no missing holes across every step and error.

### C. Colour

**C1 · Medium · [C] · `SignInCard.dc.html:14–15` (`--c-dash`), `SignIn.dc.html:16–17` (`--p-dash`)**
- What's wrong: the waiting and device-prompt dashed edges use #9AA0A8 at **2.64:1** on white and **2.36:1** on porcelain, and dark #5E646D at **2.95:1** on #16191E. That fails 3:1, and the rest of the product draws the same "waiting" role with #5B616B (6.24:1).
- Fix: `--c-dash`/`--p-dash` to #5B616B light and #A9AEB6 dark.

**C2 · Medium · [C] · `Settings.dc.html:34` `.sw .track` (`--p-track`)**
- What's wrong: the off switch track is #C9CCC4 on white (**1.63:1**) and dark #4A515C on #16191E (**2.20:1**). Off switches nearly vanish (five on screen), and the white knob on the light track is also 1.63:1.
- Fix: track off #858B94 light (3.43:1) and #6B717B dark (3.6:1), or keep the fill and add a `1.5px #858B94` ring.

**C3 · Low · [C] · status uses**
- What's wrong: gain green also marks *status*: "Verified close", the "Confirmed through" dots, the "This device · now" dot and the "Day confirmed" banner. Loss vermilion marks destructive buttons; that one is documented, but it still overloads "lost money".
- Fix: status dots ink or graphite with a ✓ glyph. Keep green only for money that went up.

**C4 · Low · [C] · `Holdings` "Where your money sits"**
- What's wrong: the segments are #C9CCC4 and #DDE0D8 on white (1.63 and 1.34:1). They pass only because of the 2 px gaps and the legend.
- Fix: acceptable. If segments ever touch, use #858B94 / #C9CCC4.

**C5 · Low · [C] · token sprawl**
- What's wrong: five parallel token sets carry the same values: `--p-*` (pages), `--a-*` (AccountMenu), `--c-*` (SignInCard), `--q-*` (AuthPhone) and `--h-*`. Phone, PhoneDark, PhoneConfirm, PhoneConfirmDark, System and SampleBanner still use inline hex. PhoneConfirmDark carries #3A3F48, #2A2450 and #252A31, which appear nowhere else. The values all agree today (no token differs between files), but the phone pair can drift.
- Fix: give Phone and PhoneConfirm the `.nf` variable blocks and a `theme` prop, and make the Dark boards wrappers (as was done for MainDark).

**C6 · Low · [C] · `ContributionField.dc.html:167–172`**
- What's wrong: the tile palette isn't in the README or System:
  - light: fill #9ADBBB / #EC9A7B, active #4FBF8A / #E0683D;
  - dark: #33A673 / #9E4A2C;
  - tooltip card #262B33.
  All labels pass (4.97–6.77:1).
- Fix: document these as the "contribution tile" ramp. The tooltip could use the raised #1C1F25.

**C7 · Low · [L] · Performance series**
- What's wrong: gold #B18E15 is 3.11:1 on white. That's fine for lines and dots, but it must never set text.
- Fix: keep end labels and ranked-list names in ink with a colour dot.

Checked and fine: violet only means money moved (no focus or brand use). Amber appears only on ink (Accounts "Needs you" chips, PhoneConfirm "Waiting on you"). The focus ring is ink, or #F4F5F1 on the panel. Benchmark hues never share a chart with gain, loss or violet. Light and dark values are identical across all pages that define a token.

### D. UI consistency

**D1 · High · [C] · `Main.dc.html` (its only `@media` is reduced motion, line 36)**
- What's wrong: Today scrolls sideways at 390 and 330. The hero, "What today's numbers rest on", What moved, the chart and the holdings list are all clipped. Rendered and confirmed. Holdings, Activity, Accounts, Performance, Settings and SignIn pass at 330.
- Fix: port Holdings' ≤860 px block:
  - header `position: static`, wrapped;
  - top grid → `minmax(0,1fr)`;
  - hero figure `font-size: clamp(44px, 12vw, 76px)`;
  - the four reconciliation cells → 2×2;
  - embed ContributionField with `compact` under 600 px;
  - holdings list keeps Holding / Value / Contribution.

**D2 · Medium · [C] · header across pages**
- What's wrong:
  - At 1440 in sample mode (MainSample), "Read-only sample" and "Sign in" wrap onto a second header row.
  - At 1000 px the theme switch, bell and avatar drop under the nav, left-aligned.
  - At 390 the header is four rows (~330 px) before any content on Holdings, Activity, Accounts, Performance and Settings.
  - Today alone has the date stepper. That's fine, but it pushes the controls to wrap first.
- Fix:
  - ≤860: nav becomes a single horizontally scrolling tab strip, and Hide, bell and avatar sit on one row. Move the theme switch into the avatar menu on phones.
  - Sample mode: drop the chip at ≤1280 (the banner already says it).

**D3 · Medium · [C] · `Holdings` at 330**
- What's wrong: the VOO "ETF" badge overlaps "€25,000.00", and tickers (MSFT, AAPL) touch the value column.
- Fix: hide ETF/BR/RT badges under 360 px, and give the holding cell `min-width: 0` with ellipsis before the value column.

**D4 · Medium · [C] · `Phone` compact What moved**
- What's wrong: "Losses −€372.00", "€372.00 cancelled out" and "Gains +€794.80" print on top of each other. The zero line also draws over the bottom tab bar.
- Fix: in `compact`, put Losses and Gains on line 1 and "cancelled out" on line 2. Raise the phone `nav` above the field (`z-index: 30`), or clip the field (`overflow: hidden`).

**D5 · Low · [C] · `Activity` at 330**
- What's wrong: the "Between your accounts" pill overlaps "nets to €0.00", and "Day results" wraps onto a second row of the filter.
- Fix: put the pill on its own line under 420 px, and shorten the filter to "All / Moved / Days".

**D6 · Low · [C] · ▲/▼ usage**
- What's wrong: the Today hero and the phone show euro amounts without arrows. Holdings puts arrows only on the %. Accounts, Performance and the bell put them on euros.
- Fix: one rule. ▲/▼ goes before every market or day result, euro or %, and never before money moved.

**D7 · Low · [C] · dates**
- What's wrong: "WEDNESDAY 2 DECEMBER" (eyebrow), "Thursday 3 December" (Today note), "Thu 3 Dec" (elsewhere), and "Since 30 Nov" / "Since Mon 30 Nov" / "Since tracking started · 30 Nov".
- Fix: "Wed 2 Dec" everywhere except the hero eyebrow, and "Since Mon 30 Nov" everywhere.

### E. UX consistency

**E1 · Medium · [C] · naming**
- What's wrong: one quantity has seven names:
  - "Net investment gain" (Today hero, PhoneConfirm)
  - "Investment gain" (Today bar)
  - "Market result" (Activity, Accounts, Performance)
  - "market" (bars)
  - "Day" (Holdings tile)
  - "Day gain" (PhoneConfirm)
  - "day return".
  Money moved likewise appears as "Money in", "Money you moved", "moved" and "deposited".
- Fix:
  - "Market result" for the euro figure and "Return" for the %.
  - "Money you moved" for flows ("in" or "out" as a suffix).
  - Today hero eyebrow: "Market result today".

**E2 · Low · [C] · trust words**
- What's wrong: "Verified close" (Today), "Confirmed through Wed 2 Dec" (Accounts, Settings) and "closed" (Activity).
- Fix: "Confirmed through Wed 2 Dec" everywhere, with "Confirmed close" in the Today badge.

**E3 · Low · [C] · screen-reader basics**
- What's wrong: no skip link on any page (each has `<main>` and one `<h1>`, which is good).
- Fix: add a "Skip to content" link as the first focusable element in the header.

## 3. Colour inventory

| Token / hex | Where | Role | Light | Dark | Status |
|---|---|---|---|---|---|
| `--p-f2f3ef` | all pages | page ground | #F2F3EF | #0E1013 | ok |
| `--p-ffffff` | all pages | card | #FFFFFF | #16191E | ok |
| `--p-f7f8f5` | all pages | raised / hover | #F7F8F5 | #1C1F25 | ok |
| `--p-0e1013` | all pages | ink text, focus ring, primary button | #0E1013 | #F4F5F1 | ok (19:1 / 16:1) |
| `--p-3d424a` | all pages | body text | #3D424A | #D5D8DD | ok (10.1 / 12.3) |
| `--p-5b616b` | all pages | secondary text, waiting edge | #5B616B | #A9AEB6 | ok (6.24 / 7.90; 5.60 on porcelain) |
| `--p-e3e5df` / `--p-eef0ea` | all pages | hairline / row | #E3E5DF / #EEF0EA | #2A2E35 / #23272E | ok (decorative) |
| `--p-0a7a52` | pages, AccountMenu `--a-gain`, SignInCard `--c-ok` | gain | #0A7A52 | #3ECF8E | ok 5.36 / 4.81 on porcelain; **misused** as a status dot (C3) |
| `--p-b8300a` | pages, `--c-err` | loss, error, destructive | #B8300A | #FF5E45 | ok 6.06; destructive use documented (C3) |
| `--p-5436e8` | Main, Holdings, Activity, Accounts, Perf | money moved (fill, stripes) | #5436E8 | #8B78FF | ok (6.14 / 5.23 UI) |
| `--mv-t` | Activity, Accounts, Perf | money moved text | #5436E8 | #B3A6FF | ok (8.23 dark) |
| `--mv-soft` / `--mv-edge` | Activity, Accounts, Perf | moved chip bg / edge | #EEEBFF / #D9D2FF | #221D3A / #3A3266 | ok |
| #F5C26B | Accounts, PhoneConfirm, System | needs you, on ink only | — | — | ok (11.6 on ink) |
| `--p-9aa0a8` | Performance crosshair, zero line | chart guide | #9AA0A8 | #5E646D | ok as a guide (non-essential) |
| `--c-dash` / `--p-dash` | SignInCard, SignIn | waiting dashed edge | #9AA0A8 | #5E646D | **contrast fail** 2.64 (white) / 2.36 (porcelain) / 2.95 (dark): use #5B616B / #A9AEB6 |
| `--p-track` | Settings switches | off track | #C9CCC4 | #4A515C | **contrast fail** 1.63 / 2.20: use #858B94 / #6B717B |
| `--p-edge` / `--c-box` | Settings fields, code boxes | input boundary | #858B94 | #6B717B | ok (3.43 / 3.6) |
| `--p-errbg` | Settings | error panel | #FBEDE8 | #2A1714 | ok (loss text 5.30 / 5.64) |
| `--h-0e1013` | statement panel | ink panel | #0E1013 | #20242A + edge #343A43 | ok |
| `--p-f0f1ec` | calendar | no-price stripes | #F0F1EC | #191C21 | ok |
| `--seg-a` / `--seg-b` / `--hatch` | Holdings bar | neutral share segments | #C9CCC4 / #DDE0D8 | #4A515C / #353B44 | low contrast, relies on gaps (C4) |
| `--c-you` | Performance | your portfolio line | #1F6FD6 | #338CED | ok |
| `--c-bm` | Performance | single benchmark | #E0621A | #E76624 | ok (never with loss) |
| `--c-s0`…`s3` | Performance | benchmark slots | #9B4805 #B18E15 #139C96 #9A3289 | #B95115 #B79420 #25AEA7 #A84D97 | ok for lines (≥3.1); gold must not set text (C7); missing from System |
| `--c-ctx` | Performance | context grey | #878D95 | #6E747D | ok (3.35 / 3.74) |
| CF tiles | ContributionField | contribution ramp | #9ADBBB #EC9A7B, active #4FBF8A #E0683D | #33A673 #9E4A2C, card #262B33 | **off-palette** vs README (C6); labels pass 4.97–6.77 |
| #064D34 / #E3F3EA | PhoneConfirm, CF, System | gain-dark text on gain-soft | #064D34 on #E3F3EA | — | ok 8.62; not a token |
| #ECE8FE, #D3D6CE | PhoneConfirm, AuthFlow | moved icon bg, sheet handle | inline | PhoneConfirmDark #2A2450, #3A3F48, #252A31 | **off-palette** (inline duplicates of `--mv-soft` / hairline) |
| #F4A383 #F9CDB9 #6FCFA2 #B7E4CC | System | specimen swatches | inline | #332A17 (SystemDark) | off-palette (old ramp on the System board) |
| Bell badge | AccountMenu | unread count | #F2F3EF on #0E1013 | #0E1013 on #F4F5F1 | ok (17.1 / 17.4) |
| Bell icons | AccountMenu | close = gain, wait = dashed graphite | #0A7A52 on #F7F8F5; #5B616B | #3ECF8E on #1C1F25; #A9AEB6 | ok (5.03 / 8.27; 6.24 / 7.90) |
| Header button edge | all headers | Hide / bell / avatar boundary | #E3E5DF on #F2F3EF | #2A2E35 | 1.14: passes 1.4.11 only because the icon and text identify the control |

Token values match across every file that defines them (90 tokens, 0 conflicts).

## 4. What's working well
- **Money moved is never counted as gain, anywhere.** The violet-plus-stripes encoding, "Not a gain" chips, the open + moved + market = close sums and the €300 transfer netting to €0 are consistent across Today, Activity, Accounts and Performance.
- **The figures tie out across pages**: €77,928.40 · +€422.80 (+0.55%) · +€714.20 (+0.93%) · Brokerage €42,034.00 / Retirement €35,894.40 · private workspace ×2.
- **Typography for money is correct**: true minus signs everywhere (0 ASCII hyphens found in any rendered value), tabular figures, cents always shown, and a word joiner keeps signs from wrapping away from amounts.
- **Dark theme via variables is clean**: identical values across pages, and the wrappers can't drift. Activity, Accounts, Performance and Settings dark boards render correctly.
- **The sign-in state machine is thorough and humane**: no passwords, no account enumeration, the email is kept on Esc and Back, a lockout with a live countdown, the phone passkey via the browser's own QR, and errors as loss colour + icon + words with focus moved.
- **Holdings, Activity, Accounts, Performance, Settings and SignIn reflow to 330 px** without sideways scroll.
- **Performance's benchmark colour work is careful**: slots follow the entity, never more hues than the validator allows, and identity never by colour alone.
- **The "not up to date" specimens on Accounts**, each tied to a named fixtures scenario, are an excellent honesty pattern.
- **Contrast discipline**: 108/108 existing pairs pass. The only fails are in the newest additions (switch track, auth dashed edge).
