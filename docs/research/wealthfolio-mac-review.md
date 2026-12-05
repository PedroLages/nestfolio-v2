# Wealthfolio for Mac

**Reviewed 2 December 2026 · Installed version 3.13.1**

Wealthfolio is a local-first personal finance app with investment tracking, net worth, spending, and goals in one desktop workspace. I tested CSV import through posting, then followed the same data from the dashboard into the account, holdings, price history, activities, and Insights. The import review makes listing matches visible before saving. In the populated app, the holding detail makes it easier to tell whether a gain includes realized P&L or income. [Official documentation](https://wealthfolio.app/docs/introduction/) · [Source repository](https://github.com/wealthfolio/wealthfolio)

## What I explored in the Mac app

I first inspected an empty transaction-tracked account and ran a small synthetic CSV through pre-import validation. I then created a separate local profile, **Demo — Synthetic Portfolio**, for the posted test below.

| Area | What I observed |
| --- | --- |
| Dashboard | Investments, Net Worth, and Spending share the same top-level dashboard. Investments leads with portfolio value and offers period presets, custom dates, a balance-visibility control, and sections for accounts, holdings, and goals. Net Worth has an expandable breakdown. Spending has category views, recent activity, a monthly budget, and event tracking for things like trips. |
| Insights | Separate Overview, Performance, Income, and Spending views. Overview exposes account scope, asset classes, sectors, regions, target allocation, and concentration. Performance offers account comparison, a benchmark picker, custom date ranges, and explanations for metrics such as time-weighted return. The empty account gave no performance series to inspect. |
| Holdings and Activities | Holdings separates investments, assets, and liabilities. Its empty state links directly to manual transaction entry and CSV import. Activities offers investment and spending views, filters for date, account, type, instrument, and status, and a distinct edit mode. The add menu includes holdings transfers and transfer matching. |
| Goals and Assistant | Goals had a dedicated empty state for starting a financial goal. Assistant opened to an AI-provider setup prompt. I stopped at those entry points. |
| Settings and Connect | Settings groups accounts, portfolios, contribution limits, classifications, data export, and market data. The market-data screen shows provider priority. Backup & export has separate backup and data export tabs. Connect showed device sync controls, a broker-sync upgrade prompt, and a cloud backup section. I inspected those controls without initiating a sync or backup. |

The sidebar was collapsed into icons when I opened the app. It has an expand control and a ⌘K command palette whose description covers navigation, actions, accounts, and holdings. On the dashboard, the account and holdings sections are easy to find. The distinction between Dashboard and Insights becomes clearer after opening both, particularly because each has a Spending view.

## CSV import walkthrough

I used three synthetic USD activities with the app’s native column names: a $1,000 deposit, a two-share VOO buy at $200 per share with a $1 fee, and a $3 dividend.

1. From **Holdings → Import from CSV**, I chose the destination account and opened the file. The upload screen previewed all three source rows and exposed a template selector and parse settings.
2. **Configure Mapping** showed the recognized columns, activity types, and row-inclusion controls. The app recognized the three activity types without manual mapping in this file.
3. **Review Assets** grouped the two VOO rows and auto-resolved the ticker to **Vanguard S&P 500 ETF · USD · NYSE Arca**. It offered **Remap** and **Edit** before proceeding.
4. **Review Activities** marked all three rows valid. The editable table showed date, account, type, symbol, quantity, price, amount, currency, fee, tax, and FX rate. I canceled before continuing to import and verified that Activities still showed no records.

Seeing the exchange and currency alongside the matched ticker gives the user a concrete way to spot a wrong listing before saving. This first file used the native CSV schema and a readily identifiable US ETF. Wealthfolio’s guide documents per-account mappings and broker-specific recipes. [CSV import guide](https://wealthfolio.app/docs/guide/csv-import/)

## Populated portfolio test

I created **Demo Brokerage — USD** in Transactions mode and imported eight fictional activities dated 12 October to 6 November 2026. A fresh profile let me upload and map the file before creating an account, then blocked progression until the rows had an account assignment. After I selected the demo account, Wealthfolio resolved all five instruments, validated all eight rows, and reported **8 imported · 0 skipped**. Activities then showed **8/8 activities**.

| Instrument | Match shown by Wealthfolio | Fictional activity | Final quantity |
| --- | --- | --- | ---: |
| TSLA | Tesla, Inc. · Nasdaq · USD | Bought 10, sold 2 | 8 |
| SPCX | Space Exploration Technologies Corp. · Nasdaq · USD | Bought 15 | 15 |
| BTC | Bitcoin USD | Bought 0.05 | 0.05 |
| SOL | Solana USD | Bought 20 | 20 |
| TSM | Taiwan Semiconductor Manufacturing Company Limited · NYSE · USD | Bought 12, received a $12 dividend | 12 |

The eighth activity was a $25,000 deposit. The five purchases used $18,576 including fees. The sale returned $879 net and the dividend added $12, giving **$7,315** in cash. This matched the Holdings, account, and Insights screens. The transaction amounts are fictional. Portfolio values below use the prices Wealthfolio showed during the review.

| Screen | What the populated view showed |
| --- | --- |
| Dashboard | The three-month Investments view put total value and period change above the chart, followed by the account and five position cards. On the final pass it showed **$21,749.98** and **−13.00%**. The account detail matched the final dashboard total. An earlier dashboard pass showed $21,748.06, so these figures describe the UI at the time of each observation. |
| Account detail | An account chart and snapshot-marker control sit above cash, investments, net contribution, cost basis, and return measures. Holdings and Activities switch within the account. The chart had a dated historical readout showing total value and net deposit together. |
| Holdings | The open table showed the five positions and a separate USD cash row. It included quantity, today’s price, value, and gain figures. The dashboard used “shares” for BTC and SOL as well as equities. Insights counted six holdings in its summary and five in the allocation visualization while still including cash in the allocation total. |
| Holding detail | Tesla’s page exposed book value, average cost, weight, unrealized and realized P&L, and a chart toggle for activity markers and average cost. It reported **$38.80 realized P&L**, which matches the $879 net sale proceeds less $840.20 of allocated cost in this fixture. Price History exposed dated OHLC rows and a Manual switch. Quote-provider provenance remained unverified. |
| Allocation and performance | Insights showed **46.0% equity**, **33.6% cash**, and **20.4% digital assets** on the final pass. Performance showed time-weighted and money-weighted returns, volatility, and max drawdown. Adding the S&P 500 put portfolio and benchmark series in the comparison table, with a separate control for which series supplied the headline metrics. |

TSM exposed a labeling issue worth testing in Nestfolio. For the same $4,539.84 position value, the dashboard card showed **+$1,118.84** while the Holdings row showed **+$1,130.84**. The detail page supplied the explanation: **$1,118.84** in unrealized P&L and **$12.00** in income yielded **$1,130.84** in total return. Users should be able to tell from the compact view which measure they’re reading, especially when comparing rows across screens.

### Populated screenshots

These captures show the same synthetic profile on 2 December 2026. The dashboard and Performance screenshots use the six-month range. The dashboard showed $21,731.68 at capture time, with different BTC and SOL prices from the earlier review.

**Investments dashboard.** The portfolio total and change sit above the value chart. The account card and position cards start below it.

![Wealthfolio Investments dashboard with a six-month value chart, demo brokerage account, and holdings cards](wealthfolio-mac-review-assets/dashboard.jpg)

**Holdings.** The table shows all five instruments and USD cash, with quantity, today’s price, total value, and total return columns.

![Wealthfolio Holdings table showing BTC, SOL, SPCX, TSLA, TSM, and $7,315 in USD cash](wealthfolio-mac-review-assets/holdings.jpg)

**Performance.** Portfolio return, volatility, and drawdown appear above the chart. The chart and table compare All Portfolio with the S&P 500.

![Wealthfolio Performance view with return and risk metrics and a two-line portfolio versus S&P 500 chart](wealthfolio-mac-review-assets/performance.jpg)

**TSM holding detail.** The position summary beside the price chart shows the $12 dividend separately from unrealized P&L and total return.

![Wealthfolio TSM holding detail showing the price chart, $1,118.84 unrealized P&L, $12 income, and $1,130.84 total return](wealthfolio-mac-review-assets/holding-detail-tsm.jpg)

## Tracking and data ownership

Wealthfolio’s documentation describes two account tracking modes. Transactions derives positions from activity history. Holdings starts with positions or balance snapshots, which reduces setup when a broker’s full history is unavailable. The installed account showed Transactions mode. I did not run a Holdings-mode import. [Tracking modes](https://wealthfolio.app/docs/concepts/tracking-modes/) · [Accounts and portfolios](https://wealthfolio.app/docs/guide/accounts/)

Wealthfolio documents local storage for standalone use and optional Connect services for device and broker sync. Its FAQ distinguishes restorable backups from CSV and JSON exports intended for spreadsheets or other apps. I verified the relevant screens and tabs. Sync, export contents, encryption, and restore are outside this review. [Standalone and Connect](https://wealthfolio.app/docs/introduction/) · [Backup and export FAQ](https://wealthfolio.app/docs/faq/)

## What applies to Nestfolio v2

- **Put listing evidence in the import review.** Show the source symbol alongside the matched canonical instrument, exchange, and currency. Carry those details into the holding so the investor can inspect the listing, price, and FX evidence behind a result.
- **Keep the daily review focused.** Wealthfolio gives performance and allocation their own space in Insights. For Nestfolio’s daily pilot, the first screen can stay centered on the latest completed reporting day, closing EUR value, daily net investment gain, and the holdings that drove it. Date and portfolio scope should carry through the drill-down.
- **Show coverage alongside the result.** A CSV row passing validation establishes that the importer accepted its fields. Nestfolio’s two-account pilot also needs dated starting holdings and cash, account coverage through the reporting boundary, and reconciled valuations and flows. If inputs are missing, the spec calls for showing the supported amount and which accounts contribute to it. This review did not establish how Wealthfolio handles an equivalent partially covered result.
- **Keep the metric label with the number.** Give current value, daily net investment gain, unrealized P&L, and income explicit labels where they appear. Use the same labels on the portfolio, account, and holding views whenever they represent the same calculation. Use asset-appropriate units for position quantities.

[Nestfolio v2 product specification](../design/spec.md)

## Review limits

This was a hands-on desktop review of one USD account with synthetic transactions. I reconciled cash, final quantities, and the realized P&L on the partial TSLA sale. Broker sync, FX conversion, cross-account transfers, duplicate re-import, quote provenance, and independent calculation of historical returns remain unverified. I left Wealthfolio open on the demo dashboard so the populated views can be revisited.
