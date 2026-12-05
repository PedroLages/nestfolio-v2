# Holdings — fidelity checklist

Board: `boards/holdings-<width>-<theme>.jpg` · App: `app/holdings-<width>-<theme>.jpg` · Issue: #40

Left out on purpose (deferred, spec "Pilot design and pages"): the "Add cost basis" button in an opened row; Performance tab, bell and avatar menu in the header (#45).

Differs from the board on purpose:
- The ETF fact reads "an exchange-traded fund" rather than the board's VOO-specific "a fund spread over 500 US companies": the sentence is written for any fund, and instrument descriptions aren't imported.
- The account scope buttons are links, so scope is chosen on the server and every figure is recalculated for it (ADR 0001).
- Not on the board: when one account can't be valued (e.g. a missing close), the total is the supported amount with "across 1 of 2 accounts · <account> waits for <input> on <day>". Shares and weights wait, a holding split across accounts shows "<account> only" under its value, and the holdings of the waiting account keep their quantity with no value.

## Sections, in reading order

- [x] Eyebrow "Holdings · <scope>", total, "11 positions and cash · closing prices Wed 2 Dec · USD/EUR 0.80"
- [x] Account scope: All accounts · Brokerage · Retirement
- [x] Four cards: Invested, Cash (per account), Market result · Wed 2 Dec, Market result · since Mon 30 Nov
- [x] Where your money sits: ramp bar, Top 3 bracket, legend with "7 more" disclosure, three facts
- [x] Positions: All/Stocks/ETFs, search, sortable columns, rows, euro cash, total
- [x] Footer: account sources and the valuation note

## Copy

- [x] "Select a holding to jump to it below"
- [x] "Nothing matches “…”. Search by ticker (NVDA) or name (Nvidia)."
- [x] "Needs what you paid. Cost basis isn't imported yet, so Nestfolio shows only what it can prove: the market result since Mon 30 Nov."
- [x] "Values are closing prices × quantity × USD/EUR. Money you moved never counts as a gain."

## Interactions

- [x] Row expands in place (no modal): Held in by account, combined contribution, formula, evidence (close, FX, sources, dates), closes on record
- [x] Bar segment or legend item: opens that row and scrolls it into view; "7 more" lists the rest
- [x] Sort by any column (↑/↓), type filter with arrow keys, search by ticker or name
- [x] A missing price explains itself in its row (`quote` scenario)

## Both themes and widths

- [ ] 1440 light · 1440 dark · 390 light · 390 dark match the board
- [x] Weight and Since drop at 861–1100 px; quantity, price, weight and since drop at ≤860 px
- [x] No sideways scroll at 330 px
- [ ] Hide balances masks every euro amount and keeps ▲/▼ and percentages

## Sign-off

- [ ] Investor sign-off: <date, name>
