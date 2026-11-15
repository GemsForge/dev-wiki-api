# GitHub Project board automation

How to make a user-owned GitHub Project (v2) board update itself from repository activity, and the pitfalls that cost time the first time round.

**Applies to:** any GemsForge repository that copies `.github/workflows/sync-issue-metadata.yml`.
**Reference board:** Dev Wiki, Project #13.

## Why a token is needed

| Credential | Can write a **user-owned** Project? |
| --- | --- |
| `GITHUB_TOKEN` (built into Actions) | No — it is scoped to the repository only. |
| GitHub App installation token | No — Apps can write org-owned Projects only. |
| Fine-grained personal access token | Not reliably for user-owned Projects. |
| **Classic personal access token** with `project` + `repo` | **Yes** — use this. |

The workflow reads it from the `PROJECTS_TOKEN` Actions secret. Without both `PROJECTS_TOKEN` and the `PROJECT_NUMBER` variable, the workflow **skips the board and still reports success**, so a green run does not prove the board is wired.

## Status model

Every transition after `Ready` comes from a GitHub event, so it works whether a person, Claude, Codex, or the GitHub web UI does the work.

| Status | Set by |
| --- | --- |
| `Backlog` | Issue added to the Project |
| `Ready` | A person, once the story is refined |
| `In progress` | A `<type>/<issue>-…` branch exists, or a related PR closed unmerged |
| `In review` | An open or draft PR linked to the issue |
| `Approved` | An approved review; a human still decides the merge |
| `Done` | The issue is closed — including by a merged PR with `Closes #N` |

There is deliberately **no `Merged` status**. A merged PR with a closing phrase closes the story; a separate `Merged` column only strands finished work outside `Done` until someone moves it by hand.

Option names must match exactly. The workflow fails on a missing option rather than inventing one.

## Built-in Project automations

Board → **⋯** → **Workflows**. Keep them consistent with the table above so the board stays mostly correct even if the token expires.

| Built-in workflow | Value | State |
| --- | --- | --- |
| Item added to project | Backlog | On |
| Pull request linked to issue | In review | On |
| Pull request merged | Done | On |
| Item closed | Done | On |
| Item reopened | In progress | On |
| Code changes requested | — | **Off** (races the review transition) |
| Auto-close issue | — | Off |

A built-in automation that sets a *different* status from the workflow for the same event makes cards flip unpredictably. Either match the values or turn it off.

## Set up a repository

1. **Create the token** at github.com/settings/tokens → *Tokens (classic)*. Scopes: `project`, `repo` (add `workflow` only if needed). Prefer 90 days or longer, and note the expiry date.

2. **Verify the token before saving it.** Copy it, then in a real terminal:

   ```sh
   GH_TOKEN=$(pbpaste | tr -d '[:space:]') gh api user --jq .login
   ```

   It must print your login. `Bad credentials` means the clipboard holds the wrong value.

3. **Save it to every repository** that syncs a board (reads the clipboard; nothing is echoed):

   ```sh
   for r in dev-wiki-api cs-notion-automations professional-portfolio aura-logbook-api GemsForgeAPI; do
     pbpaste | tr -d '[:space:]' | gh secret set PROJECTS_TOKEN --repo GemsForge/$r
   done
   ```

   Copy something else afterwards so the token does not linger on the clipboard.

4. **Point the repository at its board:**

   ```sh
   gh project list --owner @me              # find the number
   gh variable set PROJECT_NUMBER --body 13 --repo GemsForge/<repo>
   ```

5. **Copy the workflow** `.github/workflows/sync-issue-metadata.yml` (and its test) into the repository.

6. **Create the Status options** listed above and **set the built-in automations** to match.

7. **Verify** with a real item:

   ```sh
   gh workflow run sync-issue-metadata.yml -f pr_number=<merged PR>
   gh run list --workflow sync-issue-metadata.yml -L 1
   gh project item-list <number> --owner @me --format json \
     --jq '.items[] | "\(.content.number) \(.status)"'
   ```

   Read the run's annotations: a `401 Bad credentials` or "could not see Project" error means the token is wrong.

## Pitfalls

| Symptom | Cause | Fix |
| --- | --- | --- |
| Runs are green but the board never moves | `PROJECT_NUMBER` unset; the board step is skipped | Set the variable, then read the run annotations |
| `401 Bad credentials` | Wrong or truncated value saved as the secret | Verify with step 2, then re-save. A classic token is 40 characters starting `ghp_` |
| Pasting into `gh secret set` does nothing | Command was run from the Claude chat `!` box, which cannot take interactive input | Run it in a terminal tab, or use the `pbpaste` pipe |
| Board page returns 404 in a browser | Private Project and the browser is not signed in | Sign in first; private resources 404 rather than ask for login |
| Card stuck in `Merged`/`QA` after merge | A built-in automation and the workflow set different statuses | Align or disable the built-in automation |
| A built-in automation shows a blank value | Its Status option was deleted | Edit it, pick a current option, **Save and turn on** |
| Renaming/reordering statuses wiped card values | Options were replaced without their IDs | When calling `updateProjectV2Field`, include each existing option's `id` |
| Built-in automations cannot be scripted | GitHub's API exposes only their names and on/off state | Change them in the web UI |
| `Require type-compatible story label` fails on a new PR | The check ran before the sync copied labels from the issue | Re-run the failed check |
| Merged branches are not deleted | The workflow has `contents: read` only | Delete from the PR page, or grant `contents: write` |
| Board drifts after the expiry date | `PROJECTS_TOKEN` expired | Renew the token and repeat step 3 for every repository |

## Useful queries

```sh
# Status options with IDs (needed to rename or reorder safely)
gh project field-list <number> --owner @me --format json \
  --jq '.fields[] | select(.name=="Status")'

# Built-in automation on/off state
gh api graphql -f query='query{node(id:"<project node id>"){... on ProjectV2{workflows(first:20){nodes{name enabled}}}}}' \
  --jq '.data.node.workflows.nodes[] | "\(.enabled) \(.name)"'
```

API reference: [Using the API to manage Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/automating-your-project/using-the-api-to-manage-projects).
