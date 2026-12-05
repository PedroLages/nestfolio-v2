# Nestfolio dashboard comparison

4 December 2026 · Three interactive prototypes · Desktop and phone

**Use Closing Statement as the daily home.** Its equation answers the easiest question to get wrong. On 2 December the portfolio closed at €48,250.00 after rising €1,240.00. The investor earned €240.00 on their investments and deposited the other €1,000.00. All four terms fit on a 320 px phone. The largest contributor, Vanguard S&P 500 ETF (VOO), opens directly from the equation.

Use Holding Contributions for the next question, “What earned the €240?” The three bars show VOO at +€154.00, Microsoft at +€110.00 and Apple at −€24.00. Use Account Ledger when coverage needs attention. Its account rows give a stale figure an owner, a date and a source.

Open the HTML in a browser and use the selector in the header to change direction. Choose **Sample state** (the sliders icon on phone) to try an incomplete close, missing quote or retry. [Offline prototypes](../../../previews/three-navy-dashboards/index.html) · [Research and comparison tasks](research.md)

## What changes between directions

| Direction | First read | Shortest useful investigation | Cost of this choice |
| --- | --- | --- | --- |
| Closing Statement | A four-term equation from opening balance to closing balance. Warm gold marks the close, mint marks the gain and deposits use neutral text. | Select **Largest contributor** to see VOO’s €108.00 Brokerage and €46.00 Retirement contributions. Open **Dated price & FX** for either account. | The receipt repeats the headline arithmetic. Seeing the other contributors requires moving farther down the statement. |
| Holding Contributions | A signed EUR chart with a common zero. Each bar shares its row with the instrument and exact contribution. | VOO’s two-account breakdown is already selected on desktop. Select the negative Apple bar to see its account, position and price evidence. | Four headline metrics, a chart, ranked holdings and an inspector ask for more attention. The ranked list repeats all three plotted instruments in this small sample. |
| Account Ledger | A register of account balances and freshness, with a selected-account inspector on desktop and a drill-down on phone. | Open Retirement, inspect its source, then select 1 December. The paired transfer shows both legs and changes treatment when the account scope changes. | The eye goes to the two sources before the cross-account drivers. The largest contributor is one link away, but the complete ranking is easier to compare in Holding Contributions. |

[Desktop comparison at 1440 px](three-navy-desktop.webp) · [Phone comparison at 390 px](three-navy-phone.webp)

## Evaluation against the brief

The comparison uses the approved priority of correctly explaining the result. Financial correctness is a prerequisite for each design. Screen measurements and browser checks establish what the interface displays and does. The judgments about preference, repeat use and future portfolios are hypotheses for investor testing.

