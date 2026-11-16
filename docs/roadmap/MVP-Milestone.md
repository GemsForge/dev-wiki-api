# MVP milestone: Stack-aware developer wiki

**Goal:** Deliver a usable web-first slice that personalizes a developer wiki to a selected stack and teaches one .NET project component through a guide, quiz, and practice session.

**Status:** In progress on GitHub as the [MVP: Stack-aware developer wiki](https://github.com/GemsForge/dev-wiki-api/milestone/1) milestone. Each story below links to its issue; GitHub is the source of truth for scope and status.

## Stories

### 1. Initialize the project and local development workflow ([#3](https://github.com/GemsForge/dev-wiki-api/issues/3))

As a developer, I want a documented web and API setup so I can run the wiki locally and contribute to the project.

Acceptance criteria:
- The repository has a README with prerequisites, architecture, startup commands, and current limitations.
- The React/TypeScript app and .NET API have separate development commands.
- The .NET API creates and seeds its local SQLite content database on first start.
- The supplied wireframes are stored as images and linked from the README.

### 2. Choose a project type and technology stack ([#4](https://github.com/GemsForge/dev-wiki-api/issues/4))

As a learner, I want to describe my project and choose technologies so the wiki can tailor its navigation and examples.

Acceptance criteria:
- Setup supports Web app, API, and Mobile app project types.
- Stack choices include C#, .NET, React, TypeScript, Redux, Dapper, SQLite, PostgreSQL, and React Native.
- Chosen context is visible in the wiki workspace and can be edited.
- Empty selection and API loading/error states are communicated accessibly.

### 3. Explore a stack-aware project map ([#5](https://github.com/GemsForge/dev-wiki-api/issues/5))

As a learner, I want to see the main components of a project so I can understand what each part is responsible for.

Acceptance criteria:
- The project map includes entry point, endpoints, data models, DTOs, data access, and testing.
- The first available guide is clearly identified and opens from its component.
- Planned or unavailable component guides are distinguished from available content.

### 4. Read a curated .NET entry-point guide ([#6](https://github.com/GemsForge/dev-wiki-api/issues/6))

As a learner building a .NET API, I want a practical explanation of Program.cs so I understand startup, service registration, middleware, and endpoint mapping.

Acceptance criteria:
- The guide explains those concepts in plain language and includes C# examples.
- The content is delivered through a versioned .NET API endpoint and stored in SQLite through Dapper.
- Unknown topic slugs return a not-found response.

### 5. Complete a contextual quiz and guided coding exercise ([#7](https://github.com/GemsForge/dev-wiki-api/issues/7))

As a learner, I want a quiz and a small coding task tied to the guide so I can check my understanding and practice the concept.

Acceptance criteria:
- The quiz references the Program.cs example, supports keyboard-accessible answer selection, and explains correct and incorrect answers.
- The guided session includes a task, starter code, an optional hint, and a reflection prompt.
- Quiz and practice state remain tied to the current topic during the session.

### 6. Establish repository contribution and CI policies ([#1](https://github.com/GemsForge/dev-wiki-api/issues/1), done)

As a maintainer, I want consistent commit, label, branch, story-creation, and issue/PR synchronization policies so contributions to the developer wiki follow a predictable, reviewable workflow.

Acceptance criteria:
- A shared commit policy validates issue-linked commit subjects locally and in GitHub Actions, with an installer for the local pre-push hook.
- Pull requests must use the numbered story title and include the matching type label; branch names and base branch follow the documented repository policy.
- A story creation helper applies the configured type and scope labels, assigns the issue number in its title, and dispatches metadata synchronization without duplicating an issue if dispatch fails.
- A label catalog and synchronization workflow create or update the repository labels used by the story and PR policies.
- Issue/PR metadata synchronization handles labels, assignees, milestones, native relationships, lifecycle status, and safe branch cleanup; Project synchronization remains optional until configured.
- Repository guidance and README document setup, use, required permissions, and limitations of the policies.
- Focused automated tests cover commit validation, story creation, and issue/PR workflow behavior.

Follow-up workflow issues, all closed: [#8](https://github.com/GemsForge/dev-wiki-api/issues/8) simplify project board statuses, [#10](https://github.com/GemsForge/dev-wiki-api/issues/10) document Project board automation setup, [#12](https://github.com/GemsForge/dev-wiki-api/issues/12) use shared GemsForge reusable workflows, [#14](https://github.com/GemsForge/dev-wiki-api/issues/14) address shared workflow review findings.

### 7. Define a versioned concept content format ([#16](https://github.com/GemsForge/dev-wiki-api/issues/16))

As a learner, I want reusable project concepts stored in a versioned format so the wiki can preserve concise explanations and show multiple stack implementations of the same idea.

Acceptance criteria:
- Concept documents have a stable ID and schema version.
- Documents support concise scenario-based explanations, related concepts, and code examples with stack, language, scenario, and caption metadata.
- A shared concept can contain implementations for multiple stacks without duplicating its explanation.
- SQLite stores concept documents without overwriting existing content during initialization.
- The API exposes a concept catalog and concept detail endpoint; unknown IDs return 404 and unsupported versions return a clear error.
- Existing topic endpoints and stored quiz/practice content remain compatible.

Blocking: #17.

### 8. Browse concepts without selecting a stack ([#17](https://github.com/GemsForge/dev-wiki-api/issues/17))

As a learner, I want to browse project concepts before choosing a stack and read implementations for the same idea across stacks.

Acceptance criteria:
- A learner can open all concept cards without completing stack setup.
- The project map is loaded from the API rather than a hard-coded client list.
- Each concept opens a concise explanation and realistic scenario, including concepts with no code examples yet.
- Available examples show their stack, language, scenario, and caption; a learner can select among variants.
- A selected stack preselects a matching example when available, while all concepts remain browseable.
- Loading, empty, error, keyboard focus, and unavailable-example states are communicated accessibly.
- Existing topic/quiz/practice experiences remain available.

Blocked by: #16. Blocking: #18.

### 9. Translate project concepts across stacks ([#18](https://github.com/GemsForge/dev-wiki-api/issues/18))

As a learner, I want to compare a project concept in another technology stack so I can translate familiar project responsibilities into a new stack.

Acceptance criteria:
- The reader identifies the current project type and source stack.
- A learner can select a target stack for a concept with a supported implementation.
- Source and target examples use the same concept explanation and real-world scenario.
- The learner can review the target configuration before applying it to the workspace.
- Applying a translation preserves project type and maps only supported technologies; unsupported mappings are called out and leave the current configuration unchanged.
- Concepts with no implementation for the selected target remain readable and explain that translation is unavailable.

Blocked by: #16, #17.

### 10. Add a project startup shortcuts lesson ([#24](https://github.com/GemsForge/dev-wiki-api/issues/24))

As a developer, I want short terminal commands for starting my projects so I can launch the right services from the right folders and stop them safely.

Acceptance criteria:
- The API serves a `project-startup-shortcuts` learning topic with lesson sections, a quiz, and guided practice.
- The lesson explains shell functions, environment and database aliases, service and GitHub labels, startup ports and settings, and SIGINT/SIGHUP cleanup.
- Existing databases receive the lesson on startup without overwriting a customized copy.
- The learning hub presents shell-specific context, and the project map links to the lesson.

## Follow-up milestone candidates

- Add guides for endpoints, DTOs, models, Dapper data access, and testing.
- Expand content to React/TypeScript, Redux, PostgreSQL, and React Native project maps.
- Add a React Native client after the web content and API contracts stabilize.
- Add PostgreSQL support for hosted environments after the SQLite content workflow is established.
