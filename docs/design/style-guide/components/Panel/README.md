# Panel

The Nestfolio box: one group of content on `surface` with a 1px `border`, 12px corners and no shadow.

**Consumer provides:** `title`, an optional `subtitle` (scope, valuation date, currency), an `action` slot at the upper right, optional `raised`, and `children`.

- `surface`, 1px `border`, `radius-lg` (12px). Padding is `space-6` (24px) on desktop and `space-4` (16px) at 640px and below, with a 16px gap between header and content.
- `raised` lifts one featured box to `surface-alt` with `border-strong`. Use it at most once per view.
- Boxes never cast a shadow. Only floating layers (menus, popovers, tooltips) use `shadow-pop`.
- Give each box one focal point. Titles are 16px/600.
