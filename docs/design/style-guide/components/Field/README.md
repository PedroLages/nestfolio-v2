# Field

A labelled 40px text input with 8px corners. Units sit inline inside the outline.

**Consumer provides:** a persistent `label`, input props, an optional `prefix`/`suffix` unit, `hint` or `error`, and `numeric` for amounts.

- Fill `input`, 1px `control-border`, `radius-md`, and a 2px `ring` around the whole control on focus.
- Prefix and suffix units are inline in `muted`.
- The help line always reserves its 18px, so an error appears in a predictable place without moving the form. On touch screens the input text is 16px so Safari doesn't zoom.
- Errors switch the border and message to `negative`, set `aria-invalid`, and stay next to the field. Write errors as the fix ("Enter a quantity greater than 0").
- `numeric` uses tabular, right-aligned figures and the decimal keypad.
