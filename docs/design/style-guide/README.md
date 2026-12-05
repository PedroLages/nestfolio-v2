**The Quiet Ledger.** Nestfolio is a calm, precise workspace for reviewing a portfolio. Align the figures, keep the scope next to the result, and give the account, date, currency and source labels enough room to be read together. Separate ideas with whitespace and dividers so the figures and the next action are easy to find.

## Content fundamentals

- **Voice:** factual and specific. Name what a figure is and what it covers ("Balance change, includes cash flows"). Don't hype, and don't use urgency.
- **Labels:** sentence case. Buttons are verbs that describe the result ("Add transaction", "Save partial targets", "View this date").
- **Status in words:** a status always has text ("Needs reconciliation", "Price change unavailable"). Color only supports it.
- **Numbers:** keep the sign and currency with the amount (`+€9,286.40`, `−€310.20`, using a true minus). Use tabular figures and right-align numeric columns. Show 2 decimals for money and percents. On the headline value, the currency symbol and cents are smaller and quieter.
- **Dates:** show civil dates such as "30 Nov 2026" and never shift them by time zone. Label an earlier complete value with its own date. A period is described by its opening close and inclusive end.
- **Unavailable:** show an em dash next to a readable reason. Never write 0 to mean "no data".
- **No emoji.** The name "Nestfolio" is a working name. Don't present the name or symbol as legally cleared.

## Visual foundations

### Themes and color

- **Alpine Dawn** (`light`) is the default. **Midnight Graphite** (`graphite`) is the dark theme, with a near-black `canvas`, cool charcoal surfaces and vivid blue accents. Sign-in always uses Alpine Dawn.
- Reading hierarchy: `canvas`, then `surface` for panels, then `surface-alt` for secondary areas. Text runs from `ink` (focal figures) through `ink-soft` and `muted` to `small-text` for 12px supporting text. `faint` is for placeholders only.
- **Action Blue** (`primary`, `on-primary`) fills the one primary action. Links use `link`, and focus uses `ring`.
- `positive`, `negative`, `warning` and `info` each pair with their `-subtle` fill. Reserve gain and loss colors for gains, losses and returns. A deposit is a signed cash movement and stays neutral.
- The sidebar has its own dark palette in both themes: `nav-bg`, `nav-ink`, `nav-hover`, `nav-selected`.
- Allocation series use the asset-class colors `stock`, `etf`, `crypto`, `real-estate`, `bonds` and `cash`. Holdings use `position-1` to `position-8`, and each color stays with its holding when the list reorders. Always label series and keep units explicit.

### Type

- Use **Inter** (`font-sans`, from `fonts/inter-latin-wght-normal.woff2`, weights 100–900) for everything. `font-mono` is only for identifiers in evidence views.
- `page-title` (28–32px) appears once per workspace page. Section titles are `dashboard-section-title` (18px) on Dashboard and `section-title` (16px) on Holdings and Performance. `panel-title` is 14px.
- The focal figure is `dashboard-value` (48px, then 36px when compact and 33px at 360px and below). `secondary-metric` (26px) is for time-weighted return. Compact metrics use `metric` (24/32).
- Body and table text uses `body` (14px). Scope, sources and hints use `supporting` (12/18). Pills use `status` (11px, 600).
- Large headings use about -0.02em tracking. Uppercase labels get slightly wider tracking. Prose stays within about 65ch.
- Give each card one focal point. Use quieter weights and colors for headings, labels and controls so they stay readable but secondary.

### Spacing, boxes, radius

- Use a 4px rhythm (`space-1` to `space-12`). Boxes have 24px padding (16px at 640px and below). Boxes sit 24px apart on desktop and 16px on mobile, and dashboard sections are 32px apart.
- **The box:** every module sits on `surface` with a 1px `border` and `radius-lg` (12px). It has no shadow. Depth comes from the surface step and the border. One featured box per view may be `raised` (`surface-alt` with `border-strong`).
- **Radii:** `radius-md` (8px) for every button, input and segmented-control track. Buttons are never pills. `radius-sm` (6px) for sidebar rows and segments. `radius-lg` (12px) for boxes, tiles, menus and popovers. `radius-xl` (16px) for dialogs and large chart panels. `radius-xs` (4px) for delta chips. `radius-pill` only for status pills, avatars and logo discs. Coordinate nested radii: inner radius equals outer radius minus padding.
- Only floating layers (menus, popovers, dialogs, tooltips) use `shadow-pop`. `shadow-raised` is reserved for the segmented-control indicator.
- **Sidebar:** a light `surface` box, 220px expanded and 60px compact. Rows are 36px with a 3px `primary` marker on the current page (`NavItem`). The `nav-*` tokens remain for the app's existing dark sidebar but are not used by these components.

### Charts

- **The portfolio chart is signed by break-even** (`PortfolioChart`). The line and its fill are `chart-trend-up` above the dashed `chart-breakeven` line and `chart-trend-down` below it. The color shows net investment gain since the start of the period, not the direction of movement, and it switches exactly where the line crosses break-even.
- Shade only the space between the line and break-even. Fill opacity starts at `chart-trend-fill-opacity` (0.22) away from the line and fades to transparent at break-even.
- Curves pass through every valuation and never go beyond the values of neighbouring points (monotone). Missing valuations leave an unfilled gap, and an isolated valuation is a dot.
- Label the break-even line with its amount. Write the signed gain or loss in the inspection card, so the chart reads without color.
- Inspection works by hover, tap and keyboard, and never changes the selected range. Apply a date only through **View this date**.
- Other charts: `chart-grid` for guides and `chart-text` for axis labels. Value axis on the right on Dashboard. Use fewer labels at narrow widths. Keep the scale fixed on a same-selection refresh. Hide amounts replaces every number, including axes and tooltips.
- Time-weighted return lines use the sign of the period's return (`chart-trend-up`, `chart-trend-down`, or neutral when it is zero or unavailable). The single-hue balance line uses `chart-stroke`.

