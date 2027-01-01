# Commit policy enforcement

New commit subjects and proposed squash-merge PR titles use:

```text
type(scope): WIKI-issue short imperative description
```

Approved types are `feat`, `fix`, `refactor`, `test`, `docs`, `chore`, and `ci`. Keep the type and scope lowercase, use this repository's project key and a positive issue number (`WIKI-123`), and start the description with a lowercase imperative word. Another repository's key fails, and the older `#123` form stopped passing on 2027-01-01 (`hashFormUntil`), as in the shared CI check. The validator checks syntax and type; it does not verify that the referenced issue exists.

`Scripts/commit-policy.json` contains the approved types, the project key and the full SHA of this repository’s imported-history baseline. Commits already in that baseline are grandfathered; new commits are checked. The policy does not rewrite commits.

## Local push protection

Install the repository-local pre-push hook once per clone:

```sh
node Scripts/install-git-hooks.mjs
```

It installs a self-contained policy snapshot in this repository’s Git hooks directory. It does not change global Git settings. It preserves and chains an existing active pre-push hook. The hook runs its own copy of `Scripts/commit-policy.mjs` and `Scripts/commit-policy.json`, so reinstall it (`npm run policy:install-hook`) whenever either of those files changes; other scripts do not affect it. Reinstalling is safe to repeat. The hook checks every new commit being pushed and blocks the push on invalid subjects.

## GitHub checks

The **Commit policy** workflow independently checks branch pushes and PR ranges, including the PR title proposed for a squash merge. It uses read-only permissions. A workflow can report a failure only after GitHub receives a push. To enforce it before merge, protect both the default branch (`staging`) and the production release branch (`master`), and require the `commits / Commit policy` status check on each in repository settings (reusable workflows report as `<caller job> / <job name>`; the bare name `Commit policy` never reports). Installing the workflow does not configure branch protection.

The **GemsForge policy** workflow (shared from GemsForge/.github) also checks that the PR title matches the linked issue and that the type label is present. The label catalog is `labels.json` in GemsForge/.github; run **Sync repository labels** after creating the GitHub repository and whenever the catalog changes.

## Validate locally

```sh
node --test Scripts/commit-policy.test.mjs
printf '%s\n' 'chore(ci): WIKI-123 enforce commit policy' | node Scripts/commit-policy.mjs subject
```

## History and merge commits

The current baseline is the project history before these CI policies were added. Only commits after it are validated. Standard Git merge commits with multiple parents are exempt from the single-issue subject format; ordinary commits and PR titles remain strict. Prefer a compliant PR title for squash merges. Never amend or rewrite pushed history just to satisfy this check without coordinating the change.
