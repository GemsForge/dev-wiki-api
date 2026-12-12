# Dev Wiki API

An interactive, stack-aware developer wiki: choose what you are building, explore a project map shaped around your tools, and learn through practical guides, contextual quizzes, and coding exercises.

This repository contains the first web-first vertical slice for a C#/.NET API. The content and API are designed so a React Native client can be added later.

## Wireframes

### Stack-aware wiki

![Wireframe showing stack setup, a tailored project map, and a learning guide](docs/wireframes/stack-aware-wiki.svg)

### Contextual learning hub

![Wireframe showing a lesson, contextual quiz, and guided practice session](docs/wireframes/contextual-learning-hub.svg)

## Current vertical slice

- Stack and project setup for Web app, API, and Mobile app contexts.
- Project map for a .NET API, including the entry point, endpoints, data models, DTOs, data access, and testing.
- A curated `Program.cs` lesson delivered by the .NET API.
- A cross-project startup lesson with zsh shortcuts, labels, port checks, and guided practice.
- Stack catalog and curated Swift API entry-point lesson with quiz and practice exercise.
- A code-contextual quiz with answer feedback.
- A guided exercise with starter code, an optional hint, and a reflection step.
- Dapper and SQLite persistence for curated topic content.
- Versioned JSON concept documents, with shared explanations and stack-tagged examples.
- A concept catalog and reader that can be browsed without choosing a stack.

All six project concepts have stack-neutral overviews. Code examples are available for the entry-point concept in C#/.NET and Swift/Vapor; more stack examples and activities can be added without duplicating the shared concept. PostgreSQL persistence and the React Native app are follow-up work, not included in this first slice.

## Architecture

```text
apps/web/                 React + TypeScript + Redux Toolkit
services/api/             ASP.NET Core minimal API + Dapper + SQLite
docs/wireframes/          Product wireframes (SVG images)
docs/roadmap/MVP-Milestone.md  MVP goal and story acceptance criteria
```

The web app owns screen navigation and interaction state. The API owns curated learning content and reads it through a Dapper repository. SQLite is created and seeded locally on the first API start.

## Prerequisites

- Node.js 20.19+ or 22.12+
- npm 10+
- .NET SDK 9

## Run locally

From the repository root, start the API:

```sh
dotnet run --project services/api/DevWiki.Api.csproj
```

The API listens on `http://localhost:5110` and creates `services/api/.data/dev-wiki.db` automatically.

In another terminal, install frontend dependencies and start the web app:

```sh
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5174`). The browser app requests learning content from the local API. Override that address with `VITE_API_URL` if needed.

## Cloudflare E2E preview

For a shared fit review, a separate Cloudflare Pages project can host the static UI at `dev-wiki-fit.pages.dev` while the API and seeded SQLite database stay on the developer's machine. Cloudflare Access restricts that fit hostname to approved reviewers. Same-origin `/api/*` requests pass through a Pages Function that holds the API Tunnel service token server-side. The API stays bound to loopback, and the Tunnel connects without router port forwarding.

See [Cloudflare fit setup: hosted DevWiki UI, local API](docs/cloudflare-local-api.md) for Pages, fit-only Access, Tunnel setup, verification, teardown, CORS behavior, data location, and limits. No API production deployment or production data migration is part of this test path.

## Staging and production deploys

Merges deploy the web app as a Cloudflare Worker that serves the build and proxies `/api/*` through the same Access-token function as the fit site (`worker/index.ts`, template config `wrangler.worker.jsonc`). The workflows are the shared GemsForge site lifecycle (see `docs/reference/Cloudflare-Site-Lifecycle.md`); tests and the build run before anything in Cloudflare changes.

| Branch | Workflow | GitHub environment | Worker | Host |
| --- | --- | --- | --- | --- |
| `staging` | `deploy-staging.yml` | `staging` | `dev-wiki-staging` | `dev-wiki-staging.gemsforge.com` |
| `master` | `deploy-production.yml` | `production` | `dev-wiki-api` | `dev-wiki.gemsforge.com` |

Setup, once per environment:

