# Nestfolio v2 backlog

1. **Financial parity research (complete)**

   The [financial data comparison](research/financial-data-comparison.md) records the evidence, open questions, worked parity cases, and which original modules and fixtures to reuse, adapt, or replace. It fulfils the [pre-implementation research requirement](design/spec.md#required-research-before-implementation).

2. **Qualify the pilot's two accounts**

   Confirm which real accounts to use and which to sync first. Verify read-only sync and activity CSV coverage, including the dated starting holdings and cash and evidence of activity coverage through the reporting boundary.

3. **Qualify automatic market data**

   Verify end-of-day coverage and permitted use for the exact listings, crypto pairs, and currencies in the pilot accounts. Check dates, cutoffs, closed sessions, and provider gaps before selecting the built-in sources.

4. **Prove one daily review across both accounts**

   Use a worked day with a deposit and one holding owned in both accounts. Reconcile the combined EUR value, daily gain, and holding contribution, then repeat with a stale account and a missing price. Verify the dashboard and evidence drill-down on desktop and phone. See [Daily pilot acceptance](design/spec.md#daily-pilot-acceptance).
