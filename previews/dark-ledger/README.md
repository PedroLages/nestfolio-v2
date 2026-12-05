# Nestfolio dark ledger preview

From the repository root, run `python3 -m http.server 4173 --bind 127.0.0.1` and open [the dark ledger preview](http://127.0.0.1:4173/previews/dark-ledger/).

The read-only workspace defaults to all accounts and the 2 December 2026 close. Choose 1 December to inspect the paired transfer and see how changing the account scope affects external cash flow. Earlier chart points show illustrative closing values. The 3 December result is pending.

All balances, observations, source events, and receipts are synthetic. USD reporting uses the sample's fixed rate of 1 USD = 0.80 EUR. Ledger evidence retains the original booked EUR amount.

Run the reconciliation checks with `node --test tests/parity/dark-ledger/fixtures.test.mjs`.
