# Nestfolio v2

Nestfolio tracks what an investor owns, how it has changed, and what the available evidence supports about its value and performance.

## Language

### Accounts and activity

**Account**\
One underlying financial account with its own holdings, cash balances by currency, and activity history.\
_Avoid_ — portfolio, when referring to one underlying account.

**Portfolio scope**\
The set of **accounts** selected for a calculation or view. It determines which holdings and cash are included and which flows cross the portfolio boundary.

**Ledger event**\
A dated financial event such as a deposit, trade, dividend, fee, transfer, or currency conversion.\
_Avoid_ — trade, when referring to financial activity in general.

**Canonical instrument**\
The asset identity used for holdings and activity, tied to a specific quote context. Tickers and imported aliases help identify it.\
_Avoid_ — ticker, as a synonym for instrument identity.

**Opening boundary**\
The end-of-day starting point for an **account**'s ledger history, with confirmed holdings and cash. It can establish owned quantities when acquisition costs are unknown.

### Value and performance

**Reporting currency**\
The currency used to express calculated portfolio values and results. The underlying activity retains its original amounts and currencies.

**Complete dated valuation**\
The value of a **portfolio scope** on one date in one **reporting currency**, supported by the required holdings, cash, activity, prices, and exchange rates.

**External cash flow**\
Principal entering or leaving the **portfolio scope**. A transfer crosses this boundary when only one side is in scope.

**Net investment gain**\
The change in portfolio value over a period after removing the effect of **external cash flows**, expressed as a money amount in the **reporting currency**.\
_Avoid_ — realized gain, return percentage.

**Time-weighted return (TWR)**\
The percentage return over a period, formed by compounding supported returns adjusted for **external cash flows**.

**Money-weighted return (MWR)**\
The annualized return based on the opening and closing values and the size and timing of **external cash flows** from the investor’s perspective.