## Motion

Nestfolio's motion personality is **calm, precise, responsive, restrained and trustworthy**. It follows Emil Kowalski's approach: every animation needs a reason (feedback, explaining a change, keeping spatial context, or communicating state), and **the more often something happens, the less it moves**. Timings live in the `duration`, `easing`, `scale` and `blur` tokens. Never invent a timing in a component.

| Interaction | Motion | Tokens |
| --- | --- | --- |
| Sidebar navigation, keyboard shortcuts, chart crosshair, table sorting | None | `dur-instant` |
| Row selection | Subtle colour change | `dur-row` |
| Button press | Scale to 0.97, release with ease-out | `scale-press`, `dur-press` |
| Hover | Colour only, hover-capable pointers only | `dur-hover`, `ease-hover` |
| Tooltip | Scale from 0.97 + fade. 500ms delay for the first, then instant within the group | `scale-tooltip`, `dur-tooltip`, `delay-tooltip` |
| Date-range dropdown, currency selector | Origin-aware scale from 0.96 + fade | `scale-dropdown`, `dur-dropdown`, `ease-out` |
| Segmented control / tab indicator | Short translation | `dur-indicator`, `ease-in-out` |
| Popover | Origin-aware scale from 0.95 + fade | `scale-popover`, `dur-popover` |
| Modal | In: scale from 0.96 + fade. Out: faster | `scale-modal`, `dur-modal-in`, `dur-modal-out` |
| Confirmed save (allocation targets) | Checkmark, label swap with 2px blur, same button width | `dur-confirm`, `blur-swap`, `dur-confirm-hold` |
| Deliberate balance change | NumberFlow, selectively. Never on refresh | `dur-number` |
| Notification | Sonner defaults | `dur-toast` |
| Mobile bottom sheet | Follows the finger while dragging, then settles with physics | `dur-drawer`, `ease-drawer` |
| Portfolio chart | Line reveals once on first load, never on range change or refresh | `dur-chart-draw` |

**Rules**

- **Easing:** `ease-out` for anything entering, exiting or answering input. `ease-in-out` for something already on screen that moves or morphs. `ease-hover` for colour. `ease-linear` only for progress and spinners. Never use `ease-in` for UI.
- **Origin-aware:** menus and popovers grow from their trigger (`transform-origin: var(--radix-dropdown-menu-content-transform-origin)` / `var(--radix-popover-content-transform-origin)`), even when collision detection flips them. Only centered modals grow from the center.
- **Never from nothing:** start everyday components near full size (0.95–0.98), never `scale(0)`.
- **Interruptible:** use CSS transitions for anything that can be reversed (press, hover, indicators, overlays), so a reversal starts from where it is. Keyframes are only for one-off effects (spinner, the chart reveal). Open and close every overlay rapidly five times: if it jumps, flickers or sticks, it isn't finished.
- **One surface, not a sequence:** a modal opens as one coherent surface with its content already in place. Never stagger dropdown items, dashboard boxes, holdings rows or tabs.
- **Blur only to connect states:** `blur-swap` (2px) when an icon or label replaces another (copy → check, eye → eye-off, Save → Saved). Never blur figures or table text.
- **Clip-path for reveals** that must not change layout: hold-to-confirm progress, comparison sliders, segmented highlights.
- **Springs only for gestures.** Use them for drag, swipe and snap, with almost no bounce in Nestfolio. While dragging, the element follows the finger directly with no easing. Physics belongs to the release.
- **Performance:** animate only `transform`, `opacity`, `clip-path` and small `filter` values. Never use `transition: all`. Don't drive drags with React state every frame. Don't scatter `will-change` everywhere. The allocation bar's segment widths are the one documented exception.
- **Numbers stay put.** Use tabular figures everywhere, so changing digits never move the layout. Never count up figures on refresh. Animation must never hide a slow calculation or make stale data look current.
- **Reduced motion:** the app's Reduce motion setting and the device setting both remove scale, translation, blur and the chart reveal. Opacity and colour stay. Focus is immediate on every path. **Animate charts** is a separate app setting.

## Iconography

- Use [Tabler Icons](https://tabler.io/icons) in the outline style. Use the 24 × 24 viewBox, 2px stroke, and round caps and joins. Inline the SVG with `stroke="currentColor"` so it inherits the surrounding text color. See the [icon catalog](assets/Icons/README.md) for the standard mappings and local SVGs.
- Render icons at 20px in the sidebar and 18px in buttons. Hide decorative SVGs from assistive technology. Icon-only controls need an accessible name and a tooltip.
- **Instrument logos** (Instruments group) are the same files as `public/assets/instruments`, matched to holdings by `app/lib/asset-marks.ts`. Show them in a 36px white disc with a 1px `border` ring (`AssetRow`). Logos flagged `inset` render at 26px. When there is no logo or it fails to load, show the ticker's first three letters on `surface-alt`. Logos are decorative and never identify or merge an investment.
- **Institution logos** (Institutions group) mark accounts and wallets, using the same disc.

## Logo

- **Connected Flow Refined** (Logos group) is the provisional symbol: two rounded pillars joined by a ribbon.
- Use `lockup_light.svg` on Alpine Dawn and `lockup_dark.svg` on Midnight Graphite or `nav-bg`. Use `mark_flat_blue.svg` alone at small sizes, `favicon.svg` for browser tabs, and the `app_icon_*` files for app stores and docks.
- Don't recolor, stretch or rebuild the mark. The legal and trademark review is incomplete, so treat the name and symbol as a working identity.
