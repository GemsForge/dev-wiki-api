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
- A code-contextual quiz with answer feedback.
- A guided exercise with starter code, an optional hint, and a reflection step.
- Dapper and SQLite persistence for curated topic content.

Other component guides and stack variants are shown as planned content. PostgreSQL persistence and the React Native app are follow-up work, not included in this first slice.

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

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The browser app requests learning content from the local API. Override that address with `VITE_API_URL` if needed.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/health` | API health check |
| GET | `/api/v1/stacks` | Supported stack catalog |
| GET | `/api/v1/topics?stack=csharp-dotnet` | Topic summaries, optionally filtered by stack |
| GET | `/api/v1/topics/{slug}` | Full lesson, quiz, and practice content |

## Roadmap

The initial MVP milestone and implementation stories are documented in [docs/roadmap/MVP-Milestone.md](docs/roadmap/MVP-Milestone.md). GitHub issue [#1](https://github.com/GemsForge/dev-wiki-api/issues/1) tracks the repository contribution and CI policies. The GitHub milestone and remaining implementation issues have not yet been created.

## Contribution and CI policies

- [Commit policy](docs/Commit-Policy.md) defines issue-linked commit subjects and the local pre-push hook.
- [Issue and PR workflow](.github/ISSUE_WORKFLOW.md) documents story creation, required labels, branch naming, and metadata synchronization.
- Run `npm run policy:test` for the policy, story-helper, and metadata-workflow tests. Run `npm run policy:install-hook` to install the local pre-push hook.
- GitHub Actions includes commit-title/history checks, PR title and type-label checks, branch policy, label catalog synchronization, and issue/PR metadata synchronization.
- Project status synchronization is optional and requires repository variable `PROJECT_NUMBER` plus secret `PROJECTS_TOKEN`.

## Repository setup status

The private GitHub repository is [GemsForge/dev-wiki-api](https://github.com/GemsForge/dev-wiki-api). Its current default branch is `master`. The policy work and initial project snapshot have been published on the issue branch `chore/1-repository-contribution-policies`. The local GitHub CLI is not authenticated, so repository writes from this session use the connected GitHub integration.
