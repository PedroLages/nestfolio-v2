# StatusPill

A short 11px label on a subtle fill that names a state; the words carry the meaning and the color only supports it.

**Consumer provides:** `tone` and a short label.

- `complete` (`positive` on `positive-subtle`): complete or on-target.
- `warning` (`warning` on `warning-subtle`): needs review. Both Overweight and Underweight use it once past the review threshold.
- `neutral` (`muted` on `surface-alt`): unsupported or not applicable.
- `info` and `negative` are for notices and failures.
- 8px corners (`radius-sm`), `status` type. Keep any reason and next action near the affected figure.
