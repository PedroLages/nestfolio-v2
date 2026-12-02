# Component CSS conventions

Use component-scoped CSS and one shared set of CSS custom properties. Review the palette and type hierarchy in the first production review screen on desktop and phone using the [fixture preview](../../previews/dashboard/index.html).

Use the imported [Nestfolio style guide](style-guide/README.md) and [UI polish notes](style-guide/ui-polish.md) for typography, icons, and component states. For v2, follow the [pilot dashboard specification](spec.md#dashboard-and-financial-states) for theme, sidebar, and chart behavior, and the sizing rules below for layout and controls. Apply these pilot rules wherever the export differs.

## Shared design tokens

| Area | Starting rule |
| --- | --- |
| Spacing | Use a 4 px scale with steps of **4, 8, 12, 16, 20, 24, 32, 40, and 48 px**. Use 4–8 px for tightly related items, 12–16 px within control groups, 16–24 px for panel padding, and 24–32 px between sections. Implement the scale in `rem` so it grows with the root font size. |
| Page gutters and panels | Use 16 px gutters, panel padding, and gaps between adjacent panels at 640 px and below, and 24 px on wider layouts. Use 32 px between dashboard sections. |
| Borders and radius | Use 1 px for standard borders, with distinct roles for decorative dividers and control boundaries. Use an 8 px radius for buttons, inputs, selects, and segmented-control tracks, 12 px for cards and panels, and 16 px for dialogs and sheets. Reserve a fully rounded radius for circular marks and pill-shaped indicators. Use a shared 2 px focus outline with a 2 px offset by default. |
| Color | Use semantic roles for page, navigation, panel, raised surface, divider, control boundary, primary and muted text, accent, focus, positive, negative, warning, and unavailable states. Define foreground and background pairs for status treatments. Give chart series their own palette and reuse series colors when the same category reappears. |
| Typography | Give page titles, section titles, body, labels, and financial figures named text styles that include family, size, weight, and line height. Start with 14 px for body, 12 px for labels, 16–20 px for section titles, and 32 px for page titles. Set the dashboard headline value to 48 px, 36 px at 900 px and below, and 33 px at 360 px and below. Use tabular numbers and right-align comparable numeric table cells. |
| Controls and icons | Use a 40 px minimum control height in the standard desktop layout and a 44 × 44 px target for primary touch controls. Align icon-only actions to the same target as text actions. Use one icon family and shared 16 and 20 px icon sizes. |
| Depth and motion | Use surfaces and borders to establish hierarchy. Keep shadow and stacking roles shared for popovers, dialogs, and navigation. Use shared short durations and easing for state changes and respect reduced motion. |

## Component ownership

- Global styles provide tokens, the base document styles, and shared focus behavior. Scope component selectors to the component. Use logical CSS properties for padding, margins, borders, and alignment.
- Parents own the space between children through `gap` and own the page gutters. Components own internal padding and alignment. Shared components have zero outer margin by default so they align consistently wherever they render.
- Define shared variants in the component for buttons, fields, panels, notices, and tables. A route uses a supported variant or updates the shared component when a new common case appears. Avoid page-level overrides of a child component’s internals.
- Keep raw palette values and shared dimensions in the token definitions. Component-local values are appropriate for things like chart marker geometry and image aspect ratios. When a layout genuinely needs a new spacing or size convention, document the reason and reuse the named value where the same need appears.
- Use native elements where they cover the interaction. Add an unstyled primitive where it materially improves focus handling, keyboard navigation, or dismissal. Apply the same app tokens to primitives. The initial stack uses component CSS without a utility framework or a pre-styled component kit.

## Review before merging a screen

- Check the shared buttons, fields, panels, tables, notices, and evidence dialog across Dashboard, Holdings, Performance, Transactions, and account and import flows. The same role should have the same appearance and interaction wherever it appears.
- Review at 320 px, a typical phone width, and desktop. Use the same tokens when content wraps or panels stack. Keep wide financial tables scrollable within their own container. Verify that focus stays visible, dialogs restore focus on close, and long labels, negative amounts, and unavailable values fit.
- Check default, hover, pressed, selected, focused, disabled, pending, empty, and error states where applicable. Explain missing evidence with text. Pair financial status and chart colors with labels, symbols, or line styles so color is supplementary.
- Check contrast on every surface used by text, controls, and focus indications. Target at least 4.5:1 for regular text and 3:1 for large text and visual information needed to identify controls and their states. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
