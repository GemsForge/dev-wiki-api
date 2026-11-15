# Issue and pull request workflow

GitHub issues are the system of record for story scope, labels, assignees, milestones, and native relationships. The local MVP story outline remains at `docs/roadmap/MVP-Milestone.md` as the planning source until corresponding GitHub milestones and stories are created.

## Create a story

1. Confirm the story belongs to this repository and inspect its current milestones before choosing `--milestone`.
2. Ensure the required labels exist. On a newly created repository, run **Sync repository labels** first; its catalog is `.github/labels.json`.
3. Create the issue with the helper so it receives the assigned issue number, inferred type/scope labels, and an idempotent metadata workflow dispatch:

```sh
node Scripts/create-github-story.mjs \
  --repo OWNER/dev-wiki-api \
  --title "feat(learning): add contextual quiz" \
  --body "## Story\nAs a learner, ...\n\n## Outcome\n...\n\n## Acceptance criteria\n- [ ] ...\n\n## Verification\n- [ ] ...\n\n## Delivery checks\n- [ ] ...\n\n## Relationships\n- Parent: none\n- Blocked by: none\n- Blocking: none" \
  --milestone 1
```

Omit `--milestone` when there is no matching GitHub milestone. Use `--parent-issue`, `--blocked-by`, and `--blocking` only for actual native relationships. If the issue is created but workflow dispatch fails, the helper reports its URL and exits non-zero; dispatch the workflow for that existing issue rather than creating a duplicate.

## Branches and pull requests

- Branch names: `<type>/<issue-number>-<short-description>`, for example `feat/123-contextual-quiz`.
- PR base: the repository default branch (`master` currently). The PR title must match its issue title and use `type(scope): #issue description`.
- Include `#123` in the PR body. GitHub closes the issue on merge only if the body uses a native closing phrase such as `Closes #123`.
- The issue remains the source of truth; the metadata workflow copies its labels, assignees, and milestone to the PR. An open or draft PR is `QA`; an approved review moves the issue and PR to `In review`.
- Never close a story merely because a PR was opened. QA and the human merge decision remain separate.

## Metadata and lifecycle sync

`.github/workflows/sync-issue-metadata.yml` handles issue/PR metadata, native parent/dependency relationships, lifecycle status, manual repair, and safe same-repository source-branch cleanup after merge. It is idempotent for existing relationships and refuses conflicting parents or invalid targets.

Project membership/status synchronization is optional because this repository has no selected Project configured. To enable it, add a positive integer repository variable `PROJECT_NUMBER` and an Actions secret `PROJECTS_TOKEN` with access to that user-owned Project. Without `PROJECT_NUMBER`, issue/PR metadata and relationships still synchronize, and Project actions are skipped. The Project must already have Status options named `Backlog`, `In progress`, `QA`, `In review`, `Merged`, and `Done`; the workflow reports missing options rather than creating duplicates. Only a PR merged into the default branch with a native closing phrase for its linked issue closes that issue. A merge to another branch or a plain `#123` mention does not close it.

The workflow needs `GITHUB_TOKEN` permissions for `issues: write`, `pull-requests: write`, and `contents: read`. Never commit token values. Repository branch protection must be configured separately to require the CI checks.

## Verification

```sh
node --test Scripts/commit-policy.test.mjs
node --test Scripts/create-github-story.test.mjs
node --test .github/tests/sync-issue-workflow.test.cjs
```

The metadata test executes the workflow's inline JavaScript with mocked GitHub APIs and no credentials/network. Live GitHub behavior still needs a repository, configured permissions/secrets, and workflow runs.
