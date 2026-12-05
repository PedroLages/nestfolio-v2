# Friendly, trustworthy fintech design

For Nestfolio’s desktop daily review · 3 Dec 2026

**Make the result easy to read, then make it easy to check.** Show the closing value and the day’s investment gain with their date and account scope. Put the calculation one step away. When an account is behind, say which figures it affects and what the investor can do.

## Top Mobbin references

I reviewed 12 captures across web investing dashboards, mobile transaction details, and mobile account connections. The ranking reflects how directly each screen solves a Nestfolio design problem. The observations describe the captured screens. The trust effects are design hypotheses.

| Rank | Reference | What the screen does | How it could build trust in Nestfolio |
| --- | --- | --- | --- |
| 1 | Quicken · Investments | Places market value, total gain, and today’s change beside the selected account. An update timestamp and refresh control sit at the end of the same row. [View screen](https://mobbin.com/screens/ac605032-527c-4193-a824-44620a60c79c?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Give closing value, net investment gain, and change in balance their own labels. Put the reporting date and account scope where the investor reads the figures. |
| 2 | Public · Deposit detail | Uses a simple receipt layout with the amount, initiation time, estimated settlement date, explicit **Pending** status, and source and destination. [View screen](https://mobbin.com/screens/8b461aac-e685-4bf8-95fa-d12920464004?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Give the daily calculation a receipt with opening value, deposits or withdrawals, investment gain, and close. A dated activity row lets the investor trace the deposit. |
| 3 | Wealthfront · Linked accounts | Groups linked accounts under **Up to date**, shows recency on the institution row, and says that the investor needs to take no action. [View screen](https://mobbin.com/screens/8970f849-c032-4126-85a2-dd1906961593?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Use per-account status in plain language. For Nestfolio’s daily close, show the date through which activity is covered. Give an action when an account needs attention. |
| 4 | Copilot Money · Investments | Labels the return as an estimate, exposes the included-account count in chart settings, and shows the selected holding’s positions in a detail pane. [View screen](https://mobbin.com/screens/ef64320b-4044-4449-b3c7-c7864fd7fc51?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Keep the account count and result date in view. Carry both into the holding or evidence detail so the numbers refer to the same selection. |
| 5 | Revolut · Transfer tracking | Shows **Transfer in progress**, the current step, and an estimated time. Later steps remain visible, and the statement sits below the tracker. [View screen](https://mobbin.com/screens/b7a4d4f5-b5a7-4f95-a39e-84e7a258996c?utm_source=chatgpt&utm_medium=ai-assistant&utm_source_platform=mcp) | Show what is blocking a portfolio close and what resolves it. Use a coverage date and a concrete next step. Keep timing promises tied to evidence. |

## Three Nestfolio prototypes

1. **The daily brief** applies Quicken’s clear metric labels and Copilot’s visible scope. The headline pairs the close with the gain, while a short note explains how the deposit affected the balance. [PNG](daily-brief.png)
2. **The calculation receipt** applies Public’s dated receipt structure. An open detail pane reconciles the opening value, deposit, and gain to the closing value. The dashboard stays visible at the same date and account scope. [PNG](calculation-receipt.png)
3. **The partial close** applies Wealthfront’s account-specific status and Revolut’s clear next step. It shows which account has fallen behind, labels both current figures as covering one account, and gives the earlier complete result its own date. [PNG](partial-close.png)

## What to verify with investors

- On the daily brief, ask how much the investments earned and why the balance changed by more. The expected answers are €240 and a €1,000 deposit.
- In the calculation receipt, ask the investor to find the deposit and show how the closing value reconciles to €48,250.
- On the partial close, ask which account is behind, which account is included in today’s amounts, and when the €47,010 combined close applies.

All three prototypes use illustrative data. The partial-close example gives the supported Brokerage account €31,840 in closing value and €264 in gain. The €47,010 combined close belongs to 1 December. The concepts use Nestfolio’s own visual identity and take their interaction cues from the references above.
