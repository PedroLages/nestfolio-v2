# Nestfolio v2 product direction

## First release

Build a private, responsive web app for self-directed investors who check investments across multiple brokers or exchanges. Nestfolio answers one recurring question: **How did my investments move today across all my accounts?** Start with an invite-only pilot. Each investor gets a separate private workspace and can explore a read-only sample.

Open to the latest completed day and all tracked accounts. Show combined EUR portfolio value, the day's investment gain or loss after removing the effect of external cash flows, and which holdings contributed most. Group the same instrument across accounts and let investors inspect its account breakdown or filter to one account. If an account is stale, show the supported result with its coverage and identify what needs updating.

Fetch end-of-day prices and exchange rates automatically from built-in sources. Start with one read-only broker connection and one activity CSV import. Choose the sources around the actual accounts and holdings in the pilot, starting with stocks, ETFs, crypto, and cash.

Keep month-end snapshots for historical review and comparison. See the [daily portfolio pilot](spec.md#daily-portfolio-pilot) and [month-end snapshot review](spec.md#activity-backed-month-end-review).

## Dashboard

Lead with the dated EUR value, daily gain or loss, and the holdings that drove it. Test the daily dashboard on desktop and phone with a deposit, a holding owned at both brokers, and a stale account. Show price and FX sources and their dates in the holding detail. Follow the [component CSS conventions](component-css.md).

## Before launch

Identify the two pilot accounts and which one to sync first. Verify read-only access and CSV activity coverage, then qualify end-of-day prices and FX for the exact listings, crypto assets, and currencies those accounts hold. Use one worked day to reconcile holdings, cash, and portfolio results to the source records. See the [financial parity research requirements](spec.md#required-research-before-implementation).

## Longer-term scope

Expand broker connections, CSV formats, and market data coverage as pilot needs emerge. The [activity-backed month-end review](spec.md#activity-backed-month-end-review) covers broader performance and CSV reporting. Use the [Parqet feature inventory](../../../Nestfolio/docs/research/parqet-research/04-feature-inventory.md) as the longer-term capability checklist. Expand analytics, market research, watchlists, alerts, sharing, and exports in stages. Consider calculators when they support a concrete investor task. Community, editorial, and an integration marketplace sit outside the initial roadmap. Revisit native apps once phone-specific needs are understood.
