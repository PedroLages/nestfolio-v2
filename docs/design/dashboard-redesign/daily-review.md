# Daily review design brief

4 December 2026 · Desktop and phone

The daily review helps a self-directed investor explain what happened across their accounts on the latest completed reporting day. They should be able to read the closing portfolio value and net investment gain, explain the difference between gain and change in value, and trace a holding’s contribution to its account, price and FX evidence. The [daily pilot specification](../spec.md#daily-portfolio-pilot) defines the financial behavior. The [dashboard evaluation](evaluation.md) compares the three existing navy prototypes on the same worked day.

## Confirmed decisions

| Decision | How to verify it |
| --- | --- |
| Use the daily review on desktop and phone as the primary design scenario. Start with all tracked accounts and the latest completed reporting day in Europe/Amsterdam. | Open before the next result is ready. The same completed date, account scope, EUR closing value and gain are visible on both devices. |
| Open holding details in a side panel on desktop and a full-screen detail view on phone. Carry the selected date and account scope into the detail and evidence. | Open a holding from a filtered, sorted list. Inspect price and FX evidence. Return to the same selection, sort, scroll position and originating control. |
| Give each headline metric its own coverage. Put that coverage next to the supported amount and give access to the affected account and missing or stale input. | Delay one of two accounts. Check the coverage of value and gain independently. Restore the input and verify the combined result. |
| Turn reference research into a design decision and a check using Nestfolio fixtures. | Each observation below names an interaction and the fixture that can test it. |
| Lead with the daily statement and holding contributions. Put portfolio history after the daily explanation. | At desktop width the statement and contributors can be scanned together. At 320 × 640 the reporting date, scope, closing value and gain fit in the first viewport. |
| Show signed contribution bars for the selected day and a single closing-value line for history. A date inspected on the chart applies only through **View this date**. | Compare a gain and a loss around the same zero baseline. Inspect a history point and a missing date on desktop and phone, then explicitly apply a date. |
| Default portfolio history to **30D** with **90D**, **YTD**, **1Y** and **All** available. Applying an earlier point keeps the displayed window. | Verify each preset and its actual dates against limited history and a year boundary. Apply an earlier point and inspect its neighbors in the same window. |
| Use a dedicated, searchable full holdings view. Rank by **Biggest impact** by default and carry over the date and account scope. | Compare a large loss with a smaller gain. Search for a shared holding, open its detail, and verify that returning restores the list on desktop and phone. |
| Lead holding detail with daily contribution and EUR closing value, then show each account’s closing quantity, value and contribution. Expand price and FX evidence inline under its account. | Trace the shared holding across both accounts. Open evidence from a missing-data link and return to the originating review or list. |
| Show incomplete coverage beside the affected metric and link the issue to its account or holding evidence. Keep the requested day in view, with any earlier complete close dated separately. | Check stale activity, missing price, missing FX and pending results on both screen sizes. Verify different coverage for value and gain and explicitly open the earlier close. |
| Apply all-accounts or single-account selection immediately. Apply a single reporting day explicitly from the calendar. Desktop uses anchored controls, while phone uses an account sheet and a full-screen date picker. | Change the account without moving the date. Cancel a draft date, then apply one and verify that both pickers show the committed result. |
| Update the statement, holdings, chart, coverage and evidence together for the applied selection. Reload and browser history restore committed account and date choices. | Switch accounts rapidly and deliver responses out of order. Verify the last applied selection controls the result. Use Back from the new selection and reconcile the transfer in the restored scope. |
| Keep prior figures readable under their own date and account scope while a new selection loads. Keep their drill-down controls inactive when they belong to a different selection. | Simulate a slow account change at desktop and phone widths. Verify the requested selection and prior figures stay clearly labeled and the new result replaces them together. |
| Give each empty state a reason and a relevant action. Keep supported results visible on a valid cash-only day. | Check a new workspace, an account awaiting its first data, a pre-tracking day and a cash-only day. |
| Offer Retry where the request failed and repeat the same date and account scope. Clear private figures immediately if workspace access ends. | Fail review, history and holding evidence requests separately. Verify local recovery and check that revoking access removes private data. |

## Desktop and phone layout

Use the Closing Statement prototype for the main reading order, Holding Contributions for the signed breakdown and Account Ledger for coverage details. Keep the existing deep navy design system.

| Area | Desktop | Phone |
| --- | --- | --- |
| Header and scope | Keep workspace navigation in the sidebar. Put the reporting day and account selector in the page header. | Use a compact workspace header and two labeled controls that can wrap. Keep the reporting date, selected scope, closing value and net investment gain in the first viewport at 320 × 640 CSS px. |
| Daily statement | Lead with closing value and signed net investment gain. Place opening value and net external cash flow in the same statement so the four terms can be read together. | Give each headline amount room to wrap its label or coverage. Continue with the opening value and cash flow figures directly below in aligned rows. |
| Holding contributions | Put the leading contributors beside the statement when both areas fit. When space tightens, stack them in reading order. Offer the full sortable list from this section. | Put the signed contributor rows immediately after the statement. A row opens the full-screen holding detail. |
| Coverage and evidence | Attach the coverage message to its metric. The link opens evidence for the affected account or holding. The holding panel keeps the parent review visible. | Keep coverage next to the amount. Use a labeled back control in the detail view. |
| Portfolio history | Give the history chart a separate section beneath the daily statement and holding contributions. | Place history after the daily explanation and contributors. Offer a dated values list as an alternative to chart interaction. |

The statement can reconcile opening value + net external cash flow + net investment gain = closing value when all four terms cover the same accounts and dates. If value and gain have different coverage, show the individually supported amounts with their coverage and explain which evidence would make reconciliation possible. An earlier complete close keeps its actual date. A confirmed zero, an unavailable amount and a pending result each have distinct labels.

## Component inventory

| Component | Content and interaction |
| --- | --- |
| **Review scope controls** | Date and account selection, with all tracked accounts as the entry point. Every dependent area shows the same applied selection. A previous result retains its labels while another selection loads. |
| **Daily statement** | Closing value and signed net investment gain, plus opening value and net external cash flow. Use the existing [StatTile](../style-guide/components/StatTile/README.md) and [Delta](../style-guide/components/Delta/README.md) treatments where they fit. Cash flow uses neutral emphasis. |
| **Metric coverage** | Place account count beside the amount whenever coverage is incomplete. Label the missing or stale input and offer a direct route to evidence. Keep the wording meaningful without relying on status color. |
| **Holding contribution rows** | Instrument, signed EUR contribution and an optional bar on a shared zero baseline. Use the row as the accessible action and carry the review selection into the holding. The full list exposes exact amounts and sorting. |
| **Holding detail and evidence** | Holding identity, selected date and scope, signed contribution, and per-account breakdown. Price and FX details show the eligible observation, native currency or pair, source and observation time or date. Show an available FX observation independently when the quote is missing. |
| **Portfolio history** | Adapt the existing [PortfolioChart](../style-guide/components/PortfolioChart/README.md) inspection pattern and provide a dated values list. Keep the selected review date and any inspected chart date distinct until the user applies the inspected date. |

## Charts

| Chart | Encodes | Interaction and missing data |
| --- | --- | --- |
| **Daily holding contributions** | Signed EUR contribution for the selected date and scope, with a shared zero baseline. Show the sign and exact amount in text. Use one row per displayed instrument so the graphic and the link share a label. | Activate a row with mouse, touch or keyboard to open its breakdown. If the rows show only leading contributors, label the subset clearly. An unavailable contribution has an explanation and no bar. |
| **Closing value history** | One cyan line for dated EUR closing portfolio value within the selected account scope. Use gaps for missing comparable values. Show a supported partial close and its coverage when inspecting the date, without connecting it into the complete series. | Hover, keyboard focus or touch can inspect a date. **View this date** explicitly applies it to the daily review. The dated values list offers the same values and action. Never derive daily investment gain from two displayed balance points. |

The prototype uses a separately documented synthetic worked day. Apply the [formatting and chart conventions](../spec.md#dashboard-and-financial-states) to the pilot fixtures.

## History ranges

- Start with **30D**. Offer **30D**, **90D**, **YTD**, **1Y** and **All** on both devices. Show the resolved dates so readers can see the exact period. On phone, use a compact preset menu if all five labels cannot fit comfortably.
- Count reporting dates in Europe/Amsterdam. **30D** and **90D** include the anchor date, **YTD** starts on 1 January, **1Y** covers the trailing calendar year, and **All** starts on the first tracked date in the selected scope. Keep the preset label and show the actual tracked start when history is shorter. Show a labeled point for one complete close or an explanation when there are no complete closes.
- The chart opens with the selected reporting day as its end date. A new preset or an explicit day selection in the page header sets the window from the current or newly selected reporting day. **View this date** from inside the chart changes the daily review while keeping the open window in place, so an adjacent date stays easy to inspect. Account changes keep the preset and rebuild the dates and data for the new scope. Preserve gaps and the exact dated values list in every range.

## Full holdings list

- **View all holdings** opens a dedicated view carrying the review date and account scope. Use one row per canonical instrument across selected accounts. Include holdings on the selected day with unavailable results, and include an instrument sold during the day if it contributed to that day’s result. Distinguish a confirmed zero from an unavailable value or contribution.
- Default to **Biggest impact**, ranked by the magnitude of the signed EUR contribution so a large loss can appear first. Show the real plus or minus sign. Place unavailable contributions after supported amounts in contribution sorts, and resolve ties by instrument name, then listing. Provide **Largest gain**, **Largest loss**, **Closing value**, and **Name** sorting. Search matches instrument name or ticker within the selected account scope.
- **Desktop** uses a table with instrument, closing value and daily contribution, plus a short evidence status within the affected cell when needed. The instrument link opens the holding side panel. Expose the common sort and search controls above the table and sortable column headers where the order is clear.
- **Phone** uses a list row with instrument name and ticker on the left, signed contribution and labeled closing value on the right, and coverage or missing evidence on its own line when needed. Search and sort sit above the list. Tapping the row opens the full-screen holding detail.
- Returning from holding detail restores the holdings list’s date, scope, search, sort, scroll position and originating control. Returning from the list restores the daily review. An empty search offers **Clear search**. A scope with no holdings explains the selected date and account scope.

## Holding detail

| Area | Desktop side panel | Phone full-screen detail |
| --- | --- | --- |
| **Holding summary** | Show instrument name, ticker and listing when available, the reporting date and account scope. Lead with signed daily contribution and EUR closing value, each with its own coverage when incomplete. | Use the same reading order under a labeled Back control. Let long instrument and account names wrap. Keep the date and scope visible alongside the summary. |
| **Account breakdown** | Use aligned columns for account, closing quantity, EUR closing value and signed EUR contribution. Keep every relevant account within the chosen scope visible, including rows with an unavailable metric. | Use one row per account. Show the account name and signed contribution first, with close and quantity on a labeled secondary line. Use full-width rows rather than a horizontally scrolling table. |
| **Price and FX evidence** | Expand evidence immediately below the selected account. Keep the summary and other accounts easy to return to within the same panel. | Expand below the same account row on the full-screen page. A coverage link opens and focuses the affected evidence. The Back control returns to the originating list or review. |

When a user opens the detail from an account-scoped review, show that account only. The account rows explain the current result. Expanding one leaves the page’s applied scope and date in place. A confirmed sale can leave the closing quantity and value at zero while the day’s contribution is still available. Keep a stale or missing value distinct from a confirmed zero.

### Evidence content

| Evidence | What the investor can verify |
| --- | --- |
| **Closing price** | Show the price per unit in the native quote currency, the listing or trading pair, the source, and the actual observation date or time. Place the reporting date beside it when the two differ. If a verified closed session uses an eligible prior close, label why and show that close’s own date. |
| **FX rate** | Show the rate direction in readable form, for example **1 USD = … EUR**, with the source and actual observation date or time. For a EUR-priced position, say **No currency conversion needed**. Evaluate and display the FX observation independently of the price. |
| **Closing valuation** | Show the closing quantity, supported native value and converted EUR closing value. When a quote or FX rate is unavailable, name the affected input and show any independently supported figures. Preserve the actual date of any earlier complete figure the review surfaces. |
| **Daily contribution inputs** | Offer a secondary disclosure for the opening value and dated price and FX observations, closing evidence, and any activity used to explain the contribution. Use the evidence attached to the same reviewed result. Where the required evidence is missing, name what is missing and which metric it affects. |

In both layouts, account-level evidence stays collapsed on entry during routine review. Entering from a missing-data link opens the affected account’s evidence directly. Distinguish stale account activity, a missing expected price, a missing FX rate, and an eligible prior close. Use the [pilot rules for valuation evidence](../spec.md#account-data-and-market-data) and the [display precision rules](../spec.md#dashboard-and-financial-states).

## Incomplete review states

Keep the requested reporting date and account scope in the header. Each headline figure shows its own result for that date. If only some of the selected accounts support a metric, put the covered account count beside the amount, for example **+€218.00 across 1 of 2 accounts**. If no account supports that metric, show **Unavailable** and the reason. Keep a confirmed zero as a numeric result. A valuation can be complete while gain is unavailable because activity or opening evidence is missing.

| State | Daily review | Evidence destination |
| --- | --- | --- |
| **Stale account** | Name the account and its last confirmed coverage date, for example **Retirement confirmed through 1 Dec** for a review on 2 Dec. Show the metric supported by the remaining accounts. Evidence of coverage through the reporting boundary is required even on a day without transactions. | Open that account’s source evidence and show the last covered date, the expected reporting boundary, and what input is needed. Distinguish the last successful connection or import time from the date its records actually cover. |
| **Price unavailable** | Name the affected holding and account. Keep supported results visible with their own coverage. The affected holding stays visible with unavailable values labeled. | Open the holding’s price evidence at the requested date. Show the expected listing and observation, and show independently available FX. A verified closed session with an eligible prior close is a separate state and shows the quote’s actual date. |
| **FX rate unavailable** | Name the currency pair and affected account or holding. Show independently supported results. | Open the holding’s FX evidence. Show the native price and native closing value where supported, and explain which EUR values are unavailable. |
| **Next result pending** | On entry, keep the latest completed review and its date. If a newer reporting day is explicitly selected before its result is ready, show its pending status and offer the latest completed day. | Link to the completed day with its date. A pending day and an unavailable metric on a completed review use distinct labels. |

### Desktop and phone placement

- **Desktop:** put the coverage count inside the affected metric and a concise issues block directly below the statement. Show one row per actionable issue, grouped by the affected account when several holdings share a cause. Each row states what is missing and opens the corresponding evidence in context. Label contributor rankings with the coverage of the contribution figures shown.
- **Phone:** wrap the count below the amount inside the same metric. Keep the affected account or input and its evidence link immediately below the headline metrics in reading order. Where several issues would push the day’s explanation too far down, show the first blocker and an expandable **View all issues** control with the count. The first viewport check includes the date, scope, both amounts or their availability, and the coverage labels.

### Partial results and earlier closes

- Show closing value and gain separately. When their coverage differs, show each supported result under its own label. Present an opening-to-closing equation only when the inputs, covered accounts and date boundaries match. When a matching equation covers a subset, identify those accounts in the equation’s label.
- Keep an earlier complete closing value for the same selected scope in a secondary line labeled with its actual date. **View this date** explicitly opens it. The selected day stays visible throughout. Leave a gap in its complete closing-value series; the history readout and dated list can show supported partial value, coverage and the missing input.
- A priced subtotal of holdings and cash and a closing value across complete accounts represent different coverage. If both are useful, give the priced subtotal its own label in evidence. In the existing missing-Apple fixture, priced positions and cash sum to €39,750.00, while the supported headline closing value across complete accounts is €28,450.00 for Brokerage. [Worked fixture](evaluation.md#what-the-prototypes-proved)
- After a connection update, import, or market-data correction supplies the missing input, refresh the same requested date and account scope. Update coverage, amounts, contributions and evidence together. When an earlier result remains visible while refreshing, retain that result’s own account and date labels.

## Account and date pickers

Show the applied **Accounts** and **Reporting date** controls beside each other when they fit and allow them to wrap on narrow screens. The account trigger reads **All accounts** or shows the selected account name. The date trigger shows the actual Amsterdam reporting date. The daily date picker selects a single reporting day, while the history presets control the chart window. The [compact account picker](../account-picker-compact.png) and [compact calendar](../custom-date-compact-calendar.png) are visual references from broader workflows. The pilot uses a single account or all accounts and a single reporting day.

| Control | Desktop | Phone |
| --- | --- | --- |
| **Accounts** | Open an anchored menu. Show **All accounts** followed by the tracked accounts as mutually exclusive options, with the current choice marked. Selecting an option applies it and closes the menu. | Open a bottom sheet with full-width options. Apply on tap and return focus to the trigger. Keep a stale account selectable and show its coverage status when useful. |
| **Reporting date** | Open a one-month calendar anchored to the trigger, initially on the applied date’s month. Include month navigation, a **Latest completed** shortcut labeled with its actual date for the selected scope, and **Apply date** and **Cancel**. | Use a full-screen picker with the same one-month calendar and shortcut. Keep the actions within reach. Tap a date to mark it, then use **Apply date** to update the review. Back or Cancel discards the draft selection. |

The calendar uses Europe/Amsterdam reporting days. A day within tracked history with partial or missing evidence remains selectable. The current Amsterdam day can be selected and shown as pending. Future dates beyond that day are disabled. The **Latest completed** shortcut selects the dated candidate for the current scope and applies through **Apply date**. It uses the review’s completion status, which is independent of whether both metrics have full coverage. Calendar browsing and draft selection leave the applied date in place. On dismissal, return keyboard focus to the trigger. On phone, verify readable date labels and touch targets at 320 px.

### Selection behavior

- **Account change:** keep the selected reporting date and history preset. Recompute the statement, contributions, chart, coverage, issues and evidence for the new portfolio scope. A transfer across accounts is internal when both are included and is an external cash flow when only one side is included. If an account lacks evidence on that date, show its partial, pending or unavailable result for that date. Keep the chosen account selectable and offer a dated latest completed result when available.
- **Date change:** keep the selected accounts. Applying a day from the header re-anchors the chart using the current preset. Applying a point from the chart retains the visible chart window. Opening evidence or changing a chart range leaves the reporting date and account scope in place.
- **Loading and errors:** identify the requested selection while loading. If the preceding result stays visible, label it with its own date and account scope. On success, update the financial amounts, holdings, chart and evidence together. Use only the response for the most recent request. On failure, identify the requested selection and let the user retry it without presenting the preceding result as current.
- **Navigation:** put the applied account scope and explicit reporting date in review navigation. Reload and browser Back or Forward restore the committed selection within the same workspace. Opening or canceling a picker creates no history entry. Entering the review without an explicit selection uses all accounts and the latest completed day. Apply date, change account and **View this date** create a restorable selection when they change the review. Returning from a holding or evidence restores the originating review or list.

## Loading, empty and error states

Keep the page shell and applied selection visible whenever they are known. Place feedback in the area it affects so an error in history or evidence leaves the rest of the review usable. The data coverage and reporting states above still apply when a request succeeds but the underlying evidence is incomplete.

| State | Desktop | Phone |
| --- | --- | --- |
| **Opening the review** | Keep the workspace shell and reserve space for the date/account header, daily statement and holding contributions. Show one loading label near the statement and simple placeholders for amounts. | Keep the compact workspace header and reserve the stacked metric space. Put the loading label near the top where the result will appear. |
| **Changing date or accounts** | Show the requested selection with a loading status. Keep the latest loaded result from the same authorized review visible as a reference under its own date and account label. Keep the account and date controls usable. | Put the requested selection and loading status near the top. Keep any retained result’s label directly above its amounts. Use the same position for the new result to preserve reading position. |
| **No accounts in a private workspace** | Use one setup block in place of the statement and chart. Lead with **Add account** and provide **Explore sample** as a secondary action. | Use the same actions directly below the workspace heading with the primary action first. |
| **Account has no data for the requested day** | Keep the account and date. If an account has no initial data, offer **View account** to reach its existing connection or import workflow. If the date is outside tracked history, show the earliest tracked day when known and offer **Choose date**. | Show the reason and the relevant action immediately below the selected date and account. Use the same wording and destinations as desktop. |
| **Review request failed** | Put an inline error above the statement. Name the requested selection and offer **Retry**. If the same workspace has a previously loaded, still authorized result, keep it under its own date and scope. With no prior result, show the error where the statement would be. | Put the error and **Retry** above any retained figures. Keep the date and account controls available so the user can choose another selection. |
| **History or holding evidence failed** | Show **Retry history** in the history area, or **Retry evidence** inside the affected account’s expanded evidence. Keep valid daily amounts and account rows visible. | Use the same local recovery action in the chart section or account disclosure. Keep the disclosure open through retry. |

- Placeholders have no sample amounts, chart trend or financial status. Use static placeholders when reduced motion is enabled. Keep one accessible loading announcement for the changing region, keep focus on the initiating control, and announce the result or error when it settles.
- When the visible reference result is from a different date or scope, keep its figures readable and its drill-down controls inactive. A refresh of the same selection can keep its authorized evidence links available.
- A successful review with no holding contributions keeps any supported cash value, gain and closing result. Say **No holding contributions for this day** where the ranking would appear. Keep a confirmed zero visible as a numeric result. A pending close and a missing market observation still use their own reporting or evidence states.
- **Retry** repeats the exact failed request for the current date and account scope. While a retry is running, prevent duplicate retries for that request and show its status. A newer selection replaces an older failed request. If the user was focused on a Retry button that disappears on success, restore focus to the refreshed section heading.
- If a session ends or the requested workspace is no longer authorized, remove private results immediately and show the appropriate sign-in or workspace recovery action. The read-only sample keeps its own identity and data throughout its states.

## Reference observations and checks

| Reference | Observed pattern | Nestfolio fixture check |
| --- | --- | --- |
| IBKR Positions and PortfolioAnalyst | Positions separates daily P&L from unrealized P&L and lists cash separately. PortfolioAnalyst separates asset value, return, and deposits and withdrawals. | The €1,000.00 deposit raises closing value and leaves the +€240.00 investment gain intact. |
| [Simply Wall St](https://simplywall.st/portfolio/demo/holdings) and [Grist CRM](https://templates.getgrist.com/doc/lightweight-crm) | Simply Wall St shows holding details alongside the list. Selecting a fictional contact in Grist updates its linked record card. | Open a shared instrument from the filtered list and inspect both accounts. Return to the same date, scope, sort and position. |
| Sharesight and [Snowball Analytics](https://snowball-analytics.com/public/portfolios/dpawdnmreb#growth) | Sharesight warns that some holdings are excluded from performance. Snowball places transaction filters in a dedicated view. | Use a stale-account fixture to verify each metric’s coverage. Open evidence without adding an activity register to the daily page. |
| [Plausible](https://plausible.io/plausible.io) | Changing the range makes the applied range visible in the dashboard header. | Inspect an earlier value without changing the report. Apply it, then check that the statement, chart and contributors agree on the new date. |
| [Actual Budget](https://demo.actualbudget.org/) | Import and Reconcile are available from the selected account’s register. The account register entry point was verified. | Keep source actions linked to the affected account. Verify mapping and duplicate handling separately with a synthetic CSV. |

Broker observations cover visible desktop interfaces. Reference research used public or fictional data where available. The comparison [already records Nestfolio prototype checks](evaluation.md#what-the-prototypes-proved). The combined layout and chart behavior above still need a new verification pass on desktop and phone.

## Verification for the next prototype

1. At desktop width and at 390 × 844 and 320 × 640 CSS px, find the completed day, scope, closing value and signed gain. At 320 px verify the first viewport and horizontal overflow with the coverage warning present.
2. Read the worked day as €47,010.00 opening + €1,000.00 external deposit + €240.00 gain = €48,250.00 closing. Find the largest contributor and trace its per-account amounts to the dated market observations.
3. Check a stale account, a missing quote with available FX, and a pending next day. Verify coverage and reporting dates. A different scope for value and gain must leave the statement without a misleading equation.
4. Open and return from holding detail with touch and keyboard. Change date and account in quick succession and verify the visible date, scope, figures and evidence agree. Check chart exploration and explicit date application without relying on color.
5. Try each range on a fixture with ten tracked days, a missing close and a year boundary. Verify the dates and gaps, then apply an earlier point and confirm the chart still shows the same window.
6. In the full list, use a large negative contribution, a smaller positive one, a shared instrument, a sold holding, and an unavailable contribution. Verify the default order and exact signs, then search for the shared instrument and open and return from its detail on both devices.
7. Open the worked day’s VOO holding and check that Brokerage’s +€108.00 and Retirement’s +€46.00 reconcile to +€154.00. Inspect one account’s evidence, then repeat in single-account scope. Return to the originating row by touch and keyboard.
8. Test the evidence with a USD quote, a EUR quote, a verified closed session, an expected missing price with available FX, and an available price with missing FX. Check that the view distinguishes the reporting day from each observation date and explains the affected amount. Use a confirmed same-day sale to check the zero closing quantity and supported contribution together.
9. In the stale-Retirement fixture, verify the 2 December figures of **€28,450.00 closing value** and **+€218.00 gain**, both across one of two accounts. Confirm the full €47,010.00 close remains labeled 1 December. Open the stale account’s source evidence and return to the 2 December review on desktop and phone. Restore coverage and verify the combined result refreshes in place.
10. Use a fixture with a complete close and unverified external cash flows, then one with a missing FX rate. Verify that gain can be unavailable while closing value remains complete, and that available native figures remain visible when EUR conversion is unsupported. Compare a confirmed zero, an unavailable metric and a pending day at phone width.
11. On the €300.00 transfer day, switch from all accounts to each account in turn. Keep the reporting date fixed and verify €0.00 of external cash flow across both, +€300.00 for Brokerage and −€300.00 for Retirement. Switch to a stale account on the next day and check that the review retains the selected date and names the missing coverage.
12. On desktop and phone, browse a calendar month, choose a draft day and cancel. Check focus return and an unchanged selection. Apply a historical date with a missing close, then test the latest completed shortcut, reload, browser Back and a rapid pair of account changes with out-of-order results. Verify the last applied selection controls every visible figure and evidence link.
13. Test a slow first load, a slow account change with a previous result, and a failed account/date request followed by Retry. At 320 px, verify the requested selection, the label on retained figures, and the recovery action. Exercise focus return and reduced motion.
14. Check a new private workspace, a configured account awaiting its first data, a pre-tracking day, and a valid cash-only day. Verify the reason and available action for each. Check the sample’s separate read-only identity.
15. Fail the history request and an account’s evidence request independently. Verify each Retry targets its own section and the rest of the authorized review remains usable. Revoke workspace access and verify that private figures disappear.
