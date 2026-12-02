# UI polish

Premium software is many small, correct decisions, not a look. A screenshot shows one moment, and a component is only done when every state, input and edge case behaves well. Use this page alongside the brand book whenever you build or change UI.

## Principles

| Principle | In practice |
| --- | --- |
| Purpose before decoration | Every interaction, colour and motion has a reason, or it goes. |
| Invisible quality | The best details go unnoticed: stable widths, correct origins, generous hit areas. |
| Speed is a design property | Respond on press, not on release. Nothing waits for an animation. |
| Restraint | Remove before adding. Reserve semantic colour for meaning. |
| Interruptibility | Every transition can be reversed mid-flight. |
| Consistency | The same behaviour everywhere: one press, one focus ring, one motion scale. |
| Accessibility | Quality includes keyboard, screen-reader, low-vision and reduced-motion users. |
| Excellent defaults | Components look and behave right with no configuration. |

## Behaviour contracts

| Component | Must |
| --- | --- |
| Button | Press feedback at once. Width stays the same across idle, loading and success. Visible focus. No double submit while loading. |
| Field | Persistent label, reserved help line (errors never move the form), clear recovery message, 16px text on touch. |
| Select / dropdown | Keyboard navigation, focus returns to the trigger, origin-aware motion. |
| Popover | Collision flip, Escape and outside dismissal, motion from the trigger side. |
| Modal | Focus moves in at once and returns on close. Escape closes. Size stays fixed while values change. |
| Drawer | Follows the finger, momentum on release, scroll containment, keyboard-aware. |
| Toast | Promise lifecycle (loading → success or error). Serious errors also get a persistent recovery path. |
| Tabs / segmented | Immediate selection. Content height stays stable. |
| Table | Numeric columns right-aligned and tabular. Scroll, column widths and focus survive refresh. Rows never animate. |
| Chart | Stable dimensions, crosshair follows the pointer instantly, keyboard inspection, gaps for missing data. |
| Skeleton | Same geometry as the loaded content. |
| Empty / error / loading | Says what happened and offers the next useful action. Loading keeps existing content visible. |

## Stress tests

Never judge a component with three tidy records. Every list, table and figure must survive these fixtures:

- A very large portfolio value (€1,284,912,331.07), a zero balance, a negative return.
- Fractional crypto (0.00000412 GRASS) and very small prices (€0.01).
- An unavailable market price, a missing FX rate, a missing valuation in a chart.
- A long instrument name, an unknown instrument without a logo, and a logo that fails to load.
- Thousands of transactions (virtualize long lists).
- Narrow (320px) and wide (1920px) layouts, both themes, and a short desktop viewport.

## Optical details

- Circles stay circles: give logos and avatars a fixed aspect ratio and `flex-shrink: 0`.
- Reserve space for changing values (labels, counts, figures) so nothing shifts.
- Give flexible content `min-width: 0` so long text truncates instead of pushing actions off-screen.
- Coordinate nested radii: inner radius equals outer radius minus padding.
- Related items sit close together; groups get more space between them.
- Make small icons' hit areas generous: at least 24×24px, preferably 44×44px on touch.

## Mobile

- Only apply hover on hover-capable pointers (`@media (hover: hover)`).
- Inputs are 16px on touch so Safari doesn't zoom. Never disable pinch-to-zoom.
- Respect safe-area insets for bottom controls. Size full-height layouts with `dvh` or `svh`.
- Contain scroll inside drawers and handle the virtual keyboard.
- Show the pressed state immediately, and disable text selection on controls only.
- Test on real hardware, not just the emulator.

## Accessibility targets

WCAG 2.2 AA: text 4.5:1, large text and UI indicators 3:1, visible keyboard focus everywhere, full keyboard operation, reduced motion supported, and no information carried by colour alone. Dragging always has a non-drag alternative.

## Performance targets

60fps (16.7ms per frame; 8.3ms at 120Hz), Interaction to Next Paint ≤ 200ms, Cumulative Layout Shift ≤ 0.1. Profile before reaching for `will-change`.

## Definition of done

A component is finished only when all of these are true:

- **Visual:** uses approved tokens (type, colour, spacing, radius). Icons are consistently sized and optically aligned. Hierarchy is clear and contrast passes. Nothing shifts layout unintentionally. Both themes are correct.
- **Interaction:** responds immediately. Hover, pressed, focus and disabled states are complete. Loading, success and error are handled. Keyboard navigation and focus restoration work. Duplicate actions are impossible.
- **Motion:** every animation has a purpose. Frequency of use was considered. Easing, duration and origin come from tokens. Animations are interruptible. Reduced motion is respected. Nothing animates on frequent interactions.
- **Engineering:** tested with worst-case data, at narrow and wide widths, and on real mobile hardware where relevant. Performance is profiled. There are no needless dependencies or re-renders. Behaviour is documented in the component's guide.

## For coding agents

Before building or changing any UI:

1. Read this design system's README and this page.
2. Use the existing tokens and components. Don't invent values.
3. Prioritise correctness, accessibility and responsiveness.
4. Add motion only when it serves a purpose, using the motion tokens.
5. Test realistic edge cases and every interaction state.
6. Don't change the visual identity without approval.
7. Review the result against the definition of done.

Emil Kowalski's open-source agent skills (`npx skills@latest add emilkowalski/skills`) cover the same ground. `emil-design-eng`, `break-ui`, `remove-animations`, `improve-animations` and `learn-taste` are the most useful for this project.
