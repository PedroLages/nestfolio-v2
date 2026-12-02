# StatTile

A boxed KPI tile with an uppercase label, a 24px tabular figure and one supporting line (delta chip and/or footnote).

**Consumer provides:** `label`, a pre-formatted `value` (or `null`), optional `tone` for signed amounts, `delta` (a signed number) with `deltaKind`, and `footnote`. Pass `plain` to drop the box when the metric sits inside another box, such as the chart header.

- The box is `surface`, 1px `border`, `radius-lg`, 20px padding. The label is 11px/600 uppercase with slightly wider tracking in `small-text`. The value is 24/32 at 600 with tabular figures and -0.02em tracking.
- Signed amounts take `positive` or `negative` and keep their sign.
- An unavailable value shows an em dash and a neutral status that says why ("Needs activity").
- Lay tiles 3–4 across on desktop and two across on phones.
