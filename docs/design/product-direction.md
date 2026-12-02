# Nestfolio v2 product direction

## First release

Build a private, responsive web app for self-directed investors with multiple investment accounts. The first release supports manual entry and reviewed CSV import, followed by month-end review. Investors can combine accounts in one reporting currency, review portfolio value, performance, and allocation, and follow a result to the relevant holding or ledger entry.

Start with an invite-only pilot. Each tester gets a separate private workspace. On the first visit, offer **Explore sample** and **Add account**. The sample stays separate from personal accounts. **Add account** offers manual entry, CSV import, and starting from a dated broker statement.

Start in the fresh v2 workspace and carry forward verified Nestfolio financial behavior. A complete closing valuation and return eligibility are assessed independently. A transfer between two selected accounts stays inside their combined scope and crosses the boundary when only one account is selected. See the [glossary](../../GLOSSARY.md).

Investors record activity that occurred at their brokers and use Nestfolio to review their allocation. Brokers execute deposits, withdrawals, and trades. Use **Record deposit** for an existing deposit and **Review allocation drift** when that planning workflow is available.

Support manual entry and one documented CSV format. Before saving, show the destination account and distinguish new, duplicate, and unsupported rows. A saved receipt links each posted row to its ledger entry. Reimporting the same file creates no duplicate activity. Qualify broker-specific formats against representative statements before adding them.

Start with SpaceX Class A (`SPCX`), Tesla (`TSLA`), Apple (`AAPL`), Microsoft (`MSFT`), Vanguard S&P 500 ETF (`VOO`), and EUR and USD cash. Use the same real instrument name, ticker, and verified mark across dashboard, holdings, import review, and transaction details. Use the fund mark when available or the issuer mark alongside the full fund name and ticker. Use distinct currency icons for EUR and USD cash. Crypto, individual bonds, and manually valued assets can follow with their own valuation rules.

Use verified daily closing prices and dated exchange rates. Label the sample portfolio and its illustrative transactions and balances. Use real instruments and market history in the sample. Show the latest supported valuation date and explain missing prices or exchange rates when they prevent a result.

Use a dated broker statement to establish confirmed opening holdings and cash when the activity history starts later. Import subsequent activity after that opening boundary. Unknown acquisition cost leaves affected cost-basis gain figures unavailable. Market value and period performance each depend on their own evidence.

## Dashboard

Follow the [pilot dashboard design](spec.md#dashboard-and-financial-states) and [component CSS conventions](component-css.md). Keep the deep navy surfaces, prominent portfolio value chart, adjacent allocation panel, and compact account, date, and currency controls. Use the holding cards for the overview, with a sortable full holdings table and a stacked layout on phones. Allocation opens a path into the underlying holdings.

Dashboard, Holdings, Performance, and Transactions share the account, date, and reporting currency selection. Chart inspection shows the result for the inspected day. **View this date** explicitly applies the day to the shared selection.

Show the result each metric's evidence supports. When a return is unavailable, state the reason near that metric. When holdings lack prices, identify them and show supported amounts. Show the allocation ring only when the percentages are supported.

**Export report** downloads a private CSV for the selected accounts, period, and reporting currency. Include the actual valuation date and explain unavailable metrics. A formatted PDF can follow later.

## Pilot acceptance

Complete a month-end review on desktop and phone. Establish opening balances for two accounts, import and reimport a CSV without duplicate entries, and inspect a transfer with both accounts selected and then with one selected. Review value, performance, and allocation, follow a dashboard figure to its ledger evidence, and confirm the CSV matches the displayed scope. Repeat with a missing price and verify the dashboard and export preserve supported results and explain the gap.

Before inviting testers, verify that the chosen sources cover daily closing prices for all five starter securities and the required dated EUR/USD rates. Check coverage around corporate actions and missing observations, confirm permitted use, and verify the dashboard explains any gap that prevents a result.

## Before implementation

Complete a deep review of how the original Nestfolio and Parqet handle financial data. Start with the existing Parqet audit and the original Nestfolio financial contract, domain modules, and test fixtures. Compare instrument and event identity, imports and duplicate detection, opening statements, corrections, corporate actions, price and FX sourcing, missing observations, and how the ledger supports valuation and returns. Separate observed Parqet behavior, published documentation, and open questions about its internal methods.

Use the findings to decide which Nestfolio calculation modules and fixtures to reuse, adapt, or replace while preserving the agreed financial behavior. Keep the reuse decision open until this review is complete. The research is deferred and must be completed before implementation starts.

Use an interactive dashboard prototype as the first design checkpoint. Use the [fixture preview](../../previews/dashboard/index.html) and the approved starter assets. Review the month-end dashboard, a missing-price case, and the path from chart or holding to evidence at desktop and phone widths before connecting personal accounts.

## Longer-term scope

Use the original Nestfolio Parqet audit as the capability checklist for portfolio-tracker parity. Pursue broader import and broker sync coverage, analytics, market research, watchlists, alerts, sharing, and exports in stages. Consider calculators when they support a concrete investor task. Community, editorial, and an integration marketplace sit outside the initial roadmap. Revisit native apps once phone-specific needs are understood.
