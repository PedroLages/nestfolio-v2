# Nestfolio v2

Nestfolio tracks what an investor owns, how it has changed, and what the available evidence supports about its value and performance.

## Language

### Accounts and activity

**Account**\
One underlying financial account with its own holdings and cash balances by currency. Its activity history can be recorded separately.\
_Avoid_ — portfolio, when referring to one underlying account.

**Tracking dates**\
The dates from which an investor starts, stops, or resumes tracking an **account**. The account’s opening and closure dates describe its status at the provider.

**Portfolio scope**\
The set of **accounts** selected for a calculation or view. It determines which holdings and cash are included and which flows cross the portfolio boundary.

**Ledger event**\
A dated financial event such as a deposit, trade, dividend, fee, transfer, or currency conversion.\
_Avoid_ — trade, when referring to financial activity in general.

**Ledger revision**\
A recorded version of a **ledger event**. The event keeps its identity across corrections.

**Source event identity**\
The combination of **account**, source, and source event identifier that identifies the same **ledger event** across imports.

**Import draft**\
A temporary saved upload with its account mappings, row selections, and review outcomes before posting.

**Import receipt**\
The record of a saved import and the outcome of each source row, with links from each posted row to its **ledger event** and the exact **ledger revision** posted by the import.

**Canonical instrument**\
The identity used for holdings and activity, specific to the listing for a listed security. A crypto asset such as Bitcoin keeps one identity across qualified quote pairs.\
_Avoid_ — ticker, as a synonym for instrument identity.

**Holding**\
The recorded quantity of an asset on a date for one **account** or a **portfolio scope**. A holding can retain the recorded asset identifier while its match to a **canonical instrument** is unresolved.

**Opening boundary**\
The end-of-day starting point for an **account**'s ledger history, with confirmed holdings and cash. It can establish owned quantities when acquisition costs are unknown.

**Activity coverage**\
The period after an **opening boundary** through which the activity records for an **account** have been confirmed complete.

**Statement checkpoint**\
A comparison of an **account**’s recorded holdings and cash against a broker statement on its date.

**Unclassified cash movement**\
A cash movement in an **account** whose source does not show whether it is an **external cash flow** or one leg of a transfer between the investor's accounts. The investor classifies it; until then, gain that depends on it is withheld.

**Trade-date cash**\
The cash balance used for portfolio review, reflecting trades on their booked trade dates. The broker determines how much cash is available to withdraw.

### Value and performance

**Month-end balances**\
The holdings and cash by currency for one **account** at the end of a reporting month. The investor confirms them against their records for that date.

**Month-end snapshot**\
A dated view of holdings, cash, and their value across the selected **accounts** at the end of a reporting month.

**Change in value**\
The difference between two complete **month-end snapshot** values for a comparable **portfolio scope**, including any effect of **external cash flows**. A confirmed zero counts toward completeness.

**Partial subtotal**\
The sum of the values supported for a requested date when some balances or market observations are missing or unsupported.

**Reporting currency**\
The currency used to express calculated portfolio values and results. The underlying activity retains its original amounts and currencies.

**Complete dated valuation**\
The value of a **portfolio scope** on one date in one **reporting currency**, supported by confirmed holdings and cash or sufficient ledger evidence, plus the required prices and exchange rates.

**Actual valuation date**\
The date of the **complete dated valuation** being shown. For a selected **portfolio scope**, it may be earlier than the requested closing date.

**Reporting calendar**\
The timezone and civil dates used to set a portfolio review’s opening and closing boundaries.

**Market data revision**\
A published version of the reviewed prices, exchange rates, and calendar evidence used to value a **portfolio scope**.

**External cash flow**\
Principal entering or leaving the **portfolio scope**. A transfer crosses this boundary when only one side is in scope.

**Net investment gain**\
The change in portfolio value over a period after removing the effect of **external cash flows**, expressed as a money amount in the **reporting currency**.\
_Avoid_ — realized gain, return percentage.

**Time-weighted return (TWR)**\
The percentage return over a period, formed by compounding supported returns adjusted for **external cash flows**.

**Money-weighted return (MWR)**\
The annualized return based on the opening and closing values and the size and timing of **external cash flows** from the investor’s perspective.
