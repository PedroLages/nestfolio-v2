# Nestfolio v2 product specification

## First release

Nestfolio v2 is a private, responsive web app for self-directed investors who want to see how their investments are doing across accounts. The invite-only pilot shows a combined EUR portfolio value, the latest completed day's net investment gain, and the holdings that drove it. Month-end review supports looking back. Each invited investor gets a private workspace and access to a separate read-only sample.

Reuse the original Nestfolio’s verified decimal arithmetic and applicable valuation rules, with their financial parity fixtures. The [glossary](../../GLOSSARY.md) defines the terms used in this spec.

## Daily portfolio pilot

### Daily review

- Open to all tracked accounts and the latest completed reporting day in Europe/Amsterdam. Show the date of the result. During the day, keep the latest completed result visible until the next is available.
- Show closing portfolio value and daily **net investment gain** in EUR. Calculate the gain from the opening and closing values for the same portfolio scope, less net external cash flow. A transfer across accounts within that scope stays internal. With one side selected, it crosses the scope boundary. Apply the same rule to the accounts covered by a partial result. If the necessary transfer or other cash flow evidence is missing, withhold the affected gain.
- Show which holdings contributed most to the day's result. Group the same canonical instrument across accounts, with a breakdown by account and a way to filter the review to one account. Keep the date and scope when opening holding, price, or FX evidence.
- Evaluate value and gain separately. When only some accounts have sufficient evidence for a metric on the selected date, show the supported amount with its coverage, for example **−€200 across 1 of 2 accounts**. Identify the affected account and the missing or stale input. Require evidence through the reporting boundary before treating an account as current, including when there was no activity. Preserve the date of earlier results.

### Account data and market data

