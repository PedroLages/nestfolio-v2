# Nestfolio v2

The local app opens the read-only Today sample at the latest completed reporting day. To run it, use Node.js 24, npm, Docker and the Supabase CLI.

```sh
npm ci
npm run stack:start
npm run db:seed
npm run dev
```

Open the root URL printed by the dev server. The sample uses illustrative prices. A saved selection such as `/?day=2026-12-01&accounts=retirement` opens that account and day.

Run `npm run typecheck` and `npm test` for static and financial checks. Install the test browser with `npx playwright install chromium`, then run `npm run test:e2e` against the dedicated local stack. The browser suite builds and starts the app and reseeds the sample. Stop the local stack with `npm run stack:stop`.

## Design recovery

Commit `70982626862eea961592c175fc15bf5b51968b08` captures the 81 files in the Porcelain ledger canvas, including local edits, new boards, tools and metadata. To recover the canvas and its original sibling fixtures and assets into a separate directory, run the following from the repository root.

```sh
snapshot_dir=$(mktemp -d)
git archive 70982626862eea961592c175fc15bf5b51968b08 previews | tar -x -C "$snapshot_dir"
echo "$snapshot_dir"
```

The captured v4 tree is `cee2b45d67af9a24e3d3e862a010e6101a9c0be6`. The extracted v4 directory was compared recursively against the working canvas with identical results.

The portable ZIP in `backups/nestfolio-prototypes-with-holdings-revisions.zip` also includes the subsequent Holdings edits and sibling assets. All 112 entries passed the ZIP integrity check and file contents were compared with the source. Its SHA-256 is `5134526536221c9aab0aa3ca982c66ae5197a763dd41e31c9d5c5b561e43f6d6`. Extract into an empty directory with `unzip backups/nestfolio-prototypes-with-holdings-revisions.zip -d /path/to/recovery`.

The final canvas is also available in commit `30582b4`. Superseded style-guide files are in `backups/superseded-design-guides.zip`.

## Private pilot

Use `npm run invite -- investor@example.test "Pilot workspace"` against the local stack. Open Sign in and enter the code from the local Supabase test inbox. An empty workspace can add an account from Settings. For local broker testing set the server environment variable `NESTFOLIO_IBKR_CONFIG` to a private JSON file. The synthetic example in `e2e/broker.spec.ts` binds a workspace to an XML report and independently specified balances and dates. CSV imports accept Trading 212 activity headers and preview each row before posting. For a first synthetic EUR cash-only CSV close, run `node scripts/confirm-csv-close.ts /path/to/controls.json`. Supply the private workspace and account UUIDs, the independent opening and closing statements (each contains `day`, `readyAt` with timezone, and `cashEUR`), and the complete `sourceReferences` list. The operator command reconciles posted rows and commits the opening boundary and close in one transaction. See the worked input in `e2e/broker.spec.ts`. Unqualified activity or incomplete evidence stays visible as such.

## Cutover verification

| Workflow | Local evidence |
| --- | --- |
| Today and shared selection | 2 December closes at €77,928.40 with +€422.80 net investment gain and €1,000.00 external money in. Keyboard navigation, account filtering and mobile day selection run at 1440, 390 and 330 px in both themes. |
| Holdings, Activity and Accounts | Browser tests check evidence focus restoration, cross-page reconciliation and preserved day/scope. Financial tests exercise both sides of a transfer, missing FX, missing prices and stale activity. |
| Private access and Settings | Emailed codes are delivered through the local inbox. The suite exercises an empty workspace, profile edits, revoked membership and workspace isolation. |
| Classification and ingestion | Synthetic tests post an append-only classification, inspect a CSV receipt, re-upload it and reconcile a read-only Flex report. |
| Screen comparisons | The browser suite captures Today, Holdings, Activity, Accounts, Settings and sign-in in both themes at three widths. See the [light comparison](docs/design/verification/pilot-light.jpg) and [dark comparison](docs/design/verification/pilot-dark.jpg). The left column uses a local static rendering of the historical canvas. The right uses the running app with a synthetic private workspace. |

On 5 December 2026 a clean archive of retirement commit `f4b96b8` installed from the lockfile, started a fresh local stack, applied the migrations, seeded the sample and passed type checking. All 48 unit and parity tests and 39 Chromium tests passed against the production build. The two-source test independently reconciled €100 of synthetic broker cash and €70 in the synthetic CSV account, including a €50 deposit, to a €170 closing value and €0 gain. Restoring the final prototype ZIP reproduced all 105 source files byte for byte, including the two fixture links stored as portable files.

Real-account cutoff, final availability and live market-data qualification are separate launch checks. The local workflows use illustrative inputs.

[Cutover issue #33](https://github.com/PedroLages/nestfolio-v2/issues/33) and [pilot spec #15](https://github.com/PedroLages/nestfolio-v2/issues/15).
