# dev-wiki-api agent guidance

This repository is the source of truth for the interactive stack-aware developer wiki. It contains a React/TypeScript/Redux web app and an ASP.NET Core API using Dapper and SQLite. Keep React Native and hosted PostgreSQL work out of scope unless a story requests them.

## GitHub delivery rules

- `staging` is the current default and PR base branch; `master` is the production release branch. Use `<type>/<issue-number>-<short-description>` branches.
- Before creating a story, inspect this repository’s milestones and use `Scripts/create-github-story.mjs`; follow `.github/ISSUE_WORKFLOW.md` and do not invent milestone numbers or relationships.
- Before committing, follow `docs/Commit-Policy.md`. Subjects use `type(scope): #issue imperative description`; run `node Scripts/commit-policy.mjs subject` and the focused tests.
- Keep the PR title equal to the numbered issue title and include the issue reference in the body. The label policy requires the matching type label.
- Preserve unrelated local changes. Do not force-push, rewrite history, merge, or change repository settings without explicit authorization.
- The issue/PR sync workflow handles labels, assignees, milestones, native relationships, and lifecycle. Project membership/status is skipped until `PROJECT_NUMBER` and `PROJECTS_TOKEN` are configured.

## Project architecture

- Keep UI responsibilities feature-oriented: views compose, Redux owns durable cross-feature workflow state, and data access belongs at explicit API boundaries.
- Keep curated wiki/learning content in the API boundary and preserve reusable content contracts for a future React Native client.
- Run focused validation appropriate to the change. See the root README for local app commands and `.github/ISSUE_WORKFLOW.md` for CI/story checks.
