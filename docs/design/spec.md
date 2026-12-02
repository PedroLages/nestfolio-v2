# Nestfolio v2 product specification

## First release

Nestfolio v2 is a private, responsive web app for self-directed investors who want to see how their investments are doing across accounts. The invite-only pilot shows a combined EUR portfolio value, the latest completed day's net investment gain, and the holdings that drove it. Month-end review supports looking back. Each invited investor gets a private workspace and access to a separate read-only sample.

Build in the fresh v2 workspace and preserve the original Nestfolio’s verified financial behavior. The research below will determine which existing modules and tests to reuse. The [glossary](../../GLOSSARY.md) defines the terms used in this spec.

## Daily portfolio pilot

### Daily review

- Open to all tracked accounts and the latest completed reporting day in Europe/Amsterdam. Show the date of the result. During the day, keep the latest completed result visible until the next is available.
- Show closing portfolio value and daily **net investment gain** in EUR. Calculate the gain from the opening and closing values for the same portfolio scope, less net external cash flow. A transfer across accounts within that scope stays internal. With one side selected, it crosses the scope boundary. Apply the same rule to the accounts covered by a partial result. If the necessary transfer or other cash flow evidence is missing, withhold the affected gain.
- Show which holdings contributed most to the day's result. Group the same canonical instrument across accounts, with a breakdown by account and a way to filter the review to one account. Keep the date and scope when opening holding, price, or FX evidence.
- Evaluate value and gain separately. When only some accounts have sufficient evidence for a metric on the selected date, show the supported amount with its coverage, for example **−€200 across 1 of 2 accounts**. Identify the affected account and the missing or stale input. Require evidence through the reporting boundary before treating an account as current, including when there was no activity. Preserve the date of earlier results.

### Account data and market data

