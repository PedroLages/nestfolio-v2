# Issue tracker

Use the `gh` CLI with `--repo PedroLages/nestfolio-v2` for GitHub Issues operations. When a skill says to publish to the issue tracker, create a GitHub issue. When it asks for a ticket, read its body, labels, and comments.

- Create an issue with `gh issue create --title "…" --body-file <file>`.
- Read an issue with `gh issue view <number> --json number,title,body,labels,comments`.
- List issues with `gh issue list` and the relevant `--state` and `--label` filters.
- Apply labels with `gh issue edit <number> --add-label <label>`. Use the configured [triage labels](triage-labels.md).
- Use GitHub sub-issues and native issue dependencies to record parent and blocking relationships.

## Pull requests as a triage surface

**PRs as a request surface: no.**
