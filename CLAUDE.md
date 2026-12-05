# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Start with [AGENTS.md](AGENTS.md): its rules apply here too (glossary terms, reading the spec, issue tracker, triage labels).

## Where the project is

Nestfolio v2 has a React Router app (`app/`) on local Supabase that shows the read-only sample's Today (`/sample/today`), the financial core in `app/domain/`, and static previews. The repository also holds:

- `GLOSSARY.md` — the domain language. Use these terms in code, tests, docs and issues (e.g. **ledger event**, **portfolio scope**, **external cash flow**, **net investment gain**, **partial subtotal**), and respect the _Avoid_ notes.
- `docs/design/spec.md` — the product spec. The **Daily portfolio pilot** and its **Daily pilot acceptance** criteria define the first release; month-end review is secondary. Read it before planning or verifying any user-facing or financial behaviour, and follow its "required research before implementation" section.
- `docs/adr/` — accepted decisions. If a proposal contradicts one, name the ADR and say which decision it reopens.
- `docs/backlog.md` — ordered pilot work (research done; next: qualify the two pilot accounts, qualify market data, prove one daily review).
- `docs/research/` — evidence behind the decisions, notably `financial-data-comparison.md` (what to reuse from the original Nestfolio, which lives outside this repo at `/Volumes/SSD/Dev/Desktop Apps/Nestfolio`).
- `docs/design/` — style guide (`style-guide/`), `component-css.md` (tokens, spacing, sizing rules that override the style-guide export), `product-direction.md`, and mockup PNGs.
- `previews/` — static, fixture-driven prototypes of the dashboard and daily review.

## Planned architecture (from the ADRs)

One deployable TypeScript app: React Router Framework Mode on Node.js 24 LTS, Supabase (PostgreSQL + invite-only passwordless email sign-in; local Supabase and its test inbox for development; Frankfurt region). Loaders/actions validate requests and call server workflows; workflows load authorized evidence, call the financial core, and pass results to React. The financial core must stay independent of UI, storage and runtime so the dashboard and CSV export share one calculation result. Ownership is checked in the app and again by row-level security with workspace-scoped constraints. Import posting, linked transfers and corrections run in database transactions. Ledger events keep **source event identity** across imports and corrections create **ledger revisions** (ADR 0002). Closed market sessions use the eligible prior close; expected missing quotes are marked unavailable (ADR 0003). Reuse the original Nestfolio's decimal arithmetic and parity fixtures rather than floats.

Financial rules that are easy to get wrong:
- Daily gain = closing value − opening value − net external cash flow, for the same portfolio scope. A transfer is internal when both accounts are in scope and external when only one is. Withhold gain when the flow evidence is missing.
- Value and gain are evaluated separately; with incomplete evidence show the supported amount with its coverage (e.g. "−€200 across 1 of 2 accounts") and name the account and missing input. Reporting day boundaries use Europe/Amsterdam; reporting currency is EUR.

## The app

```sh
npm run stack:start   # this worktree's local Supabase (own ports and Docker project), writes .env.local
npm run db:reset      # reapply supabase/migrations and seed the read-only sample
npm run dev           # app on 127.0.0.1:$PORT from .env.local (npm run build && npm start for production)
npm test              # unit tests: financial core, formatting, tokens, previews
npm run test:e2e      # Playwright against the built app and this worktree's stack (reseeds the sample)
npm run typecheck
npm run stack:stop
```

- `app/domain/` — the financial core: pure, no UI, storage or runtime dependencies (ADR 0001). `daily-result.ts` (`scopedDailyResult`), `reporting-day.ts` (Europe/Amsterdam days, latest completed day), `format.ts` (display rounding, run on the server).
- `app/server/` — workflows (`review.server.ts`) and database access (`db.server.ts`: every request-scoped read runs in `withReader`, which switches to the `anon`/`authenticated` role so row-level security applies).
- `app/routes/` — thin route modules: loader validates the selection, calls a workflow, builds a view model (`app/features/<page>/*-view.server.ts`) of finished strings; components render only those strings.
- `app/sample/` — the read-only sample built from `app/sample/portfolio-inputs.json` (`portfolio.ts`, `scenarios.ts`); `scripts/seed.ts` writes it. Clock override for dev: `NESTFOLIO_NOW=<ISO instant>`.
- Several worktrees can run stacks at once: `scripts/stack.ts` gives each a slot (`.stack/slot`, or `NESTFOLIO_STACK_SLOT=0–49`) with ports `56000 + 20 × slot + offset` and project id `nestfolio-v2-s<slot>`.

## Previews and their checks

Fixture numbers are in integer cents. Run `npm test` for the decimal and preview fixture tests. To run individual fixture suites:

```sh
node --test tests/parity/daily-review/fixtures.test.cjs
node --test tests/parity/dark-ledger/fixtures.test.mjs
node --test --test-name-pattern "transfer boundary" tests/parity/daily-review/fixtures.test.cjs   # one test
```

Serve plain-HTML previews from the repo root: `python3 -m http.server 4173 --bind 127.0.0.1`, then open e.g. `/previews/dark-ledger/` or `/previews/dashboard/`.

`previews/daily-review-v4/` is the current design ("Porcelain ledger"), a snapshot of a Claude Design canvas. Its `*.dc.html` files only render inside the canvas runtime, not in a browser. All its figures come from `previews/daily-review/fixtures.js`. Light boards are the source; dark values come from `tools/todark.py` (and `tools/themeify.py` for the runtime theme switch). `tools/contrast.py` checks WCAG AA pairs. `tools/run*.js FILE [stateJSON…]` execute a board's script headlessly and report unresolved template holes (`runauth.js` exits non-zero on any). See its README for palette and interaction decisions.

## Design tokens

`app/styles/tokens.ts` is the single source of the v4 colour, type and spacing tokens (light and dark). `npm run tokens` regenerates `app/styles/tokens.css`, which the app imports globally; `npm test` fails if the CSS drifts, if a token stops reproducing the captured Today palette in `app/styles/v4-reference.json`, or if a contrast pair in `contrastPairs` misses WCAG AA (text) or 3:1 (marks). Conventions and colour roles: `docs/design/component-css.md`.

## Tooling notes

- `graft/` is a gitignored, regenerable repo map (`graft build`); `.ignore` re-admits it to ripgrep. Grep it or use `graft ask "<task>"` to locate code once source exists.
- Issues live in GitHub `PedroLages/nestfolio-v2`; PRs are not a request surface. The only configured triage label is `ready-for-agent`.
