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
- A system map drawn as a circuit schematic: six parts labeled in your stack, other routes as dashed wires, and security, modularity, and testing beneath. Pick a part to see its next card and study it.
- A card deck for each part: flip a card by click, tap, or Space, then rate it Still learning, Almost, or Got it. A part lights on the map once you got every card. Ratings last for the current visit.
- A curated `Program.cs` lesson delivered by the .NET API.
- A cross-project startup lesson with zsh shortcuts, labels, port checks, and guided practice.
- Stack catalog and curated Swift API entry-point lesson with quiz and practice exercise.
- A code-contextual quiz with answer feedback.
- A guided exercise with starter code, an optional hint, and a reflection step.
- Dapper and SQLite persistence for curated topic content.
- Versioned JSON concept documents, with shared explanations and stack-tagged examples.
- A concept catalog and reader that can be browsed without choosing a stack.

All eight concepts have stack-neutral overviews and code examples in C#/.NET and Swift/Vapor. Every concept but the entry point also has React/TypeScript, and the Dapper, SQLite, PostgreSQL, Redux and React Native examples cover the concepts that apply to them.

**To add or change an example:** edit `services/api/Content/ConceptExamples.cs`. All examples of one concept share one scenario. A stored concept that already has its own examples keeps them.

**Example:** a Redux example for DTOs is one more entry under `["dtos"]`, with its own ID, the `redux` stack key, a caption and the code.

**Code colors:** every code block is colored by its language: C#, Swift, TypeScript, SQL or shell. An example in another language stays plain until its grammar is added to `apps/web/src/features/code/highlighter.ts`.

PostgreSQL persistence and the React Native app are follow-up work, not included in this first slice.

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
- .NET SDK 10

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

The Dev Wiki has its own look: the `devwiki` theme from `@gemsforge/tokens`, in light and dark. It no longer follows the theme picked in GemsForge Studio (owner decision, 1 Jan 2027, `design/DESIGN-BRIEF.md` section 6).
- **Colors:** `design/tokens.css` is a generated copy. Don't edit it by hand. To update it, run `node Scripts/sync-design-tokens.mjs <path-to-GemsForge-ui>`; add `--check` to see whether it is out of date.
- **Fonts:** Bricolage Grotesque, Manrope and IBM Plex Mono are in `apps/web/src/fonts/`, so no page calls a font host.
- **Light or dark:** follows the device until a visitor picks Light or Dark.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health`, `/api/health` | API health check: status, API version and commit SHA |
| GET | `/api/v1/stacks` | Supported stack catalog |
| GET | `/api/v1/topics?stack=csharp-dotnet` | Topic summaries, optionally filtered by stack |
| GET | `/api/v1/topics/{slug}` | Full lesson, quiz, and practice content |
| GET | `/api/v1/concepts` | Stack-neutral concept catalog and example availability |
| GET | `/api/v1/concepts/{id}` | Versioned concept document with stack-specific examples |
| GET | `/api/v1/account/session` | Who is signed in, and the anti-forgery token for the next POST |
| POST | `/api/v1/account/register` | Create an account and sign in |
| POST | `/api/v1/account/login` | Sign in |
| POST | `/api/v1/account/logout` | Sign out |
| GET | `/api/v1/progress` | The signed-in learner's card ratings and review dates |
| POST | `/api/v1/progress` | Save card ratings; the newest of each card wins, and the merged list comes back |
| PUT | `/api/v1/concepts/{id}` | Replace a concept (author) |
| PUT | `/api/v1/concepts/{id}/deck` | Replace its cards (author) |
| PUT | `/api/v1/concepts/{id}/checks` | Replace its checks (author) |

## Accounts

Accounts are optional: everything works as a guest (#56). The [sign-in decision](docs/research/2027-01-Sign-In-Decision.md) explains the choices.

- **Storage:** ASP.NET Core Identity keeps emails and password hashes in the `AspNet*` tables of the same SQLite file. The API adds these tables when it starts and leaves the content tables alone.
- **Back up first:** copy `dev-wiki.db` before the first start of a version that adds tables. From now on the file holds people's email addresses, so treat copies as private.
- **Session:** a cookie that scripts can't read, good for 14 days after the last visit. The keys that protect it are in `keys/` next to the database. Without them, everyone has to sign in again.
- **Anti-forgery:** each POST needs the `csrfToken` from `/session` in an `X-DevWiki-CSRF` header. The token changes at sign-in and sign-out.
- **Limits:** 5 wrong passwords pause an account for 5 minutes. Each visitor gets 10 sign-in or sign-up tries a minute, which `ACCOUNT_ATTEMPTS_PER_MINUTE` changes.
- **Not built yet:** email confirmation and password reset.

**Local browsers:** the cookies are `Secure`. Chrome, Edge and Firefox accept them on `http://localhost`; Safari doesn't, so test sign-in in another browser.

