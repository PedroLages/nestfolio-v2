# Nestfolio dashboard preview

Open `index.html` in a browser. The preview runs from the folder with its bundled styles, fixtures, and artwork.

The preview uses the navy pilot theme and the selected style guide treatment for panel spacing, control corners, and headline sizes. See the [pilot dashboard spec](../../docs/design/spec.md#dashboard-and-financial-states) and [component CSS conventions](../../docs/design/component-css.md).

- The November 2026 review starts in EUR with Brokerage, Retirement (IRA), and Savings selected. Use **3 of 8 accounts** to change the selection, search within the accounts, or set a different closing date. Apply commits the draft.
- Use the date control to enter **22 Oct 2026** and **19 Nov 2026**, or select the endpoints from the October and November calendars. **1M** returns to the November review.
- Use **Missing price** at 30 November with Retirement selected to see the SPCX gap. The latest complete fixture is dated 28 November. Its securities quotes and FX publication are dated 27 November.
- Inspect any chart point, including a missing date, and open **Point evidence**. Use **View this date** to apply an inspected date that differs from the current close. Open a holding for its position evidence, a full holding page, and account-filtered transactions.
- The CSV carries the applied account scope, range, and reporting currency. Booked transaction amounts retain their original currency.

All observations and positions are illustrative. November securities and balances reuse the original two-account sample. The earlier October observations and six additional accounts are synthetic extensions. Dates within the calendar window without a closing observation show unavailable values. Price changes use native quotes. The local sample resets on reload. The bundled Inter font includes its license in `assets/Inter-LICENSE`.
