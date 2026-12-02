# PortfolioChart

The main portfolio value chart. It colors and shades the line by net investment gain against a dashed break-even line, and lets every observation be inspected by pointer, touch or keyboard.

**Consumer provides:** `data` as `{date: 'YYYY-MM-DD', value: number | null}[]` for the selected period, `breakEven` (the period's opening value plus net deposits), `currency` / `locale`, `onViewDate(date)`, and `animate` wired to the app's **Animate charts** setting. The headline value, net investment gain and time-weighted return above the chart are the consumer's (`StatTile`, `.nf-headline`).

**Line color.** The line is colored by net investment gain since the start of the period, which is its position relative to break-even, not by its direction.
- The line is `chart-trend-up` above break-even and `chart-trend-down` below it. A falling line stays green while it is still ahead, and a recovering line stays red while it is still behind.
- If the period stays on one side, the whole line is one color. If it crosses, the color switches exactly where the line meets the dashed line. (The component draws the line twice and clips each copy at the break-even y.)
- The endpoint dot takes the color of its side.

**Fill.** Only the space between the line and break-even is shaded. The green fill fades from `chart-trend-fill-opacity` (0.22) down to transparent at break-even, and the red fill fades from transparent at break-even down to 0.22, so a larger gap gives a taller shaded area. The line stays a crisp 2px.

**Break-even.** A 1px dashed `chart-breakeven` line labelled "Break-even €48,000.00". The signed gain or loss is always written in the inspection card and the legend names both colors, so the chart reads without color.

**Curve.** A monotone cubic (Steffen) passes through every valuation and never goes beyond the values of its two neighbours, so no peaks or dips are invented. A missing valuation (`value: null`) leaves a gap with no fill, and an isolated valuation shows as a dot.

**Inspection.**
- Mouse hover shows the date, portfolio value and signed net gain or loss.
- Click or tap pins that card, which adds **View this date**.
- Keyboard: Tab focuses the chart and selects the latest point. ←/→ move one observation, PageUp/PageDown move four, Home/End jump to the ends, Tab reaches **View this date**, and Escape closes the card. Each move is announced politely.
- Inspecting never changes the selected range. The date is applied only through `onViewDate` when the person chooses **View this date**.

**Layout.** Value axis on the right (Dashboard convention; `axis="left"` is also available). Height is 310–390px on wide screens and 250px on phones. Month labels thin out to fit.

**Motion.** The line reveals left to right once, on first render (`dur-chart-draw`, `ease-out`). It never replays on refresh or hover, and is off when `animate` is false or reduced motion is set. The inspection card follows the pointer with no easing. Only its first appearance scales in from `scale-tooltip` (0.97) over `dur-tooltip` (125ms), from the side nearest the marker. Keyboard moves are immediate.