**Example:** `GET /session` answers `{"signedIn":false,"email":null,"csrfToken":"…"}`. Post `{"email":"learner@example.test","password":"four unrelated words"}` to `/register` with that token in the header and the API answers 204 and sets the cookie.

**Change the account tables:** edit `services/api/Accounts/AccountDbContext.cs`, then run `dotnet ef migrations add <Name> --context AccountDbContext --output-dir Accounts/Migrations` in `services/api`. Everything else uses Dapper.

## Roles

- **Guest:** reads everything and changes nothing.
- **Learner:** anyone who is signed in. Learners reach only their own data, because those routes take the learner from the session cookie and never from the request.
- **Author:** also edits concepts, decks and checks. Edits stay when the API restarts.

**Answers:** 401 for a guest, 403 for a learner without the role, and 400 without the anti-forgery token or with content that breaks a rule. A refused edit lists each reason and changes nothing.

**Give or remove the Author role:** run this on the API's own computer. It asks for that account's password, because an email address alone proves nothing until emails are confirmed.

```sh
dotnet run --project services/api/DevWiki.Api.csproj -- make-author learner@example.test
dotnet run --project services/api/DevWiki.Api.csproj -- remove-author learner@example.test
```

**Edit content:** there is no editing screen yet, and the Cloudflare proxy doesn't pass these routes on, so edits work only on the API's own computer. `PUT` takes the whole document, in the shape `GET /api/v1/concepts/{id}` returns.

**Add a route:** use `MapLearnerGroup` or `MapAuthorGroup` in `services/api/Accounts/RoleEndpoints.cs`. A test fails when a route that changes data is open to guests.

**Example:** a guest who sends `PUT /api/v1/concepts/entry-point/deck` gets a 401. A learner gets a 403. An author who sends a deck with no cards gets a 400 that says so.

## Saved progress

Card ratings last between visits (#52): in the account when signed in, and in the browser for a guest. Check answers and guide quizzes still last for one visit.

- **Account:** the `CardProgress` table in the same SQLite file, one row per learner and card. Deleting an account deletes its rows. Every query takes the learner from the session cookie, never from the request.
- **Guest:** `devwiki.progress` in the browser's local storage, in the same shape as the API's list. Signing in leaves it alone.
- **Moving guest ratings:** after sign-up or sign-in, the account screen asks whether to move them into the account (#58). It never does so unasked, because on a shared computer they can be someone else's. The browser's copy goes only once the account has saved it, and "Not now" keeps the offer on the account screen.
- **Schedule:** "Still learning" is due straight away, "Almost" tomorrow, and "Got it" after 3, 7, 14, then 30 days. The web app works it out in `apps/web/src/features/progress/reviewSchedule.ts`, and the API only stores the result.
- **Counting up:** "Got it" moves a card along only when the card was due, so rating it twice in one evening changes nothing.
- **When a save fails:** a message under the header offers a retry. Until then the rating lasts as long as the page is open.

**Example:** `{"cards":[{"cardId":"entry-point-what-runs-first","rating":"got","step":1,"ratedAt":"2027-01-02T20:30:00Z","dueAt":"2027-01-05T00:00:00Z"}]}` says the card was known once and comes back on 5 January.

## API version

The web app and the API deploy separately, so the web app checks the API once when it loads (#61). If the API is offline or the two don't match, a message appears above the page.

- **API version:** `<Version>` in `services/api/DevWiki.Api.csproj`. `/health` returns it with the commit the API was built from.
- **Version the app needs:** `requiredApiVersion` in `apps/web/src/features/apiStatus/apiVersion.ts`, as major.minor. `npm test` fails if it is newer than the API in this repository.
- **Older APIs:** an API that sends no version counts as 1.0.

| API change | Raise the API to | Raise `requiredApiVersion`? |
| --- | --- | --- |
| Fix that changes no response | `1.1.1` | No |
| New route or field | `1.2.0` | Yes, to `1.2`, in the change where the app starts using it |
| Route or field removed, renamed or given a new meaning | `2.0.0` | Yes, to `2.0` |

**Keep one release of overlap:** add the new route or field first and remove the old one a release later, so the app that is already live keeps working.

**Example:** a change adds `/api/v1/decks` and sets the API to `1.2.0`. The Decks screen that reads it sets `requiredApiVersion` to `1.2`. If the API host still runs `1.1.0`, the app says the API needs an update.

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
