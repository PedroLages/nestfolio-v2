# Nestfolio v2 product specification

## First release

Nestfolio v2 is a private, responsive web app for self-directed investors with multiple investment accounts. The first release serves an invite-only pilot. An investor can bring in activity, review a month across accounts in one reporting currency, and trace a surprising number back to the holding or ledger entry behind it.

Build in the fresh v2 workspace and preserve the original Nestfolio’s verified financial behavior. The research below will determine which existing modules and tests to reuse. The [glossary](../../GLOSSARY.md) defines the terms used in this spec.

## Required research before implementation

Complete and document a deep comparison of Parqet and the original Nestfolio before implementation begins. Start with the [existing Parqet research](../../../Nestfolio/docs/research/parqet-research/README.md), the [original Nestfolio financial contract](../../../Nestfolio/docs/plans/nestfolio-financial-contract.md), and the [original domain code](../../../Nestfolio/app/domain) and its test fixtures.

Cover the path from source records to reported results:

- Instrument and event identity, including listings, imported aliases, and repeated imports.
- Import coverage, opening holdings and cash, reconciliation, corrections, transfers, and corporate actions.
- Dated prices and FX, missing observations, and how source dates and scope affect valuation, allocation, and returns.
- Where investors can trace results back to source evidence and where owner-only or provider-dependent behavior remains unverified.

The research must cite its evidence, distinguish directly observed Parqet behavior from published documentation and unresolved details, and identify which Nestfolio modules and fixtures to reuse, adapt, or replace. Include reference cases for verifying financial parity. Keep the reuse decision open until the research is complete.

## Investor workflow

1. **Start.** Offer **Explore sample** and **Add account**. The sample uses illustrative transactions and balances, real instruments and market history, and stays separate from personal accounts. Each tester has a private workspace.
2. **Establish account history.** Support manual entry and a dated broker statement for confirming opening holdings and cash. Apply later activity after the opening boundary. Unknown acquisition cost leaves affected cost-basis gain figures unavailable. Market value and period performance each depend on their own evidence.
3. **Import.** Support one documented Nestfolio CSV format. Before saving, show the destination account and distinguish new, duplicate, and unsupported rows. A receipt links each posted row to its ledger entry. Reimporting the same file creates no duplicate activity.
4. **Review.** Open Dashboard, Holdings, Performance, or Transactions with the same account selection, period, and reporting currency. Combine two or more accounts or review one independently. Open the dated holding or ledger evidence from the relevant portfolio result.
5. **Export.** Download a private CSV for the selected accounts, period, and reporting currency. Include the actual valuation date, results matching the displayed scope, and reasons for unavailable metrics.

Nestfolio records deposits, withdrawals, and trades that occurred at the broker. Use **Record deposit** for an existing deposit and **Review allocation drift** when that planning workflow is available. The broker executes transactions.

## Starter assets and data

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

Use verified daily closing prices and dated exchange rates. Before inviting testers, verify coverage for all five securities and the required EUR/USD rates, including behavior around corporate actions and missing observations. Confirm the permitted use of the data and verify the dashboard explains any gaps that prevent a result.

## Dashboard and financial states

Use the [dashboard reference image](dashboard-reference.png) for layout, the [interactive preview](../../previews/dashboard/index.html) for the selected treatment and interactions, and the [component CSS conventions](component-css.md) for implementation.

![Primary Nestfolio v2 dashboard reference](dashboard-reference.png)

- **Theme.** The pilot review workspace uses one deep navy theme with a dark sidebar. A workspace theme switcher is deferred. The sign-in palette will be decided when reviewing that screen.
- **Layout.** Keep a prominent value chart, adjacent allocation panel, and compact account, date, and currency controls. Use the holding cards for the overview and a sortable table for the full list. Stack the desktop panels on phones.
- **Review.** Lead with portfolio value and its actual valuation date. Show compact net investment gain and time-weighted return figures when supported. Inspecting the chart shows the selected day’s result. **View this date** explicitly applies that day to the shared selection. Allocation segments and holding cards carry the current selection into their detail views.
- **Value chart.** Use a single cyan line for portfolio value and leave a gap where a valuation is unavailable. Keep missing dates inspectable and link to their valuation evidence. Gain and loss coloring is deferred until the chart has a supported break-even amount for each plotted date based on external cash flows through that date in the selected scope.
- **Scope.** A transfer between two selected accounts stays inside their combined scope. With only one side selected, the transfer crosses the portfolio boundary and appears as an inflow or outflow for that account.
- **Availability.** Evaluate each metric independently. A complete closing valuation can remain available when a return is unavailable. Explain the missing evidence near the affected result. Where holdings lack prices, identify the affected holdings and show supported amounts. Show the allocation ring only when the percentages are supported.

The first design checkpoint is an interactive dashboard prototype using the reference and the starter assets. Review the month-end dashboard, a missing-price state, and the path from a chart point or holding card to its evidence on desktop and phone before connecting personal accounts.

## Pilot acceptance

Run the same month-end review on desktop and phone:

1. Open the sample and confirm its instruments, names, icons, and separation from personal accounts.
2. Set up two private accounts with dated opening holdings and cash. Preview and save a CSV containing a new row, a duplicate, and an unsupported row. Confirm the receipt links the posted row to the correct ledger entry and reimporting creates no duplicate.
3. Inspect a transfer with both accounts selected, then with one selected. Verify the effect on external cash flow in each scope and check the dated EUR/USD conversion.
4. Review value, performance, and allocation. Follow a chart point or holding to its ledger evidence and verify that the account, date, and reporting currency carry through. Export the CSV and reconcile it to the displayed scope and valuation date.
5. Repeat with a missing price. Verify the affected result and allocation ring are withheld as appropriate, supported amounts remain available, and the dashboard and CSV explain the gap. Verify a separate case where the closing valuation is complete and a return is unavailable.
6. Confirm another pilot workspace cannot access the first workspace’s accounts, ledger evidence, import receipts, or exports.

## After the pilot

Use the [Parqet feature inventory](../../../Nestfolio/docs/research/parqet-research/04-feature-inventory.md) as the checklist for portfolio-tracker parity. Later stages can expand broker formats and sync, analytics, asset types, market research, watchlists, alerts, sharing, and exports including PDF. Consider calculators when they support a concrete investor task. Community, editorial, and an integration marketplace sit outside the initial roadmap. Revisit native apps once phone-specific needs are understood.
