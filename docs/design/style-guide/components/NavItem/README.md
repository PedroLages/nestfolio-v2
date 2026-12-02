# NavItem

One sidebar row on the light `surface` sidebar, with a Nestfolio line icon, a label and an optional count. In the compact sidebar it shows the icon only.

**Consumer provides:** `label`, a 20px Nestfolio line icon from the Icons group (inlined so it inherits `currentColor`), `href` or `onClick`, `current`, an optional `count`, and `compact`.

- Rows are 36px tall with `radius-sm` (6px) corners. Rest is `muted`; hover is `surface-hover` with `ink` (hover-capable pointers only).
- The current item has an `info-subtle` ground, a `link` label and a 3px `primary` marker on the left edge. It sets `aria-current="page"`.
- Compact mode is a 36px square. The label stays in the DOM for screen readers and shows as a tooltip. Sidebar tooltips wait `delay-tooltip` for the first one, then switch instantly.
- The sidebar container is `surface` with a 1px `border` and `radius-lg`: 220px expanded, 60px compact.
- Navigation never animates (`dur-instant`).
