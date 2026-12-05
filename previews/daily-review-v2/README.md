# Nestfolio · Daily Review v2 (prototype)

## Quick look
Open [Balance first](gain-first.html?hierarchy=balance) or [Gain first](gain-first.html) in a browser. Both use the same offline file with fonts, logos and data built in. The [original balance-first build](standalone.html) is also available.

## Source
Open `index.html` to run the editable preview. It uses `../daily-review/fixtures.js`,
Inter from `../dashboard/assets/`, and the instrument logos from
`../../docs/design/style-guide/assets/Instruments/`.

Open [the editable gain-first version](index.html?hierarchy=gain) to use the same source with the gain headline. Rebuild its offline file after editing with `python3 previews/daily-review-v2/build-gain-first.py` from the repository root.

The [returning investor session sheet](INVESTOR-SESSION.md) has the four scenario links and a record for the participant's answers and first actions.

## Using it
- The default sample has 11 investments across two accounts. **What moved** shows the four largest contributors by absolute EUR amount. **Holdings** opens the complete searchable, sortable list.
- Sample holdings, prices and FX observations are illustrative. SPCX is the sample identifier for SpaceX. Open `?state=normal` for the original three-holding worked day.
- Switch scenarios with the "Prototype" control at the sidebar or the phone tab bar, or add `?state=<id>` to the URL (e.g. `?state=stale`).
- Keyboard: `←`/`→` change day, `T` jumps to latest, `H` hides balances, `?` shows all shortcuts.
- The design review and both rounds of fixes are in `REVIEW.md`.

## Licences
Inter and Instrument Serif are under the SIL Open Font License; their licence files are in `../dashboard/assets/` and `assets/`, respectively.