- Prove the workflow with two accounts the pilot investor checks regularly. Use one read-only broker connection and one activity CSV import. Choose the broker and CSV format after confirming the pilot accounts and verifying coverage. The pilot needs dated starting holdings and cash plus subsequent activity, including deposits, withdrawals, and trades. Confirm that each source can establish coverage through the reporting boundary and reconcile the derived holdings and cash against broker records.
- Automatically fetch end-of-day market observations from built-in sources for the pilot's stocks, ETFs, crypto, and currency conversion. Qualify the exact listings, crypto pairs, and currencies held in the two accounts. Verify historical coverage, permitted use, observation times, and the treatment of market closures before selecting sources. Add sources as needed for coverage. Nestfolio chooses the sources by default and shows the observation date or time and source in holding details.
- Validate the instrument, currency, reporting cutoff, and price basis before using observations in a result. Retain the source and actual observation date or time. Apply the eligible prior close for a verified closed session and mark an expected missing quote or rate as unavailable. Use the [activity-backed review workflow](#investor-workflow) for applicable evidence and import rules. Provider overrides and intraday results are deferred.

### Daily pilot acceptance

1. Reconcile one worked day across two accounts on desktop and phone. Ingest one account over the read-only connection and import the other from CSV. Use automatic market data and reconcile opening value, external cash flows, daily gain, and closing value to the fixture. Include a deposit and verify that it changes portfolio value without counting as investment gain.
2. Hold the same instrument in both accounts. Verify its combined contribution, its account breakdown, and the price and FX evidence. Check that a transfer between the two accounts stays internal in the combined view and crosses the portfolio boundary in either single-account view.
3. Delay one account update and verify that the dashboard identifies the stale account and labels each supported amount with its coverage. Restore the input and verify the combined results. Repeat with an expected missing price and verify the holding and source details explain the gap.
4. Open the dashboard before the next daily result is ready and verify it shows the latest completed result with its date. Verify the read-only sample and private workspace isolation before inviting testers.

## Required research before implementation

Complete and document a deep comparison of Parqet and the original Nestfolio before implementation begins. Start with the [existing Parqet research](../../../Nestfolio/docs/research/parqet-research/README.md), the [original Nestfolio financial contract](../../../Nestfolio/docs/plans/nestfolio-financial-contract.md), and the [original domain code](../../../Nestfolio/app/domain) and its test fixtures.

Cover the path from source records to reported results:

- Instrument and event identity, including listings, imported aliases, and repeated imports.
- Import coverage, opening holdings and cash, reconciliation, corrections, transfers, and corporate actions.
- Dated prices and FX, missing observations, and how source dates and scope affect valuation, allocation, and returns.
- Where investors can trace results back to source evidence and where owner-only or provider-dependent behavior remains unverified.

The research must cite its evidence, distinguish directly observed Parqet behavior from published documentation and unresolved details, and identify which Nestfolio modules and fixtures to reuse, adapt, or replace. Include reference cases for verifying financial parity. Keep the reuse decision open until the research is complete.

## Activity-backed month-end review

The workflow below covers the broader historical review and reporting. The daily pilot has its own sources, default view, and acceptance criteria above.

### Investor workflow

1. **Start.** Offer **Explore sample** and **Add account**. The sample uses illustrative transactions and balances, real instruments and market history, and stays separate from personal accounts. Each tester has a private workspace.
2. **Establish account history.** Support manual entry and a dated broker statement for confirming opening holdings and cash. Apply later activity after the opening boundary. Unknown acquisition cost leaves affected cost-basis gain figures unavailable. Market value and period performance each depend on their own evidence.
3. **Import.** Support one documented Nestfolio CSV format. Before saving, show the destination account and distinguish new, duplicate, and unsupported rows. A receipt links each posted row to its ledger entry. Reimporting the same file creates no duplicate activity.
4. **Review.** Open Dashboard, Holdings, Performance, or Transactions with the same account selection, period, and reporting currency. Combine two or more accounts or review one independently. Open the dated holding or ledger evidence from the relevant portfolio result.
5. **Export.** Download a private CSV for the selected accounts, period, and reporting currency. Include the actual valuation date, results matching the displayed scope, and reasons for unavailable metrics.

Nestfolio records deposits, withdrawals, and trades that occurred at the broker. Use **Record deposit** for an existing deposit and **Review allocation drift** when that planning workflow is available. The broker executes transactions.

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

Use verified daily closing prices and dated exchange rates. For the broader review fixture, verify coverage for all five securities and the required EUR/USD rates, including behavior around corporate actions and missing observations. Confirm the permitted use of the data and verify the dashboard explains any gaps that prevent a result.

### Dashboard and financial states

Use the [dashboard reference image](dashboard-reference.png) for layout, the [interactive preview](../../previews/dashboard/index.html) for the selected treatment and interactions, and the [component CSS conventions](component-css.md) for implementation.

![Primary Nestfolio v2 dashboard reference](dashboard-reference.png)

- **Theme.** The pilot review workspace uses one deep navy theme with a dark sidebar. A workspace theme switcher is deferred. The sign-in palette will be decided when reviewing that screen.
- **Layout.** Keep a prominent value chart, adjacent allocation panel, and compact account, date, and currency controls. Use the holding cards for the overview and a sortable table for the full list. Stack the desktop panels on phones.
- **Review.** Lead with portfolio value and its actual valuation date. Show compact net investment gain and time-weighted return figures when supported. Inspecting the chart shows the selected day’s result. **View this date** explicitly applies that day to the shared selection. Allocation segments and holding cards carry the current selection into their detail views.
- **Value chart.** Use a single cyan line for portfolio value and leave a gap where a valuation is unavailable. Keep missing dates inspectable and link to their valuation evidence. Gain and loss coloring is deferred until the chart has a supported break-even amount for each plotted date based on external cash flows through that date in the selected scope.
- **Scope.** A transfer between two selected accounts stays inside their combined scope. With only one side selected, the transfer crosses the portfolio boundary and appears as an inflow or outflow for that account.
- **Availability.** Evaluate each metric independently. A complete closing valuation can remain available when a return is unavailable. Explain the missing evidence near the affected result. Where holdings lack prices, identify the affected holdings and show supported amounts. Show the allocation ring only when the percentages are supported.

Use the interactive dashboard prototype for the broader month-end review. Use controlled fixtures to verify the month-end dashboard, a missing-price state, and the path from a chart point or holding card to its evidence on desktop and phone.

### Month-end review acceptance

Run the same month-end review on desktop and phone:

1. Open the sample and confirm its instruments, names, icons, and separation from personal accounts.
2. Set up two private accounts with dated opening holdings and cash. Preview and save a CSV containing a new row, a duplicate, and an unsupported row. Confirm the receipt links the posted row to the correct ledger entry and reimporting creates no duplicate.
3. Inspect a transfer with both accounts selected, then with one selected. Verify the effect on external cash flow in each scope and check the dated EUR/USD conversion.
4. Review value, performance, and allocation. Follow a chart point or holding to its ledger evidence and verify that the account, date, and reporting currency carry through. Export the CSV and reconcile it to the displayed scope and valuation date.
5. Repeat with a missing price. Verify the affected result and allocation ring are withheld as appropriate, supported amounts remain available, and the dashboard and CSV explain the gap. Verify a separate case where the closing valuation is complete and a return is unavailable.
6. Confirm another pilot workspace cannot access the first workspace’s accounts, ledger evidence, import receipts, or exports.

## After the pilot

Expand broker connections and CSV coverage based on where the pilot's accounts are hardest to keep current. For historical snapshots, support importing dated holding quantities and cash by currency for an account and apply the same confirmation rules as manual entry.

Use the [Parqet feature inventory](../../../Nestfolio/docs/research/parqet-research/04-feature-inventory.md) as the checklist for portfolio-tracker parity. Later stages can expand broker formats and sync, analytics, asset types, market research, watchlists, alerts, sharing, and exports including PDF. Consider calculators when they support a concrete investor task. Community, editorial, and an integration marketplace sit outside the initial roadmap. Revisit native apps once phone-specific needs are understood.
