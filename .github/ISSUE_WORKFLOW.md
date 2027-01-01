# Issue and pull request workflow

GitHub issues are the system of record for story scope, labels, assignees, milestones, and native relationships. The local MVP story outline remains at `docs/roadmap/MVP-Milestone.md` as the planning source until corresponding GitHub milestones and stories are created.

## Create a story

1. Confirm the story belongs to this repository and inspect its current milestones before choosing `--milestone`.
2. Ensure the required labels exist. On a newly created repository, run **Sync repository labels** first. The catalog is `labels.json` in [GemsForge/.github](https://github.com/GemsForge/.github); the sync also runs on every push to `staging` and `master` and weekly, so run it manually after a catalog change you need before the next merge (Actions → Sync repository labels → Run workflow, or `gh workflow run sync-labels.yml`). The story helper validates `docs(scope)` against the repository's own labels, so there is no local copy to keep in step.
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

- Branch names: `<type>/WIKI-<issue>-<short-description>`, for example `feat/WIKI-123-contextual-quiz`.
- PR base: the repository default branch (`staging` currently; `master` is the production release branch). The PR title must match its issue title and use `type(scope): WIKI-<issue> description`.
- Release PRs: `chore/WIKI-<issue>-release-<YYYY-MM-DD>` from `staging` into `master` (see `docs/reference/Cloudflare-Site-Lifecycle.md`). The GemsForge policy branch check allows only the default branch as a PR base unless the repository variable `ALLOWED_BASE_BRANCHES` is set, so it must list `staging,master` for release PRs to pass. Merge release PRs with a merge commit, not squash, so every `staging` commit reaches `master` unchanged and the next release PR shows only new work.
- Include `#123` in the PR body. GitHub closes the issue on merge only if the body uses a native closing phrase such as `Closes #123`.
- The issue remains the source of truth; the metadata workflow copies its labels, assignees, and milestone to the PR. An open or draft PR is `In review`; an approved review moves the issue and PR to `Approved`.
- Never close a story merely because a PR was opened. The Reviewer approves; the Builder then merges the story PR into `staging` once CI is green, without owner sign-off. Release PRs into `master` still need the owner.

## Metadata and lifecycle sync

`.github/workflows/sync-issue-metadata.yml` is a caller for the shared workflow in [GemsForge/.github](https://github.com/GemsForge/.github) (`@v1`). It handles issue/PR metadata, native parent/dependency relationships, lifecycle status, manual repair, and safe same-repository source-branch cleanup after merge. It is idempotent for existing relationships and refuses conflicting parents or invalid targets.

Project membership/status synchronization is optional. To enable it, add a positive integer repository variable `PROJECT_NUMBER` and an Actions secret `PROJECTS_TOKEN` with access to that user-owned Project. Without `PROJECT_NUMBER`, issue/PR metadata and relationships still synchronize, and Project actions are skipped. The Project must already have Status options named `Backlog`, `Ready`, `In progress`, `In review`, `Approved`, and `Done`; the workflow reports missing options rather than creating duplicates.

| Status | Set by |
| --- | --- |
| `Backlog` | Issue added to the Project |
| `Ready` | The Builder, once the story has a Plan |
| `In progress` | A `<type>/WIKI-<issue>-…` branch exists, or a related PR closed without merging |
| `In review` | An open or draft PR linked to the issue |
| `Approved` | An approved review (or a `QA-PP: Approved` comment review) on that PR; the Builder then merges it into `staging` |
| `Done` | The issue is closed, including by a merged PR with a closing phrase |

Every transition after `Ready` comes from GitHub events, so it works whether a person, Claude, or Codex does the work. Keep the Project's built-in automations consistent with this table: *Pull request linked to issue* → `In review`, *Pull request merged* → `Done`, *Item closed* → `Done`; leave *Code changes requested* off because it races the review transition. Only a PR merged into the default branch with a native closing phrase for its linked issue closes that issue. A merge to another branch or a plain `#123` mention does not close it.

The workflow needs `GITHUB_TOKEN` permissions for `issues: write`, `pull-requests: write`, and `contents: read`. Never commit token values. Repository branch protection must be configured separately to require the CI checks.

## Verification

```sh
node --test Scripts/commit-policy.test.mjs   # or: npm run policy:test
node --test Scripts/create-github-story.test.mjs
```

The **Policy script tests** workflow runs these on PRs that touch `Scripts/`. The shared workflows and their tests live in GemsForge/.github; change them there, not in this repository. The caller files here are managed copies and should not be edited. Live GitHub behavior still needs a repository, configured permissions/secrets, and workflow runs.
