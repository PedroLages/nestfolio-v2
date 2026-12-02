# AssetRow

One holding: the instrument's Nestfolio logo, its name and identity, then market value and price change right-aligned in tabular figures.

**Consumer provides:** `name`, `symbol`, `detail` (quantity or asset class), a pre-formatted `value` (or `null`), a signed `change` (or `null`), `logo` (an image URL from the **Instruments** asset group, resolved the way `app/lib/asset-marks.ts` does) and `inset` for the logos that file flags as inset. Add `onClick` to make the row interactive.

- **Logo:** a 36px circle that never shrinks or distorts (`flex: 0 0 36px`, fixed aspect ratio), on a white disc with a 1px `border` ring. It stays white in both themes because the artwork is drawn for white. `inset` logos render at 26px inside the disc.
- If the logo is missing or fails to load, it falls back to the ticker's first three letters on `surface-alt`. Artwork is decorative only and never identifies or merges an investment.
- Names and values are 14px, and identity is 12px `small-text`. Long names truncate with an ellipsis, and the full name is in the `title`.
- Rows are separated by `border`, and the last row has no rule. Hover (when interactive) is `surface-hover`, and rows never animate.
- A missing value or price change shows an em dash labelled "Value unavailable" or "Price change unavailable". Never show 0.
- The preview stress-tests a billion-euro value, fractional crypto, an unknown instrument and a broken logo URL.
