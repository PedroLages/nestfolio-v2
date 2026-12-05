# Activity — fidelity checklist

Board: `boards/activity-<width>-<theme>.jpg` · App: `app/activity-<width>-<theme>.jpg` · Issue: #41

Left out on purpose (deferred, spec "Pilot design and pages"): the board's "Other states this page handles" showcase card. Its states appear in place instead: an unconfirmed cash movement in the ledger (`flows` scenario), a trade row when trades are imported, and "No activity yet" for a scope with nothing after its starting value. The Performance tab, bell and avatar menu belong to #45.

Differs from the board on purpose:
- Every day's market result links to Today for that day (the board linked only the latest, a prototype limit).
- With an unconfirmed cash movement the headline states the value change ("Value rose €1,714.20 since Mon 30 Nov.") and the note says the market share waits; the day's result shows "Waits · unsplit" with the account named. Signed in, the movement links to "Say where it came from" (the classification flow, restyled in #42).

## Sections, in reading order

- [x] Eyebrow, the one-sentence headline, the note with the time-weighted return and the own-money share (hidden with balances)
- [x] Account scope: All accounts · Brokerage · Retirement
- [x] Where the change came from: one diverging scale, total and each day, the internal-transfer footnote
- [x] Everything that happened: Show filter with counts, days newest first with status and value line, Thu 3 Dec still closing
- [x] Totals since Mon 30 Nov · Cash after each close · How Nestfolio counts it
- [x] Footer: sources and the counting note

## Copy

- [x] Tags: "Not a gain", "Not a loss", "Between your accounts", "Still closing", "Not yet confirmed"
- [x] "Before Mon 30 Nov, activity isn't confirmed, so nothing earlier is listed or counted."
- [x] "Brokerage cash is below zero all three days; the deposit brought it to −€82.47. Violet figures are money moved."

## Interactions

- [x] Rows expand in place; the latest market result opens by default, with the equation and the biggest moves
- [x] Show filter with arrow keys; switching it closes the open row
- [x] Scope switch keeps the day

## Both themes and widths

- [ ] 1440 light · 1440 dark · 390 light · 390 dark match the board
- [x] No sideways scroll at 330 px
- [ ] Hide balances masks every euro amount and keeps ▲/▼ and percentages

## Sign-off

- [ ] Investor sign-off: <date, name>
