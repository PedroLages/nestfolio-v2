# Share one financial result across the dashboard and CSV

Port the original Nestfolio’s verified decimal arithmetic, ledger replay, and valuation and return rules with their parity fixtures into the new v2 web app. Use the same scoped, versioned result for the dashboard and on-demand private CSV because an independent export calculation in the original produced a complete zero gain when a missing closing price made canonical gain unavailable. Keep eligibility independent per metric so a return gap can coexist with a complete valuation.

At download, resolve the same scope, period, and reporting currency using consistent ledger and market inputs. Compare the canonical result and supporting evidence with the reviewed result. Require a refresh when either changes. An unrelated update may still export if both are identical. Generate the CSV from the matched result.

Calculate the review on demand from the authorized ledger and one pinned market data revision. On drill-down, authorize access and resolve the exact ledger revisions and market observations behind the reviewed calculation. Prompt for a refresh if those references can no longer be resolved. Measure a representative local review and CSV download before considering caching or background processing.