| Dimension | Closing Statement | Holding Contributions | Account Ledger |
| --- | --- | --- | --- |
| Financial trust and credibility | The opening, deposit, gain and closing amounts reconcile in reading order. | The signed bars sum to the gain. The deposit exclusion appears beside the chart. | The connection or CSV import, coverage date and transfer identifiers make the account records inspectable. |
| Visual craftsmanship | The serif figures and aligned operators give the daily calculation a clear focal point. | A common baseline and aligned number column make a €24 loss legible next to two larger gains. | Tabular figures align the two accounts. The selected row remains visible beside its details on desktop. |
| Usability and intuitiveness | Reads like a statement. One link opens the holding behind the largest move. | Selecting a bar updates its evidence. On phone the reader moves vertically between analysis and detail. | Account selection and inspection are natural for someone comparing statements. They are two distinct controls to learn. |
| Information clarity | Strongest at explaining why the balance changed. | Strongest at explaining which investments contributed. | Strongest at explaining which account supports a result. |
| Cognitive load | Four related numbers stay together. The repeated receipt takes space later on. | The broadest initial view brings several measures and repeated rows into one scan. | Sources and coverage are explicit. Reconstructing the portfolio story takes more reading. |
| Emotional appeal | The slower typographic pace and quiet history chart give a positive or negative day room to register. | Responsive selection and precise labels reward curiosity. The experience feels analytical. | The register feels dependable when investigating a discrepancy and formal for a routine glance. |
| Engagement and retention potential | The daily calculation provides a short repeat visit with a clear stopping point. | A surprising gain or loss gives the reader a reason to investigate individual positions. | The most plausible return trigger is an account update or incomplete close. Sustained repeat use needs a longitudinal pilot. |
| Accessibility | Mobile presents signed amounts in rows. The history chart has a dated balance table. | Negative amounts have a minus sign, a label and a direction. The bars and exact ranked rows can be operated with the keyboard. | Status text accompanies each dot. On phone an account opens in its own reading space. |
| Design consistency | Navy, scope controls, currency precision and the Nestfolio mark anchor the more editorial type. | The same controls and evidence vocabulary carry into a denser workspace. | Sources and currency formatting match the other views. Financial gain alone receives gain/loss coloring in the register. |
| Technical feasibility | The equation and history need one scoped financial result. Signed arithmetic and partial closes are already demonstrated. | The chart, ranking and evidence pane must share selection. The prototype exercises this synchronization. | The register, paired legs and responsive inspector require more navigation state. The prototype exercises account-scoped Back and detail flows. |
| Long-term scalability | The primary equation stays four terms as account count increases. A long receipt will need grouping. | A large portfolio will need a short driver chart with a searchable full list. Exact rows already supply an alternative to small chart targets. | One row per account scales naturally. A long history will need account filters and paginated activity. |
| Competitive differentiation | A short, dated and traceable explanation of the day works as the identity of the home screen. | Signed contributions across brokers put portfolio impact ahead of a holding’s isolated percentage change. | A transfer can be inspected from either account and from the combined portfolio without changing its underlying records. |

## What the prototypes proved

| Check | Observed outcome |
| --- | --- |
| Daily explanation | €47,010.00 opening + €1,000.00 external deposit + €240.00 investment gain = €48,250.00 closing. The same fixture drives every direction. |
| Account boundary | The €300.00 transfer on 1 December contributes €0.00 of external cash flow across both accounts, +€300.00 for Brokerage alone and −€300.00 for Retirement alone. |
| Stale Retirement | Brokerage supports €28,450.00 closing value and +€218.00 gain on 2 December. The earlier combined €47,010.00 remains dated 1 December. An unconfirmed Retirement day does not acquire a zero cash flow. |
| Missing Apple quote | Priced positions and cash sum to €39,750.00. The supported **complete account** is Brokerage at €28,450.00 with +€218.00 gain. The Apple quote is unavailable, the independent FX observation remains available, and the €1,000.00 deposit remains confirmed. |
| Phone reading order | At 320 × 640 the top of the gain and close, respectively, measured 429 and 464 px in Closing Statement, 301 and 283 px in Holding Contributions, and 406 and 328 px in Account Ledger. The original 320 px reference placed its first portfolio amount roughly 535 px down. |
| Browser behavior | Inspected layouts at 320, 390, 768 and 1440 px. Checked date and account changes, reload and Back, keyboard activation, focus restoration after Escape, opening price/FX evidence, partial and pending closes, empty state, loading and retry. The checked layouts had no document-level horizontal overflow. |
| Delivery | The editable project runs in the local design application. The standalone HTML embeds its font, artwork, styles, data and application code. All three rendered with the browser offline and made zero HTTP requests in that check. |

The checks used synthetic holdings, recorded sample transactions and illustrative market observations. The UI walkthrough used Chromium and tested reduced motion. Investor comprehension, screen-reader use, Safari behavior and real broker ingestion were outside this prototype evaluation.

## Recommended combination

Keep the four-term statement and the direct contributor link. In the next iteration, use the space occupied by the repeated receipt for the three signed holding contributions. Keep the receipt available from the equation. When a close is incomplete, bring Account Ledger’s affected account, last covered date and evidence link next to the supported amount.

The deciding investor test is a single worked day. Ask someone to explain the €1,240.00 balance change, show which investment contributed most, then repeat with Retirement stale. Record whether they can give the correct gain, identify the included account and find the source without prompting. Those answers are a stronger release signal than a vote on the preferred layout.
