# Delta

A signed change in tabular figures (`+19.35%`, `−€310.20`), colored `positive` or `negative`, or an em dash when the comparison is unavailable.

**Consumer provides:** a signed number `value` (or `null`), `kind` (`percent` or `amount`), and `currency` / `locale` for amounts.

- The sign is always written: `+` for gains and a true minus `−` for losses, so meaning never depends on color.
- `null` renders an em dash labelled "Price change unavailable" for assistive tech. Override this with `unavailableLabel`.
- Reserve gain and loss colors for gains, losses and returns. A deposit is a signed cash movement, so it stays neutral.
