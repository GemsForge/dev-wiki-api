# Reference: Cloudflare Worker site lifecycle

**Updated:** 2026-12-07. A reference card for the shared deploy lifecycle that client websites on Cloudflare Workers use. It was generalized from the tax client platform (GemsForge-LLC/tax-client-platform `docs/deployment/`). The full runbook lives in GemsForge/platform `standards/cloudflare-site-lifecycle.md`. This page is the short version, plus the gotchas.

## Where things live

| Piece | Repository | Path |
| --- | --- | --- |
| Reusable workflows | GemsForge/.github (`@v1`) | `.github/workflows/node-checks.yml`, `cloudflare-worker-deploy.yml`, `cloudflare-smoke.yml` |
| Shared scripts | GemsForge/.github | `scripts/cloudflare/render-wrangler.mjs`, `smoke.mjs` (+ tests) |
| Caller files a site installs | GemsForge/.github | `templates/cloudflare-site/` via `scripts/install-callers.sh --cloudflare-site <checkout>` |
| Runbook (per-client setup, first deploy, rollback) | GemsForge/platform | `standards/cloudflare-site-lifecycle.md` |
| Starter-kit pointer | GemsForge/repo-template | README step 6 |

PRs: GemsForge/.github#5, GemsForge/platform#17, GemsForge/repo-template#5 (opened 2026-12-07).

## The flow

```mermaid
flowchart LR
  F["type/N-… branch"] -- "PR + Site checks" --> S["staging"]
  S -- "push → Deploy staging" --> SS["Staging site"]
  S -- "release PR (chore/WIKI-N-release-…)" --> M["master"]
  M -- "push → Deploy production (two gates)" --> P["Live site"]
```

Every deploy: confirm settings → install → tests and checks → render temporary Wrangler config → D1 migrations → deploy (Wrangler 4) → smoke check. It stops at the first failure.

## Settings at a glance

- **Repository variables (gates):** `CF_STAGING_DEPLOY_ENABLED`, `CF_PRODUCTION_DEPLOY_ENABLED`, `CF_PRODUCTION_ASSETS_READY`.
- **Per environment, secrets:** `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit + D1: Edit, one account), `CLOUDFLARE_ACCOUNT_ID`, `CF_D1_DATABASE_ID`, optional `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` (Access service token for the smoke check, when the site is behind Cloudflare Access).
- **Per environment, variables:** `CF_WORKER_NAME`, `SITE_HOST`, `CF_D1_DATABASE_NAME`, optional `CF_R2_BUCKET_NAME`, `CF_R2_BINDING`, `SMOKE_FORBIDDEN_TEXT`.
- One client = two environments (`staging`/`production`, or `<client>-staging`/`<client>-production`).

## Gotchas

- **A job's `if:` cannot see environment variables.** It is evaluated before the job enters its environment, so deploy gates must be repository variables.
- **Environment secrets in reusable workflows:** only the job that declares `environment:` can read them, and that job is in the shared workflow. Callers pass `secrets: inherit`.
- **Shared scripts are checked out after the tests.** A `.gemsforge-shared/` folder in the workspace could otherwise be picked up by the caller's test runner.
- **`keep_vars: true`, no routes, `workers_dev: false`:** the rendered config never overwrites dashboard variables, encrypted secrets, routes or custom domains.
- **D1 migrations are not undone by a Worker rollback.** Write additive migrations and fix forward.
- **If only the smoke step fails, the new version is already live.** Check the site and roll back in Cloudflare → Deployments.
- **actionlint:** it needs a git work tree to find workflows, and 1.7.7 does not know `github.job_workflow_sha` (CI ignores that one message). To lint callers that point at `GemsForge/.github/...@v1`, rewrite the reference to a local `./.github/workflows/...` path so their inputs are checked.