- Prove the workflow with two accounts the pilot investor checks regularly. Use one read-only broker connection and one activity CSV import. Choose the broker and CSV format after confirming the pilot accounts and verifying coverage. The pilot needs dated starting holdings and cash plus subsequent activity, including deposits, withdrawals, and trades. Confirm that each source can establish coverage through the reporting boundary and reconcile the derived holdings and cash against broker records.
- Automatically fetch end-of-day market observations from built-in sources for the pilot's stocks, ETFs, crypto, and currency conversion. Qualify the exact listings, crypto pairs, and currencies held in the two accounts. Verify historical coverage, permitted use, observation times, and the treatment of market closures before selecting sources. Add sources as needed for coverage. Nestfolio chooses the sources by default and shows the observation date or time and source in holding details.
- Validate the instrument, currency, reporting cutoff, and price basis before using observations in a result. Retain the source and actual observation date or time. Apply the eligible prior close for a verified closed session and mark an expected missing quote or rate as unavailable. Use the existing [ledger evidence and import rules](#ledger-rules) where applicable. Provider overrides and intraday results are deferred.

### Pilot design and pages

- Use the [Daily Review v4 "Porcelain ledger" design](../../README.md#design-recovery) for the pilot, with light and dark themes and a theme switch. It replaces the deep navy theme and dashboard reference layout for the daily pilot.
- The pilot ships Today, Holdings, Activity, Accounts and sign-in. Settings covers profile, sign-in method, connected accounts, theme and workspace deletion. Performance, notifications, exports, a time zone setting and alternative number formats are deferred. The reporting calendar stays Europe/Amsterdam.
- Adding an account offers the read-only broker connection and the pilot's one CSV format, with preview and confirmation. Column mapping comes with the documented Nestfolio CSV format.
- When a cash movement is an **unclassified cash movement**, withhold the affected gain until the investor classifies it. Record the answer as a ledger revision with its reason.
- Label the daily percentage beside the net investment gain as that day's time-weighted return.
- Build the pages as React components that render the server-calculated result. Each in-scope page matches its v4 board (the 17:02 revision of 5 Dec 2026) in layout, copy, reading order and interaction, on desktop and phone, in light and dark. Figures stay server-calculated: the boards' own figures are never used in the app, but they are the expected values in UI tests on the read-only sample. Board elements that belong to deferred features are left out completely, with no placeholder or gap: the Performance board and tab, passkeys and the phone-QR passkey path, Apple and Google sign-in, Create workspace (replaced by accepting an invitation), the workspace switcher, the notifications bell and channels, exports and the Data & privacy section, quick periods and Add cost basis. States the boards show as specimens (the eight not-up-to-date account states, an unverified cash flow) appear only when the data puts an account in that state. Board captures, paired app screenshots and a checklist per board are kept in `docs/design/verification/` (see its README). Take the design tokens from the light and dark variable blocks in `Main.dc.html`. The fluid boards are the phone design, together with Today's phone patterns: bottom sheets for the calendar and account picker, and swiping between days.
- The header keeps the theme switch, hide balances and the account menu (workspace, sign-in method, Settings, Sign out). The notifications bell is deferred. The **Needs you** box on Accounts and the coverage exceptions on Today show what needs attention.
- Until market data is qualified, seed the read-only sample from the `portfolio` scenario captured in `app/sample/portfolio-inputs.json` and label its prices as illustrative. Replace them with qualified market history afterwards.

### Daily pilot acceptance

1. Reconcile one worked day across two accounts on desktop and phone. Ingest one account over the read-only connection and import the other from CSV. Use automatic market data and reconcile opening value, external cash flows, daily gain, and closing value to the fixture. Include a deposit and verify that it changes portfolio value without counting as investment gain.
2. Hold the same instrument in both accounts. Verify its combined contribution, its account breakdown, and the price and FX evidence. Check that a transfer between the two accounts stays internal in the combined view and crosses the portfolio boundary in either single-account view.
3. Delay one account update and verify that the dashboard identifies the stale account and labels each supported amount with its coverage. Restore the input and verify the combined results. Repeat with an expected missing price and verify the holding and source details explain the gap.
4. Open the dashboard before the next daily result is ready and verify it shows the latest completed result with its date. Verify the read-only sample and private workspace isolation before inviting testers.

## Month-end snapshot review

The following requirements describe the historical review and manual snapshot workflow. The daily pilot acceptance criteria above define the first release.

### Enter and review balances

1. Default to the latest completed month and all tracked accounts. Offer a separate read-only sample and a private workspace for each invited investor.
2. For each account, record its name, balance date, holdings, and cash balances by currency. For each holding, record the quantity and either the matched canonical instrument or the asset name or identifier supplied by the investor. Allow fractional quantities and explicit confirmation of zero cash. Ask the investor to confirm the balances against their statement for the selected Amsterdam month-end. If the statement is for another date, keep the requested account incomplete. The first valuation requires only confirmed balances and market data.
3. Lead with the combined EUR value and month-end date, followed by the value and share of stocks, crypto, and cash, and a breakdown by account. If balances or market observations are missing, show a labeled **Partial subtotal**, identify the gaps, and withhold allocation percentages that depend on the incomplete total.
4. Open an account at the same month-end. Show its name, date, and EUR value or partial subtotal. List stocks, crypto, and cash with quantities or native balances alongside their EUR values. Distinguish zero from missing. Open a row to inspect the price, currency pair or listing, FX rate where applicable, sources, and observation dates or times.
5. **Edit balances** opens the saved account and month-end with values prefilled. Let investors add, remove, or correct entries, then preview changed quantities, balances, and any supported EUR impact before saving. Keep the prior version, allow an optional correction note, and update the account and portfolio results after save.

### Track accounts across months

- **Start next month** prefills each account with its holdings and cash balances from the previous month as unconfirmed entries. Investors can confirm an unchanged account against its new statement, update balances, add accounts, or record a closure. Save progress while waiting for other statements. Count only confirmed, valued balances in the partial subtotal.
- Record the account opening date if known, separately from its first confirmed month-end. A confirmed opening after a month-end gives that earlier month **Not yet open · €0**. Without such evidence, earlier months outside tracking show **Not tracked**.
- Record the closure date and require confirmation that holdings and cash were gone by then. Show **Closed · €0** at month-ends on or after that date. Resolve conflicts with any confirmed balance before applying the closure.
- Record the date tracking stops. Month-ends on or after that date show **Not tracked** until tracking resumes. To resume, choose the first month-end to track again and enter or confirm its balances. Resolve any recorded closure before resuming.
- For date corrections, preview the old and new date, affected month statuses and comparison availability. Resolve conflicts with confirmed balances before saving and retain the prior date in the correction history.
- Let investors fill a skipped month one account at a time from blank balances using that month’s statement, even if they created no snapshot that month. Confirming those balances applies to that account and month only. Keep the account’s tracking dates and earlier confirmed balances.

### Compare saved snapshots

Open any saved month and compare it with another month, defaulting to the previous calendar month. Show each month’s own value or labeled partial subtotal and its gaps. Show side-by-side totals and breakdowns by asset class and account. Label the difference between complete, comparable EUR values **Change in value**. This figure includes the effect of external cash flows, such as deposits and withdrawals.

Show an account’s **Change in value** only when it has a complete value or confirmed zero at both dates. For the combined **Change in value**, use the same portfolio scope at both dates, including every account in either snapshot. Each account in that scope must have a complete value or confirmed zero at both dates. Show **Not tracked** for a missing month outside the account’s tracking dates and leave the affected change blank. Update comparisons when investors confirm balances or Nestfolio verifies missing market data.

### Value and revalue a month-end

| Category | Launch coverage and valuation |
| --- | --- |
| Stocks and ETFs | Qualify Apple (`AAPL`), Microsoft (`MSFT`), Tesla (`TSLA`), SpaceX Class A (`SPCX`), and Vanguard S&P 500 ETF (`VOO`) by listing. Each listing has its own canonical instrument. Use the official regular-session close on the month-end date. For a verified closure, use the last compatible close and retain its date. |
| Crypto | Qualify Bitcoin (`BTC`) and Ether (`ETH`). Each asset keeps one canonical instrument across its qualified quote pairs. Use a verified spot price from the final minute before 00:00 Europe/Amsterdam on the first day of the next month, accounting for daylight saving time. Prefer a qualified EUR pair. Convert a supported USD quote using the fiat FX rule. Retain the pair used with the price evidence. |
| Cash and fiat FX | Support EUR and USD with EUR reporting. Use the ECB reference rate for the month-end date. On a scheduled non-publication day use the last published rate and retain its date. |

Qualify historical coverage and permitted use for the launch assets before inviting testers. Qualify additional holdings needed for the invited group’s first complete snapshot. Retain the source and actual observation date or time for every price and rate. A missing expected price or FX rate leaves the affected value unavailable.

Let investors record unsupported holdings with the asset name or identifier and exact quantity, even when the canonical instrument match is unresolved. Let investors record cash in unsupported currencies with the currency name or identifier and exact native balance. Keep these entries visible with **Unsupported asset** or **Unsupported currency**. Use **Price unavailable** or **FX rate unavailable** for missing observations on supported items. Include only valued entries in a partial subtotal.

When support expands or missing market data is verified, revalue affected month-ends independently using the latest verified observations. Preserve the confirmed balances and prior valuation, and explain what changed in snapshot history. Ask the investor to confirm ambiguous instrument matches. Comparisons use each month’s latest verified valuation and become available when both sides meet the completeness rule.

### Month-end review acceptance

Run on desktop and phone with at least two accounts holding stocks, crypto, and cash:

1. Enter and confirm a month-end manually. Reconcile the EUR total, asset split, account breakdown, and price and FX details to the fixture. Verify sample and private workspace isolation.
2. Preview and save a balance correction without a note. Verify the revised account and portfolio totals and the previous version.
3. Start the next month and verify the previous month's holdings and cash are prefilled as unconfirmed. Confirm one unchanged account and verify the partial subtotal and account comparison while the other account is pending. Update and confirm the second account against its new statement.
4. Compare a confirmed opening, confirmed closure, and a tracking gap. Resume tracking, backfill one skipped account-month, and preview a date correction that conflicts with a confirmed balance.
5. Check a verified exchange closure, an ECB non-publication day, and the Amsterdam crypto cutoff in winter and summer. Withhold affected values for missing prices or FX. Add support for a previously unsupported holding and verify it becomes valued month by month, prior valuations remain visible, and the relevant changes appear only when comparison values are complete.

The [Parqet pilot evidence](../research/parqet-audit.md) informed the account grouping and holding drill-down. [Portfolio Performance’s Statement of Assets](https://help.portfolio-performance.info/en/reference/view/reports/statement/) demonstrates dated account scope. [Sharesight’s valuation report](https://help.sharesight.com/multi-currency-valuation-report/) provides a reference for showing native prices, FX, and converted values.

## Required research before implementation

Complete and document a deep comparison of Parqet and the original Nestfolio before implementation begins. Start with the [Parqet research archive](../research/parqet-research/README.md), the [original Nestfolio financial contract](../../../Nestfolio/docs/plans/nestfolio-financial-contract.md), and the [original domain code](../../../Nestfolio/app/domain) and its test fixtures.

Cover the path from source records to reported results:

- Instrument and event identity, including listings, imported aliases, and repeated imports.
- Import coverage, opening holdings and cash, reconciliation, corrections, transfers, and corporate actions.
- Dated prices and FX, missing observations, and how source dates and scope affect valuation, allocation, and returns.
- Where investors can trace results back to source evidence and where owner-only or provider-dependent behavior remains unverified.

The [financial data comparison](../research/financial-data-comparison.md) fulfils this research requirement. It distinguishes observed behavior, published documentation, worked examples, and unresolved questions, and records the modules and reference cases for financial parity. The approved [shared financial result](../adr/0001-share-the-financial-result.md), [import identity](../adr/0002-preserve-source-event-identity.md), and [closed-session valuation](../adr/0003-value-verified-closed-sessions.md) decisions draw on that comparison. Market data qualification remains a pilot launch requirement.

## Later ledger review

The workflow, financial states, and acceptance criteria in this section describe the broader activity-backed review, including full performance reporting and export. The daily pilot uses the applicable ledger rules and has its own sources, default view, and acceptance criteria above.

### Investor workflow

1. **Start.** Offer **Explore sample** and **Add account**. Each invitation gives one tester access to one owner-only workspace. The separate read-only sample uses illustrative transactions and balances, real instruments and market history, and supports review and drill-downs. Testers enter and import activity in their private workspace.
2. **Establish account history.** Use a dated broker statement to confirm holdings and cash by currency at the end-of-day opening boundary. Apply later activity after that boundary. The investor explicitly confirms activity coverage after checking their records. An optional later statement is a separate statement checkpoint. A known omission or unresolved discrepancy prevents coverage confirmation for the affected period. Unknown acquisition cost leaves affected cost-basis gain figures unavailable. Corrections keep the same ledger event and add a ledger revision with the reason for the change.
3. **Import.** Support one documented Nestfolio CSV format that can cover several accounts. Preview every destination account and distinguish new, duplicate, unsupported, and conflicting rows. Identify repeat activity by account, source, and source event identifier. A changed row under an existing source event identity requires review. The investor may post valid rows after reviewing the omissions. Keep omitted rows and reasons on the import receipt and mark dependent results incomplete from the affected date until resolution. Commit matched transfer legs together, and provide paired manual entry when the legs arrive separately. The import receipt links every posted row to its ledger event and the exact ledger revision posted.
4. **Review.** On the first visit to a personal portfolio review, default to the latest completed calendar month, all owned accounts, and EUR. Keep the requested month selected if its closing valuation is incomplete. Dashboard, Holdings, Performance, and Transactions share the account selection, period, and reporting currency. Open the dated holding or ledger evidence from the relevant portfolio result.
5. **Export.** Download one private CSV directly from the same scoped result used by the dashboard. Include the selected accounts, reporting currency, requested period, actual valuation date when available, metrics, holdings, cash, and evidence references. Use separate rows for an earlier complete valuation and any supported subtotal on the requested date. Preserve unavailable statuses and reasons. If a ledger correction or market data revision changes the displayed result before download, prompt the investor to refresh and review it before exporting. The downloaded file captures the result at export time. Saved report history is deferred.

Nestfolio records deposits, withdrawals, and trades that occurred at the broker. Use **Record deposit** for an existing deposit and **Review allocation drift** when that planning workflow is available. The broker executes transactions.

### Ledger rules

The ledger supports long-only holdings, deposits, withdrawals, buys, sells, dividends, interest, fees, withholding tax, paired cash transfers, and paired currency conversions. Preserve booked dates, native amounts, and charges. Portfolio review uses trade-date cash. Withdrawable cash depends on broker settlement.

Keep the broker’s booked calendar date, its explicit same-day event sequence, and any supplied source timestamp and offset as distinct fields. Apply order by booked date and sequence within each account. Europe/Amsterdam defines the reporting period. Security session dates and FX publication dates retain their source calendars.

Store recorded amounts, quantities, prices, and FX rates as exact PostgreSQL `numeric` values. Carry decimal strings across app boundaries and preserve original source text in import evidence. Reject input outside its allowed precision or scale before writing. Derived calculations retain the financial core’s own precision and rounding rules.

Enter simple splits manually with evidence of the ratio, resulting quantities, and compatible prices. Keep mergers, spin-offs, in-kind transfers, and unresolved fractional adjustments visible for reconciliation. A later dated statement can establish a new opening boundary for future review.

#### Import contract and evidence

Start from [Nestfolio Activity CSV v1](../../../Nestfolio/docs/plans/nestfolio-financial-contract.md#canonical-nestfolio-activity-csv-v1). Keep stable source event identifiers, account and instrument references, booked date and sequence, native amounts and currencies, explicit charges, and references that link paired events. Enter opening statements and manual splits in their dedicated flows.

Keep source rows, their mappings and outcomes, and the file checksum in the private import receipt. Save the receipt, posted event links, and both legs of a matched transfer in the same posting transaction. Each posted row links to the stable ledger event and the exact ledger revision posted by the import. Compare retries against the original source event identity and payload. Corrections append a ledger revision and reason. The receipt still opens the original revision and offers a link to the current revision when it differs. When a correction changes an event that resolved an omission, reopen that resolution for review. For an opening statement, record the date, holdings, cash by currency, and source reference. The investor keeps the statement file.

Save the reviewed attempt as a private import draft so reloading preserves mappings, row selections, and review outcomes. An unposted draft expires 24 hours after its first save. Opening or editing the draft leaves that deadline fixed. At expiry, block opening and posting immediately and direct the investor to upload again.

Run local cleanup hourly. Each run deletes expired unposted drafts and their temporary source rows and review data, including drafts that expired while the local stack was off. Coordinate cleanup and posting in the database so only one can act on the draft at a time. A successful post commits a receipt with its own source evidence. The receipt survives draft cleanup and governs retries, including after a lost response.

Serialize ledger writes within each workspace. Revalidate the reviewed import inside the posting transaction. If a concurrent write changes the approved row outcomes, return the import for review. A retry of an already committed batch returns its saved receipt, including after a lost response. Enforce unique source event identity separately so overlapping uploads cannot duplicate activity.

At a statement checkpoint, compare ledger quantities and cash by currency with the statement on its date. Require exact agreement for a match. Show discrepancies and resolve them with source evidence. Confirm activity coverage separately.

### Starter assets and data

| Asset | Ticker or currency |
| --- | --- |
| SpaceX Class A | `SPCX` |
| Tesla | `TSLA` |
| Apple | `AAPL` |
| Microsoft | `MSFT` |
| Vanguard S&P 500 ETF | `VOO` |
| Euro cash | `EUR` |
| US dollar cash | `USD` |

Use the real instrument name, ticker, and verified mark consistently across the dashboard, holdings, import review, and transaction details. Use a fund mark when available or the issuer mark alongside the full fund name and ticker. Use distinct currency icons for EUR and USD cash.

The broader ledger review fixture values these five reviewed USD listings and EUR and USD cash. EUR is the default reporting currency, with USD available. Map imported aliases to the verified listing. Show unsupported holdings in the selected accounts and withhold the complete total where those holdings affect it.

Start with an operator-reviewed dataset of daily closing prices and dated exchange rates. Qualify one securities source and evaluate the ECB’s direct reference series first for FX. Before inviting testers, verify coverage for all five securities and both required FX directions, including corporate actions, source corrections, and missing observations. Confirm permitted retention, display, and export, and verify that the dashboard explains gaps that prevent a result.

Validate listing, currency, dates, session calendar, price basis, and source provenance before publishing a market data revision. Include known gaps in the reviewed dataset. Publish the entire revision atomically and treat it as immutable. A corrected observation creates a new revision and the earlier evidence remains traceable. Each review pins one market data revision so the dashboard and CSV can be reconciled against the same evidence.

Use a local operator command to stage a candidate revision from files. Preview changed observations, unresolved conflicts, and coverage gaps before asking for explicit operator confirmation to publish. Resubmitting the same validated dataset returns its existing revision. Exercise this workflow locally with controlled fixtures.

Use November 2026 for the broader ledger review's worked month. Use controlled fixtures in the preview and qualify real observations for the sample from the 31 October opening baseline through 30 November, including the Thanksgiving closure and following short session. Publish a reviewed update after each month-end and a new revision for any correction. Show the latest supported valuation date.

### Dashboard and financial states

Use the [dashboard reference image](dashboard-reference.png) for layout, the [archived prototypes](../../README.md#design-recovery) for historical interactions, and the [component CSS conventions](component-css.md) for implementation.

![Primary Nestfolio v2 dashboard reference](dashboard-reference.png)

- **Theme.** Follow the [pilot design](#pilot-design-and-pages): the Daily Review v4 light and dark themes with a theme switch.
- **Layout.** Keep a prominent value chart, adjacent allocation panel, and compact account, date, and currency controls. Use the holding cards for the overview and a sortable table for the full list. Stack the desktop panels on phones.
- **Review.** The broader ledger review reports closing value, allocation, net investment gain, and time-weighted return. Personal return is deferred. Lead with portfolio value and its actual valuation date. Inspecting the chart shows the selected day’s result. **View this date** explicitly applies that day to the shared selection. Allocation segments and holding cards carry the current selection into their detail views.
- **Value chart.** Use a single cyan line for portfolio value and leave a gap where a valuation is unavailable. Keep missing dates inspectable and link to their valuation evidence. Gain and loss coloring is deferred until the chart has a supported break-even amount for each plotted date based on external cash flows through that date in the selected scope.
- **Scope.** A transfer between two selected accounts stays inside their combined scope. With only one side selected, the transfer crosses the portfolio boundary and appears as an inflow or outflow for that account.
- **Availability.** Evaluate each metric independently. A complete closing valuation can remain available when a return is unavailable. Explain the missing evidence near the affected result. Where holdings lack prices, identify the affected holdings and show supported amounts. Show the allocation ring only when the percentages are supported.
- **Display precision.** Use the same numeric formatting across review routes, charts, tables, evidence panels, and import previews. Show EUR and USD totals and percentages to two decimal places. Show FX rates to four places and quantities and unit prices to at most four, trimming trailing zeros for quantities and unit prices. Use a threshold label for a nonzero value that would otherwise display as zero. Keep the unrounded decimal values in calculations, stored evidence, and CSV export.
- **Closed sessions.** On a verified non-trading date, use the last eligible security close if it is compatible with the holdings on the target date. Keep the quote’s source date and use the target date’s holdings and cash. Apply FX eligibility under its own calendar. A missing quote on an open session leaves the target-date value incomplete. An earlier complete valuation may be shown for the same scope with its own date. Period metrics keep the requested boundaries.
- **Reporting calendar.** Use Europe/Amsterdam. A calendar month begins after the previous month-end close and runs through the selected month-end close. Show market session and FX publication dates as source evidence. When an account opens mid-month, its supported month-end value can still appear with an explanation that full-month return is unavailable.
- **Earlier complete valuation.** If the requested close is missing, show the earlier complete value where available with its own date, alongside the supported amounts on the requested date. Keep the requested date selected and withhold the allocation ring when its denominator is incomplete. **View this date** explicitly opens the earlier review. The CSV preserves both dates and explains the gap.

Use the interactive dashboard prototype for the broader month-end review. Use controlled fixtures to verify the month-end dashboard, a missing-price state, and the path from a chart point or holding card to its evidence on desktop and phone.

### Ledger review acceptance

Run the same month-end review on desktop and phone:

1. Open the sample and confirm its instruments, names, icons, read-only review, and separation from personal accounts.
2. Set up two private accounts with dated opening holdings and cash. Preview a CSV mapped to both accounts containing a new row, a duplicate, and an unsupported row. Post the valid new row after reviewing the omission. Confirm the import receipt identifies the omitted row and links the posted row to its ledger event and the exact ledger revision posted. After a correction, confirm the posted revision is still accessible from the receipt. Reimporting adds no duplicate. A changed payload under the same source event identity goes to review. Try confirming coverage through an unresolved omission or a known statement discrepancy.
3. Inspect a transfer with both accounts selected, then with one selected. Verify the effect on external cash flow in each scope and check the dated EUR/USD conversion.
4. Review value, performance, and allocation. Follow a chart point or holding to its ledger evidence and verify that the account, date, and reporting currency carry through. Export the CSV and reconcile it to the displayed scope and valuation date.
5. Verify an evidenced closed-session valuation and a separate missing quote on an open session. Check the actual valuation and quote dates, supported amounts, allocation availability, and reasons in the dashboard and CSV. Verify a complete closing valuation and supported net investment gain with TWR unavailable.
6. Confirm another workspace cannot access the first workspace’s accounts, ledger evidence, import receipts, or exports.
7. Review a documented simple split on either side of its effective date and verify that the holdings and price units agree. Check that an unresolved fractional adjustment leaves dependent results incomplete.

Verify the local build in three layers:

1. Run the original financial parity fixtures against the ported core.
2. Use real local PostgreSQL to check decimal round trips, concurrent posting and retries, rollback, access revocation, and cross-workspace denial. Verify that opening and editing preserve the draft deadline, an expired draft cannot be opened or posted before cleanup, and the next cleanup run removes temporary data after downtime. Exercise concurrent posting and cleanup and confirm that a committed receipt and its evidence survive and remain available on retry.
3. Run the investor workflow in a browser on desktop and phone, including local email sign-in, a two-account import, evidence drill-down, and CSV reconciliation after a correction or market data revision.

Use a working November 2026 review in the app, seeded with two accounts, as the local checkpoint for the broader ledger workflow. Verify account and currency changes, a missing-price state, evidence drill-down, and matching CSV output. Then exercise the same review with local email sign-in and a private import, and verify isolation using a second workspace.

Release the broader ledger review in three checkpoints:

1. Review the interactive dashboard preview on desktop and phone using controlled fixtures.
2. Run the full workflow with test accounts, including import retries, splits, FX and cross-workspace access checks.
3. Invite testers after market data qualification, email delivery and backup recovery are verified.

Start with three to five testers who can review a month using two accounts and the supported starter assets. A tester should be able to set up or import activity, trace a surprising result to its evidence, and reconcile the private CSV to the screen independently. Collect feedback on where they got stuck without requesting their financial files. Expand once the first group completes the workflow and issues that block review are addressed.

## Architecture

Use the shared deployment, sign-in, workspace isolation, precision, and operational requirements below for the daily pilot. Apply ledger posting to dated activity from the broker connection and CSV import. Dedicated performance and export workflows belong to the broader ledger review.

Use one deployable TypeScript web app with server-owned calculations and a transactional relational database. React Router loaders and actions validate requests and call server workflows. Those workflows load the evidence and pass it to the financial core, which stays independent of HTTP, React, and PostgreSQL. React components receive calculated results with availability reasons and evidence references. Post imports, corrections, and transfer pairs inside database transactions. See [the pilot architecture decision](../adr/0004-use-one-deployable-pilot-app.md).

Run React Router Framework Mode on Node.js 24 LTS. Use Supabase for PostgreSQL and passwordless sign-in with a 6-digit email code for invited users. Administrators issue invitations. Frankfurt remains the planned region for a future managed Supabase project. See [the pilot stack decision](../adr/0005-use-react-router-and-supabase.md) and [the runtime decision](../adr/0007-run-the-pilot-on-node.md).

Issue invitations through a local operator command. An invited tester accepts the invitation by entering the emailed code. Returning testers request a code for an existing account. The server verifies the code and establishes the session. Private requests check active workspace access. Verify successful sign-in and expired, already used and wrong codes, including the lockout after repeated wrong codes, through the local test inbox and browser. Passkeys and Apple or Google sign-in are deferred. See [the sign-in decision](../adr/0008-sign-in-with-an-emailed-code.md).

In the daily pilot, give Today, Holdings, Activity, and Accounts separate routes (`/today`, `/holdings`, `/activity`, `/accounts`) under one review layout. Carry the reporting day and selected accounts in the URL (`?day=YYYY-MM-DD&accounts=…`), including in links to evidence. Without `day`, open the latest completed reporting day. Add the reporting currency to the URL when a second one is supported. The broader ledger review adds Performance and carries the requested period. Validate the selection and authorize it on the server. Chart inspection is temporary. **View this date** applies the date to the shared selection so reload and Back preserve the intended review.

Build shared React components with component CSS and shared design tokens. Follow the [component CSS conventions](component-css.md) and add an unstyled interaction primitive when a specific control needs one. Use the running app for design review and the [recoverable v4 snapshot](../../README.md#design-recovery) for comparison. Retire the prototypes after the pilot screen and workflow checks pass. In the pilot, **Explore sample** and private review share presentation components fed by server-calculated results.

Give **Explore sample** dedicated read-only routes and seed its activity separately from private workspaces. Use the same server calculations as private review. Verify that sample routes reject private record identifiers and private write routes cannot modify the sample.

Check active workspace ownership on every private financial read and write, including evidence, import receipt, and CSV export access. Use an app database role subject to row-level security and workspace-scoped constraints on related records. Verify that a different tester is denied access even when they supply an exact record identifier.

Calculate each review on demand from the authorized ledger and one pinned market data revision. Load detailed evidence when the investor opens it. Resolve the exact ledger revisions and market observations used in the review, subject to current workspace authorization. Ask the investor to refresh if the reviewed evidence can no longer be resolved. Measure the first review and CSV download on a representative local ledger before deciding whether to add a cache or background processing.

For export, resolve the same portfolio scope, requested period, and reporting currency against a consistent set of ledger and market inputs. Compare the canonical result and its supporting evidence with what the investor reviewed. Ask the investor to refresh if either changed. Allow export when an unrelated update leaves both identical. Generate the CSV from the matched server result and retain both the requested close and actual valuation date when they differ. See [the shared financial result decision](../adr/0001-share-the-financial-result.md).

Run the app on Node.js 24 LTS with local Supabase for PostgreSQL and Auth. Use the local test inbox to verify invitations and sign-in. Run the local sample with its illustrative portfolio inputs. Defer the app host, hosted backup policy, and provisioning until the pilot needs an external deployment. Before then, confirm email delivery, backup recovery, and the full operating cost. Keep preview and pilot credentials and data separate. See [the hosting decision status](../adr/0006-host-the-pilot-app-in-frankfurt.md).

Allow only operation name, outcome, duration, a generated request ID, and a predefined error code in local diagnostics. Exclude financial values, broker rows and filenames, emails, sign-in links, session credentials, and private record identifiers. Inspect financial evidence through authorized app views and use synthetic fixtures when debugging needs record-level detail.

Rebuild explicitly disposable test databases from committed migrations and deterministic fixtures. Before every migration attempt on retained data, including retries, take a fresh backup and verify an isolated restore under the [project’s migration and recovery instructions](../../AGENTS.md). Compare a meaningful application result, workspace access, and database checks against the expected state in the isolated restore. Decide the hosted backup policy when hosting is reopened.

Revoking access takes effect immediately, including for existing sessions. Data deletion follows a separate explicit request. Document retention and recovery behavior before launch.

## After the pilot

Expand broker connections and CSV coverage based on where the pilot's accounts are hardest to keep current. For historical snapshots, support importing dated holding quantities and cash by currency for an account and apply the same confirmation rules as manual entry.

Use the [Parqet feature inventory](../research/parqet-research/04-feature-inventory.md) as the checklist for portfolio-tracker parity. Later stages can expand broker formats and sync, analytics, asset types, market research, watchlists, alerts, sharing, and exports including PDF. Consider calculators when they support a concrete investor task. Community, editorial, and an integration marketplace sit outside the initial roadmap. Revisit native apps once phone-specific needs are understood.
