# Issue tracker

Use the `gh` CLI with `--repo PedroLages/nestfolio-v2` for GitHub Issues operations. When a skill says to publish to the issue tracker, create a GitHub issue. When it asks for a ticket, read its body, labels, and comments.

- Create an issue with `gh issue create --title "…" --body-file <file>`.
- Read an issue with `gh issue view <number> --json number,title,body,labels,comments`.
- List issues with `gh issue list` and the relevant `--state` and `--label` filters.
- Comment with `gh issue comment <number> --body-file <file>`.
- Apply or remove labels with `gh issue edit <number> --add-label <label>` / `--remove-label <label>`. Use the configured [triage labels](triage-labels.md).
- Close with `gh issue close <number> --comment "…"`.
- Use GitHub sub-issues and native issue dependencies to record parent and blocking relationships.

Where `gh issue` is unavailable, the same operations work through `gh api repos/PedroLages/nestfolio-v2/issues…`.

## Pull requests as a triage surface

**PRs as a request surface: no.**

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: one issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue, labelled `wayfinder:<type>` (`research`, `prototype`, `grilling` or `task`). Once claimed, it is assigned to the driving dev.
- **Blocking**: native issue dependencies. Add an edge with `gh api --method POST repos/PedroLages/nestfolio-v2/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric database id (`gh api repos/PedroLages/nestfolio-v2/issues/<n> --jq .id`). A ticket is unblocked when every blocker is closed.
- **Frontier**: the map's open, unassigned children with no open blocker; first in map order wins.
- **Claim**: `gh issue edit <n> --add-assignee @me`, the session's first write.
- **Resolve**: comment the answer, close the issue, then add a gist and link to the map's Decisions-so-far.
