# Button

The shared action button: 8px corners, an immediate press response, and a stable width through loading and success.

**Consumer provides:** a verb label that names the result ("Add transaction", "Save targets"), `variant`, optional `size="sm"` and `icon`, an optional `state` with `loadingLabel` / `successLabel`, and the usual button props.

- Shape: 36px tall (30px `sm`), `radius-md` (8px), 14px/500 label.
- `primary` (`primary` / `on-primary`, hover `primary-hover`): one per view.
- `secondary` (`surface-alt`, `ink`, 1px `border`): the default.
- `outline` (transparent, 1px `control-border`) and `ghost` (`muted`, `surface-hover` on hover) for toolbars.
- `danger` (`negative-subtle` / `negative`): destructive actions, always confirmed.
- **States:** `state` is `idle`, `loading` or `success`. All three labels share one grid cell, so the button never changes width. The label swap uses opacity plus a momentary `blur-swap` (2px) so it reads as one object changing. Success shows for `dur-confirm-hold`, then the consumer returns to idle. While loading, `aria-busy` blocks double submits and a polite live region announces the change.
- **Press:** scales to `scale-press` (0.97) the instant it is pressed and releases over `dur-press` (120ms, `ease-out`). Only meaningful action buttons get this, never rows or nav items.
- Hover styles apply only on hover-capable pointers. Reduced motion keeps colour and opacity but drops the scale and blur.
- Focus: 2px `ring`, offset 2px.
