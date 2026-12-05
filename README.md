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

## Cutover verification

| Workflow | Result |
| --- | --- |
| Open Today from the normal entry on desktop and phone | The 2 December sample shows €77,928.40 closing value and +€422.80 net investment gain at 1440, 390 and 330 px in both themes. The €1,000 deposit appears as money in. |
| Combined and single-account transfers | Financial regression tests cover both scopes. Today also explains the combined 1 December transfer in the browser. |
| Holdings, Activity, Accounts, scoped Settings, evidence navigation and phone controls | Awaiting the corresponding pilot feature tickets. |
| Private emailed-code access, workspace isolation, classification and ingestion | Awaiting the corresponding pilot feature tickets. |
| Visual comparison of all agreed screens and prototype retirement | Pending the remaining workflows. |

[Cutover issue #33](https://github.com/PedroLages/nestfolio-v2/issues/33) tracks retirement. [Pilot spec #15](https://github.com/PedroLages/nestfolio-v2/issues/15) defines the individual feature tickets.
