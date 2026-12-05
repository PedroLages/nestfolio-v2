# Component CSS conventions

Use component-scoped CSS and one shared set of CSS custom properties: the Daily Review v4 "Porcelain ledger" tokens. The [captured v4 boards](../../README.md#design-recovery) are the visual reference. The light and dark palette from the captured Today board is in `app/styles/v4-reference.json`.

Use the v4 tokens below for component states, surfaces, type and spacing. The historical component examples are in the [design guide backup](../../backups/superseded-design-guides.zip).

## Design tokens

- **Source:** `app/styles/tokens.ts` holds every token with its light and dark value and its role.
- **Stylesheet:** `app/styles/tokens.css` is generated from it with `npm run tokens`. The app imports it once, globally. Never edit it by hand; `npm test` fails when it drifts from the source.
- **Themes:** light is the default. `data-theme="dark"` on `<html>` forces dark, `data-theme="light"` forces light, and no attribute follows the system (the header's Match system choice). Each block also sets `color-scheme`.
- **Checks:** `npm test` (`app/styles/tokens.test.ts`) confirms that the tokens reproduce every light and dark variable of the Today board, that `tokens.css` is in sync, that every text pair the tokens produce passes WCAG AA (4.5:1) and every non-text mark 3:1 in both themes, and that this document lists every colour token. Add a pair to `contrastPairs` in `tokens.ts` whenever a colour is used on a new surface.

### Colour roles

- **Gain** is green (`--color-gain`). **Loss** is vermilion (`--color-loss`), darker than gain so the two differ in lightness as well as hue. Gain and loss always come with ▲/▼, a sign or words, never colour alone.
- **Violet only means money moved** (`--color-moved`, `--color-moved-text`): deposits, withdrawals and transfers. Violet bands carry stripes. Nothing else is violet, and there is no chromatic brand accent.
- **Waiting is graphite with a dashed edge** (`--color-waiting`): pending closes, syncing accounts, device prompts. Waiting is never amber.
- **Amber only means "needs you", and only on ink** (`--color-needs-you` on the statement panel or an ink chip). Never on light surfaces.
- **Focus is an ink ring**: `outline: var(--focus-ring-width) solid var(--color-focus-ring)` with `outline-offset: var(--focus-ring-offset)`. On the statement panel and ink chips use `--color-on-ink`.
- **Account monograms are colourless**: a `--color-page` tile with a `--color-border` edge and ink letters. Broker logos stay white in both themes.
- The **statement panel** (the ink hero) uses the `--color-panel-*` surfaces and `--color-on-ink-*` text. It is ink in the light theme and lifted off the page with `--color-panel-edge` in dark. Popovers raised off it (the account picker) use `--color-on-ink-gain-badge` for gain and `--color-on-ink-loss-raised` for loss, which keep AA on the raised surface and its active row.
- `--color-text-faint` marks closed-market days in the calendar. Those cells are disabled, so it is exempt from the text contrast rule; never use it for text the investor must read.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-page` | `#F2F3EF` | `#0E1013` | Page background (porcelain). |
| `--color-page-glass` | `rgba(242,243,239,.86)` | `rgba(14,16,19,.86)` | Sticky header over scrolled content (with backdrop blur). |
| `--color-surface` | `#FFFFFF` | `#16191E` | Cards, panels, popovers. |
| `--color-surface-raised` | `#F7F8F5` | `#1C1F25` | Row hover, detail panels, notes inside a card. |
| `--color-surface-sunken` | `#EEF0EA` | `#23272E` | Tracks of bars and meters. |
| `--color-stripe-unavailable` | `#F0F1EC` | `#191C21` | Hatched stripes for days with no price. |
| `--color-border` | `#E3E5DF` | `#2A2E35` | Dividers, card and control edges. |
| `--color-ink` | `#0E1013` | `#F4F5F1` | Primary text, primary buttons, selected states, focus ring. |
| `--color-text-body` | `#3D424A` | `#D5D8DD` | Body copy in notes, keyboard hints, hover of ink links. |
| `--color-text-muted` | `#5B616B` | `#A9AEB6` | Secondary text, labels, pending (graphite) text. |
| `--color-text-faint` | `#9AA0A8` | `#5E646D` | Closed-market days (weekend, holiday) in the calendar. Not for text that must be read. |
| `--color-gain` | `#0A7A52` | `#3ECF8E` | Investment gain. |
| `--color-gain-soft` | `#E3F3EA` | `#17342A` | Background behind gain notes. |
| `--color-gain-mark` | `#CFE8DB` | `#1F4537` | Investment gain swatch and chart band. |
| `--color-chart-area-opacity` | `.14` | `.16` | Fill opacity of the area under the value line. |
| `--color-loss` | `#B8300A` | `#FF5E45` | Investment loss and errors (vermilion, with ▼ or an icon). |
| `--color-loss-soft` | `#FBE8E2` | `#3A1D17` | Background of error panels (Activity, sign-in). |
| `--color-moved` | `#5436E8` | `#8B78FF` | Money moved: marks, lines and triangles. Violet means nothing else. |
| `--color-moved-text` | `#5436E8` | `#B3A6FF` | Money moved as text on page surfaces. |
| `--color-moved-soft` | `#EEEBFF` | `#221D3A` | Background of money-moved tags. |
| `--color-moved-edge` | `#D9D2FF` | `#3A3266` | Edge of money-moved tags. |
| `--color-moved-stripe` | `rgba(255,255,255,.28)` | `rgba(14,16,19,.30)` | Diagonal stripes over money-moved bars and swatches, so violet never relies on colour alone (v4 Activity board). |
| `--color-waiting` | `#5B616B` | `#A9AEB6` | Waiting/pending (graphite). Always paired with a dashed edge. |
| `--color-panel` | `#0E1013` | `#20242A` | Statement panel background. |
| `--color-panel-edge` | `none` | `inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px #343A43` | Statement panel edge (box-shadow); only needed on dark. |
| `--color-panel-raised` | `#1A1D22` | `#2A2F36` | Popover opened from the statement panel. |
| `--color-panel-sunken` | `#1C1F25` | `#14171B` | Boxes and separators set into the statement panel. |
| `--color-panel-hover` | `#262A31` | `#353B44` | Hover inside the statement panel. |
| `--color-panel-divider` | `#2A2E35` | `#343A43` | Dividers inside the statement panel. |
| `--color-panel-border` | `#2E333B` | `#3E4550` | Edges of controls and popovers on the statement panel. |
| `--color-panel-rule` | `#5B616B` | `#6B717B` | Dotted underlines and faint marks on the statement panel. |
| `--color-on-ink` | `#F4F5F1` | `#F4F5F1` | Primary text and focus ring on ink. |
| `--color-on-ink-body` | `#D5D8DD` | `#D5D8DD` | Body text on ink. |
| `--color-on-ink-muted` | `#A9AEB6` | `#A9AEB6` | Labels and secondary text on ink. |
| `--color-on-ink-gain` | `#3ECF8E` | `#3ECF8E` | Gain on ink. |
| `--color-on-ink-gain-badge` | `#7BE3B3` | `#7BE3B3` | Gain badge text on ink, and gain text in popovers raised off the statement panel. |
| `--color-on-ink-loss` | `#FF5E45` | `#FF5E45` | Loss on the statement panel and its sunken boxes. |
| `--color-on-ink-loss-raised` | `#FF836C` | `#FF836C` | Loss text in popovers raised off the statement panel (account picker). The board used #FF5E45 there, which is 4.45:1 on the dark popover and 3.73:1 on its active row. |
| `--color-on-ink-moved` | `#B3A6FF` | `#B3A6FF` | Money moved as text on ink. |
| `--color-on-ink-moved-mark` | `#8B78FF` | `#8B78FF` | Money moved marks on ink. |
| `--color-needs-you` | `#F5C26B` | `#F5C26B` | "Needs you" on ink only. Never on light surfaces, never for waiting. |
| `--color-mix-1` | `#0E1013` | `#F4F5F1` | Allocation bar: largest holding. |
| `--color-mix-2` | `#3D424A` | `#D5D8DD` | Allocation bar: second holding. |
| `--color-mix-3` | `#5B616B` | `#A9AEB6` | Allocation bar: third holding. |
| `--color-mix-4` | `#858B94` | `#6B717B` | Allocation bar: fourth holding. |
| `--color-mix-5` | `#C9CCC4` | `#4A515C` | Allocation bar: the remaining holdings together. |
| `--color-mix-edge` | `#858B94` | `#6B717B` | Allocation bar: 1 px edge on step 5 and cash. |
| `--color-mix-hatch` | `#5B616B` | `#A9AEB6` | Allocation bar: cash hatching, and the Top 3 bracket. |
| `--color-mix-ink-1` | `#FFFFFF` | `#0E1013` | Label on mix-1. |
| `--color-mix-ink-2` | `#FFFFFF` | `#0E1013` | Label on mix-2. |
| `--color-mix-ink-3` | `#FFFFFF` | `#0E1013` | Label on mix-3. |
| `--color-mix-ink-4` | `#0E1013` | `#FFFFFF` | Label on mix-4. |
| `--color-mix-ink-5` | `#0E1013` | `#F4F5F1` | Label on mix-5. |

### Type

Geist for text (`--font-sans`), Geist Mono for eyebrows and keyboard hints (`--font-mono`). Figures use tabular numbers: `font-variant-numeric: tabular-nums; font-feature-settings: var(--font-numeric-features)`. Sizes are in `rem`, measured from the Today board at a 16 px root.

| Token | Size | Use |
| --- | --- | --- |
| `--text-micro` | 10.5 px | Keyboard hints |
| `--text-caption` | 12 px | Labels, uppercase mono eyebrows (`--tracking-eyebrow`) |
| `--text-label` | 12.5 px | Chips, badges, legends |
| `--text-small` | 13 px | Secondary body, notes |
| `--text-body` | 14 px | Body, with `--leading-body` (1.45) |
| `--text-title-sm` | 16 px | Card titles |
| `--text-figure` | 17 px | Figures in the statement sum |
| `--text-title` | 18 px | Section titles (`--tracking-title-lg`) |
| `--text-figure-lg` | 22 px | Card headline figures |
| `--text-figure-hero` | 76 px | The day's net investment gain on the statement panel (`--leading-hero`, `--tracking-hero`, `--weight-medium`) |

Weights: `--weight-regular` 400, `--weight-medium` 500, `--weight-nav` 520 (idle tabs), `--weight-emphasis` 560 (current tab, emphasised figures), `--weight-strong` 600, `--weight-title` 620 (titles).

### Spacing, radius and sizing

| Area | Rule |
| --- | --- |
| Spacing | A 4 px scale in `rem`: `--space-0-5` (2), `--space-1` (4), `--space-2` (8), `--space-3` (12), `--space-4` (16), `--space-5` (20), `--space-6` (24), `--space-7` (28), `--space-8` (32), `--space-10` (40), `--space-12` (48). Use 4–8 px for tightly related items, 12–16 px within control groups, 24–28 px for card padding, and 24–32 px between sections. |
| Page | Content is at most `--page-max-width` (1280 px) wide. Use 16 px gutters at 640 px and below and 24 px on wider layouts. |
| Radius | `--radius-sm` 8 px (monogram tiles, stepper buttons), `--radius-control` 10 px (tabs, small buttons, focus ring), `--radius-field` 12 px (40 px controls and groups), `--radius-tile` 14 px (notes inside a card, large buttons), `--radius-popover` 16 px (account cards, popovers), `--radius-dialog` 18 px (dialogs), `--radius-card` 24 px (cards and the statement panel), `--radius-pill` for circular marks and pills. |
| Borders and depth | Cards are `--color-surface` with a `0 0 0 1px var(--color-border)` edge rather than a shadow. Popovers on the statement panel add `--color-panel-border` and a soft drop shadow. |
| Controls and icons | `--control-height` (40 px) in the desktop layout and a `--touch-target` (44 × 44 px) for primary touch controls. Icon-only actions use the same target as text actions. One icon family, 16 and 20 px. |
| Motion | Keep transitions short (120 ms for colour) and respect reduced motion: swap movement for a fade. |

## Component ownership

- Global styles provide tokens, the base document styles, and shared focus behavior. Scope component selectors to the component. Use logical CSS properties for padding, margins, borders, and alignment.
- Parents own the space between children through `gap` and own the page gutters. Components own internal padding and alignment. Shared components have zero outer margin by default so they align consistently wherever they render.
- Define shared variants in the component for buttons, fields, panels, notices, and tables. A route uses a supported variant or updates the shared component when a new common case appears. Avoid page-level overrides of a child component’s internals.
- Keep raw palette values and shared dimensions in the token definitions (`app/styles/tokens.ts`). Components use `var(--color-…)` and the other tokens, never a hex value. Component-local values are appropriate for things like chart marker geometry and image aspect ratios. When a layout genuinely needs a new spacing or size convention, document the reason and reuse the named value where the same need appears.
- Use native elements where they cover the interaction. Add an unstyled primitive where it materially improves focus handling, keyboard navigation, or dismissal. Apply the same app tokens to primitives. The initial stack uses component CSS without a utility framework or a pre-styled component kit.

## Review before merging a screen

- Check the shared buttons, fields, panels, tables, notices, and evidence dialog across Today, Holdings, Activity, Accounts, sign-in and the import flow. The same role should have the same appearance and interaction wherever it appears.
- Review at 320 px, a typical phone width, and desktop. Use the same tokens when content wraps or panels stack. Keep wide financial tables scrollable within their own container. Verify that focus stays visible, dialogs restore focus on close, and long labels, negative amounts, and unavailable values fit.
- Check default, hover, pressed, selected, focused, disabled, pending, empty, and error states where applicable. Explain missing evidence with text. Pair financial status and chart colors with labels, symbols, or line styles so color is supplementary.
- Check contrast on every surface used by text, controls, and focus indications. Target at least 4.5:1 for regular text and 3:1 for large text and visual information needed to identify controls and their states. [W3C text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) · [W3C non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