- GitHub environment secrets `CLOUDFLARE_API_TOKEN` (Workers Scripts: Edit, this account only) and `CLOUDFLARE_ACCOUNT_ID`; variables `CF_WORKER_NAME` and `SITE_HOST` from the table.
- GitHub environment secrets `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET`: an Access service token the post-deploy smoke check uses to get past Access. The token must be included in a Service Auth policy on that environment's Access application.
- On the Worker in Cloudflare: variable `API_TUNNEL_URL` and secrets `ACCESS_SERVICE_TOKEN_CLIENT_ID` / `ACCESS_SERVICE_TOKEN_CLIENT_SECRET` (deploys keep dashboard values), plus the custom domain from the table.
- Repository variables turn deploys on: `CF_STAGING_DEPLOY_ENABLED=true`, then `CF_PRODUCTION_DEPLOY_ENABLED=true` and `CF_PRODUCTION_ASSETS_READY=true`.

Both hosts are behind Cloudflare Access, like the fit site: Access applications `dev-wiki (production)` and `dev-wiki (staging)` allow the same reviewer emails. The smoke check signs in with the service token, and also confirms that `/` still refuses an anonymous visitor.

Roll back in Cloudflare → Workers → the Worker → Deployments.

## Theme

The Dev Wiki uses the five GemsForge site themes (Forest, Ocean, Sunset, Amethyst and Midnight), each in light and dark.
- **Theme:** follows the one the owner picks in GemsForge Studio → Settings. The Dev Wiki reads it from the portfolio's public, read-only `GET /api/public/site-theme`. Set `VITE_SITE_THEME_URL` to point somewhere else. If the portfolio can't be reached, the Dev Wiki keeps the last theme it read, or Forest.
- **Light or dark:** follows the device until a visitor picks Light or Dark.
- **Colours:** `apps/web/src/site-themes.css` and `features/theme/siteThemes.ts` are generated from the portfolio's `lib/site-theme.ts`. Don't edit them by hand. Run `node --experimental-strip-types Scripts/sync-site-themes.mjs <path-to-professional-portfolio>` after the portfolio palette changes.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | API health check |
| GET | `/api/v1/stacks` | Supported stack catalog |
| GET | `/api/v1/topics?stack=csharp-dotnet` | Topic summaries, optionally filtered by stack |
| GET | `/api/v1/topics/{slug}` | Full lesson, quiz, and practice content |
| GET | `/api/v1/concepts` | Stack-neutral concept catalog and example availability |
| GET | `/api/v1/concepts/{id}` | Versioned concept document with stack-specific examples |

## Focused tests

- Run `npm test` for the web application.
- Run `dotnet test services/api.tests/DevWiki.Api.Tests.csproj` for concept persistence and schema handling.
- Run `npm run setup:verify` to start the API against a fresh temporary SQLite database and check its health, seeded topics, and seeded concepts. The temporary database is removed afterward.

## Roadmap

The initial MVP milestone and implementation stories are documented in [docs/roadmap/MVP-Milestone.md](docs/roadmap/MVP-Milestone.md). They are tracked on GitHub in the [MVP: Stack-aware developer wiki](https://github.com/GemsForge/dev-wiki-api/milestone/1) milestone as issues #1 and #3–#7.

## Contribution and CI policies

- [Commit policy](docs/Commit-Policy.md) defines issue-linked commit subjects and the local pre-push hook.
- [Issue and PR workflow](.github/ISSUE_WORKFLOW.md) documents story creation, required labels, branch naming, and metadata synchronization.
- Run `npm run policy:test` for the policy, story-helper, and metadata-workflow tests. Run `npm run policy:install-hook` to install the local pre-push hook, and rerun it after `Scripts/commit-policy.mjs` or `Scripts/commit-policy.json` changes.
- GitHub Actions includes commit-title/history checks, PR title and type-label checks, branch policy, label catalog synchronization, and issue/PR metadata synchronization.
- Project status synchronization is optional and requires repository variable `PROJECT_NUMBER` plus secret `PROJECTS_TOKEN`.

## Repository setup status

The private GitHub repository is [GemsForge/dev-wiki-api](https://github.com/GemsForge/dev-wiki-api). Its default branch and PR base are `staging`; `master` is the production release branch. The contribution and CI policies from issue [#1](https://github.com/GemsForge/dev-wiki-api/issues/1) were merged in [PR #2](https://github.com/GemsForge/dev-wiki-api/pull/2), and the repository labels are synchronized from the shared catalog in GemsForge/.github. Branch protection and required status checks are not configured yet.
