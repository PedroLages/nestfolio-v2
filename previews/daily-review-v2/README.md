# Nestfolio · Daily Review v2 (prototype)

## Quick look
Open `standalone.html` in any browser. It's a single file with fonts, logos and data built in.

## Source
Open `index.html` to run the editable preview. It uses `../daily-review/fixtures.js`,
Inter from `../dashboard/assets/`, and the instrument logos from
`../../docs/design/style-guide/assets/Instruments/`.

## Using it
- The default sample has 11 investments across two accounts. **What moved** shows the four largest contributors by absolute EUR amount. **Holdings** opens the complete searchable, sortable list.
- Sample holdings, prices and FX observations are illustrative. SPCX is the sample identifier for SpaceX. Open `?state=normal` for the original three-holding worked day.
- Switch scenarios with the "Prototype" control at the sidebar or the phone tab bar, or add `?state=<id>` to the URL (e.g. `?state=stale`).
- Keyboard: `←`/`→` change day, `T` jumps to latest, `H` hides balances, `?` shows all shortcuts.
- The design review and both rounds of fixes are in `REVIEW.md`.

## Licences
Inter and Instrument Serif are under the SIL Open Font License; their licence files are in `../dashboard/assets/` and `assets/`, respectively.
