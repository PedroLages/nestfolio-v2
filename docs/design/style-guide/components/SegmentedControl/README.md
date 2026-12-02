# SegmentedControl

A compact toggle between 2–6 views (period, chart measure), with one indicator that slides to the selection.

**Consumer provides:** `options`, `value` + `onChange` (or `defaultValue`) and a `label` naming the group.

- The track is `surface` with a 1px `border`, `radius-md` and 3px padding. The selected segment has `ink` text over the indicator (`surface-alt`, `radius-sm`, `shadow-raised`). The others use `muted`.
- The indicator is a single element that moves with `translateX` over `dur-indicator` (180ms, `ease-in-out`), because it is already on screen and changing place. It doesn't animate on first render, selection is immediate, and data never waits for it. Reduced motion makes it jump.
- Changing period changes the data, so the chart redraws in place instead of replaying its reveal.
- On phones, show the active dates in **Date range** and put the presets inside that sheet.
