# Design verification

Each in-scope page must match its Daily Review v4 board in layout, copy, reading order and interaction
(spec, "Pilot design and pages"; issue #34). Sign-off is by eye against a checklist, not by pixel diff.

| Folder | What it holds | How it is made |
|---|---|---|
| `boards/` | The fixed reference: each in-scope board in light and dark, at the widths it is drawn at | `node scripts/capture-boards.ts <dc-runtime.js>` |
| `app/` | The matching app pages, same file names | `npx playwright test e2e/screens.spec.ts` |
| `checklists/` | One checklist per board: sections, copy and interactions to tick off | by hand, from `checklists/TEMPLATE.md` |

File names are `<board>-<width>-<theme>.jpg`, so `boards/holdings-1440-dark.jpg` pairs with
`app/holdings-1440-dark.jpg`.

## Where the board captures come from

- Source: the 17:02 revision of 5 Dec 2026, kept in `backups/previews/daily-review-v4/` (from
  `backups/nestfolio-prototypes-with-holdings-revisions.zip`). `boards/sources.json` records the SHA-256 of
  every board file used.
- On 5 Dec 2026 the live canvas artifact "Nestfolio — Daily Review redesign" was at version `1796486485-7dd4`.
  Every in-scope board file there (Main, Phone, ContributionField, Holdings, Activity, Accounts,
  PhoneConfirm, Settings, SignIn, SignInCard, AccountMenu, SampleBanner) has the same SHA-256 as the 17:02
  snapshot, so the canvas had not moved past it for these boards. Only `AllocationLab` was new, and it is
  not in scope.
- The `.dc.html` boards need the canvas runtime. It is not in the repository: read
  `artifact-type/dc-runtime.js` from that artifact and pass its path to the capture script, which serves it as
  `support.js` together with the boards and the five holding logos.
- The phone boards (`today-phone`, `confirm-deposit`, `sign-in-phone-*`) are 390 × 844 frames that scroll
  inside, so their capture shows the first screen. `today-390-*` is the fluid Today board at phone width
  and shows the whole page.

## Which app page pairs with which board

| Board | App page | Widths |
|---|---|---|
| `today` | `/today?day=2026-12-02` (signed in, `portfolio` scenario) | 1440 |
| `today-phone` | the same page | 390 |
| `contribution-field` | the "What moved" section of Today | 1280 |
| `holdings`, `activity`, `accounts` | `/holdings`, `/activity`, `/accounts` on 2 Dec | 1440, 390 |
| `settings` | `/settings` | 1440, 390 |
| `confirm-deposit` | `/activity/<event>/classify` (`unclassified` scenario) | 390 |
| `sign-in`, `sign-in-phone-*` | `/sign-in` and its emailed-code states | 1440, 390 |
| `account-menu` | the header's account menu, open | 360 |
| `sample-today`, `sample-banner` | `/sample/today?day=2026-12-02` | 1440, 390 |
