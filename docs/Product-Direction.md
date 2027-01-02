# devwiki product direction

**Status:** Agreed in planning on 2026-11-25. This is the reference for future stories and milestones. Items under "Open decisions" are not settled yet.

## Purpose

AI can write syntax. Developers still need a picture of how a system fits together so they can direct, review, and translate that code. devwiki teaches that picture: ideas every project shares regardless of platform, framework, or language. Every project has an entry point. Every project routes requests, applies rules, and stores data. Every project should be secure, modular, and tested.

Syntax is a lookup. The concept is the lesson.

## Audience

From newer developers to experienced developers moving into a new stack.

- Card fronts use plain language so newer developers can follow.
- Card backs have an optional "go deeper" section with trade-offs and what changes between stacks.
- Checks mix stacks on purpose, so they work as practice for both groups.

## Learning loop

```mermaid
flowchart LR
  onboard[Pick your stack] --> complete[Fill in the rest of the stack]
  complete --> map[Here's your system<br/>concept map]
  map --> deck[Concept deck<br/>flip and rate cards]
  deck --> check[Check<br/>match, place it]
  check --> map
```

1. **Onboarding.** The learner picks the parts of their stack they know, for example React, TypeScript, and Next.js.
2. **Stack completion.** devwiki fills in what the learner didn't pick (see below), so no part of the system is left blank.
3. **Here's your system.** A map of the request flow (Entry point, Routing, Logic, Data, Response) with stops labeled in the learner's stack, for example "Entry point: `app/layout.tsx`".
4. **Decks.** Each stop opens a deck of flip cards: one question, one answer, a small flow diagram, and "where you'll find it" chips per stack. Learners rate each card; missed cards return for review.
5. **Checks.** Exercises that use several stacks at once: match files to the job they do, and place a behavior at the right stop in the flow.

Design reference: `design/prototype.html`, the layout the owner approved on 1 Jan 2027 (see section 6 of `design/DESIGN-BRIEF.md`).

## Collectible cards and achievements

Added 2026-11-25 from the design picks: "cards worth collecting, knowledge worth obtaining."

- **Mastered cards join a collection.** A card counts as collected once the learner rates it "Got it" across spaced reviews, not on first flip.
- **Collections are grouped by stop and layer,** so a learner can see which parts of the system they own and which are missing.
- **Achievement badges** reward meaningful milestones: completing a stop's deck, passing its check, covering a layer (for example every Security card), or seeing one concept in three stacks through Peek.
- **Incentives stay small and honest.** No streak pressure or loss mechanics; the reward is visible progress.
- **The map shows more than one path.** System design isn't one straight line, so the map can show alternative routes for the same concept (from design pick M2).

Needs its own stories in milestone 2, alongside progress tracking.

## Stack completion

Learners often know part of their stack but not the rest. Someone who picks React, TypeScript, and Next.js may not know what handles data access, authentication, or testing in that stack, and would miss key connections on the map.

devwiki must infer the missing parts:

- **Implied parts** come automatically. Next.js implies React, a Node.js runtime, and built-in routing.
- **Common pairings** are suggested where the stack has no single answer. For data access in Next.js: Prisma or Drizzle, with PostgreSQL or SQLite.
- **Map stops never stay blank.** A stop without a chosen technology shows "You haven't picked this yet" with the common choices, so the learner still sees the connection.
- **Each label shows its source:** chosen by the learner, implied, or suggested. The learner can accept, change, or ignore a suggestion.
- **Rule-based first.** A curated stack graph (technology, which stops it fills, what it implies, what it pairs with) drives inference. AI-assisted inference can come later.

This needs its own story.

## Content model

```mermaid
erDiagram
  PROJECT_MAP ||--|{ STOP : "flow of"
  STOP ||--|| CONCEPT : teaches
  LAYER ||--|{ LAYER_TOUCH : "applies at"
  STOP ||--|{ LAYER_TOUCH : "touched by"
  CONCEPT ||--|{ CARD : has
  CONCEPT ||--|{ CHECK : has
  CONCEPT ||--o{ STACK_EXAMPLE : "where you'll find it"
  TECHNOLOGY ||--o{ STACK_EXAMPLE : "written in"
  TECHNOLOGY ||--o{ TECHNOLOGY : "implies / pairs with"
```

- **Concept** is the main unit. Its explanation is stack-neutral and written once.
- **Project map** is an ordered flow of stops for one project type (web API first).
- **Layers** (Security, Modularity, Testing) are cross-cutting. Each layer has a short "what this means here" entry at every stop it touches.
- **Cards and checks** belong to a concept.
- **Stack examples** hang off a concept and name a technology, file, and short snippet.
- **Technologies** form the stack graph used for stack completion.

## Stack translation

- The workspace stack is home. Cards, map labels, and default examples use it.
- **Peek** opens the same concept in another stack without changing the workspace. Closing it returns to the workspace stack.
- The workspace stack changes only in Settings.
- **"Only show my stack"** is an optional setting, off by default. It hides Peek and other-stack examples. Inferred parts of the learner's own stack still show.
- A concept with no example for a stack stays readable and says "No Swift example yet".

## Accounts, identity, and security

Accounts are in scope to show deliberate authentication and authorization.

- ASP.NET Core Identity, stored with **EF Core only for the Identity tables**. All other data access uses Dapper.
- Cookie sessions (HttpOnly, Secure, SameSite) with anti-forgery tokens on requests that change data.
- Roles: **Learner** reads and writes only their own progress and settings; **Author** edits concepts, cards, and checks.
- Ownership checks on every progress request; rate limiting on sign-in and sign-up.
- Tests prove 401 for signed-out and 403 for unauthorized requests, and that one learner cannot read another's progress.
- Guest mode works without an account. Guest progress stays in the browser and can move to an account at sign-up.
- Later: social sign-in, two-factor authentication, email verification, and password reset.

## Demo goal

A first-time visitor should understand the product within a minute: pick a partial stack, watch devwiki fill in the rest, see their whole system as a map, open one deck, and finish one check.

## Open decisions

1. **API platform.** Recommendation: keep ASP.NET Core. It can run at $0 for a year; a Workers/Next.js move needs a paid plan for password hashing and a 1–3 week rewrite. See `docs/research/2026-11-Free-Hosting-Options.md`.
2. **Staging host** for the remote testing environment (`docs/roadmap/Remote-Testing-Environment-Milestone.md`).
3. **Shared UI library** approach (`docs/roadmap/GemsForge-UI-Library-Milestone.md`); audit findings and open questions in `docs/research/2026-11-UI-Audit-Spike.md`.

## Related

- `docs/roadmap/MVP-Milestone.md`: current milestone. Story #18 changes to the Peek model above.
- `docs/roadmap/Remote-Testing-Environment-Milestone.md`: hosting and end-to-end testing.
- `docs/roadmap/GemsForge-UI-Library-Milestone.md`: shared tokens, themes, and wireframe components.
