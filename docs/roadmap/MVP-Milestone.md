# MVP milestone: Stack-aware developer wiki

**Goal:** Deliver a usable web-first slice that personalizes a developer wiki to a selected stack and teaches one .NET project component through a guide, quiz, and practice session.

**Status:** Planned locally. The GitHub repository contribution-policy story is tracked as issue [#1](https://github.com/GemsForge/dev-wiki-api/issues/1). The corresponding GitHub milestone and remaining MVP stories are still to be created.

## Stories

### 1. Initialize the project and local development workflow

As a developer, I want a documented web and API setup so I can run the wiki locally and contribute to the project.

Acceptance criteria:
- The repository has a README with prerequisites, architecture, startup commands, and current limitations.
- The React/TypeScript app and .NET API have separate development commands.
- The .NET API creates and seeds its local SQLite content database on first start.
- The supplied wireframes are stored as images and linked from the README.

### 2. Choose a project type and technology stack

As a learner, I want to describe my project and choose technologies so the wiki can tailor its navigation and examples.

Acceptance criteria:
- Setup supports Web app, API, and Mobile app project types.
- Stack choices include C#, .NET, React, TypeScript, Redux, Dapper, SQLite, PostgreSQL, and React Native.
- Chosen context is visible in the wiki workspace and can be edited.
- Empty selection and API loading/error states are communicated accessibly.

### 3. Explore a stack-aware project map

As a learner, I want to see the main components of a project so I can understand what each part is responsible for.

Acceptance criteria:
- The project map includes entry point, endpoints, data models, DTOs, data access, and testing.
- The first available guide is clearly identified and opens from its component.
- Planned or unavailable component guides are distinguished from available content.

### 4. Read a curated .NET entry-point guide

As a learner building a .NET API, I want a practical explanation of Program.cs so I understand startup, service registration, middleware, and endpoint mapping.

Acceptance criteria:
- The guide explains those concepts in plain language and includes C# examples.
- The content is delivered through a versioned .NET API endpoint and stored in SQLite through Dapper.
- Unknown topic slugs return a not-found response.

### 5. Complete a contextual quiz and guided coding exercise

As a learner, I want a quiz and a small coding task tied to the guide so I can check my understanding and practice the concept.

Acceptance criteria:
- The quiz references the Program.cs example, supports keyboard-accessible answer selection, and explains correct and incorrect answers.
- The guided session includes a task, starter code, an optional hint, and a reflection prompt.
- Quiz and practice state remain tied to the current topic during the session.

### 6. Establish repository contribution and CI policies

**Suggested issue title:** `chore(ci): #<issue-number> add repository contribution policies`

As a maintainer, I want consistent commit, label, branch, story-creation, and issue/PR synchronization policies so contributions to the developer wiki follow a predictable, reviewable workflow.

Acceptance criteria:
- A shared commit policy validates issue-linked commit subjects locally and in GitHub Actions, with an installer for the local pre-push hook.
- Pull requests must use the numbered story title and include the matching type label; branch names and base branch follow the documented repository policy.
- A story creation helper applies the configured type and scope labels, assigns the issue number in its title, and dispatches metadata synchronization without duplicating an issue if dispatch fails.
- A label catalog and synchronization workflow create or update the repository labels used by the story and PR policies.
- Issue/PR metadata synchronization handles labels, assignees, milestones, native relationships, lifecycle status, and safe branch cleanup; Project synchronization remains optional until configured.
- Repository guidance and README document setup, use, required permissions, and limitations of the policies.
- Focused automated tests cover commit validation, story creation, and issue/PR workflow behavior.

## Follow-up milestone candidates

- Add guides for endpoints, DTOs, models, Dapper data access, and testing.
- Expand content to React/TypeScript, Redux, PostgreSQL, and React Native project maps.
- Add a React Native client after the web content and API contracts stabilize.
- Add PostgreSQL support for hosted environments after the SQLite content workflow is established.
