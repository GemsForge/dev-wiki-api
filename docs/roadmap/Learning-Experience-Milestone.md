# Milestone: Learning experience and accounts (devwiki)

**Goal:** Turn devwiki into the concept-first study tool described in `../Product-Direction.md`. A learner picks part of a stack, sees their whole system as a schematic map, studies collectible card decks, proves it with checks, and keeps progress in an account.

**Status:** On GitHub as milestone 2, stories #40–#59 (created 2026-11-25). Design rules: `../../design/DESIGN-BRIEF.md` (story #36).

## What isn't blocked

Everything in groups A, B, and E runs on the current styles: schemas, SQLite, API endpoints, identity, and progress logic. Group C (screens) can start with the current styles and the approved prototype. It switches to UI library components when milestone 6 delivers them, so the UI library is not a gate for this milestone.

## Order

```mermaid
flowchart LR
  A[A. Content model<br/>schemas + API] --> C[C. Learning screens]
  B[B. Stack graph] --> C
  E[E. Accounts] --> D[D. Progress + collection]
  C --> D
  D --> F[F. Demo flow]
```

## A. Content model (SQLite, Dapper, versioned JSON documents)

### A1. Project map schema (#40)
As an author, I want a project type's system described as data so the map isn't hard-coded.
- A map has a project type, ordered parts (Request, Entry point, Routing, Logic, Data, Response), and links between parts, including alternative routes for the same concept.
- Each part links to one concept.
- `GET /api/v1/maps/{projectType}` returns the map; unknown types return 404.

### A2. Concept schema update (#41)
As a learner, I want each concept explained once, in plain language, with an optional deeper layer.
- Concepts keep a stable ID and schema version (from #16).
- Fields: plain explanation, "go deeper" (trade-offs, what changes between stacks), related concepts, scenario.
- Existing concept and topic endpoints stay compatible.

### A3. Deck and card schema (#42)
As a learner, I want each concept studied as a deck of small cards.
- A card has: question, answer, flow steps (2–4), "where you'll find it" examples per stack, rarity, card number.
- `GET /api/v1/concepts/{id}` includes its deck.

### A4. Check schema (#43)
As a learner, I want exercises that prove I understand the idea, not one language.
- Two check types: **match** (files from several stacks to the job they do) and **place it** (where in the flow a behavior belongs), each with an explanation per answer.
- Checks belong to a concept and are returned with it.

### A5. Layer schema (#44)
As a learner, I want to see how Security, Modularity, and Testing apply at every part.
- A layer has a name, color token, and a short "what this means here" entry for each part it touches.
- Layer entries are returned with the map.

### A6. Seed content for the web API map (#45)
As a learner, I want real content to study on day one.
- All six parts have a concept, a deck of at least 3 cards, and at least one check.
- All three layers have entries for every part.
- Examples cover at least C#/.NET and one other stack.

## B. Stack graph and Peek

### B1. Technology graph (#46)
As a learner, I want devwiki to fill in the parts of my stack I didn't pick.
- Each technology records which parts it fills, what it implies (Next.js implies React and routing), and what it commonly pairs with.
- Stored as data in SQLite; served by the API.

### B2. Stack completion at onboarding (#47)
As a learner who knows only part of my stack, I want the rest filled in so I don't miss key connections.
- Implied parts are added automatically; common pairings are suggested.
- Each label shows its source: chosen, implied, or suggested. The learner can accept, change, or ignore suggestions.
- Map parts with no technology say so and list the common choices.

### B3. Replace "apply stack" with Peek (#48)
As a learner, I want to look at another stack without changing my workspace.
- Peek opens the same concept in another stack; closing it returns to the workspace stack.
- The workspace stack changes only in Settings.
- An "Only show my stack" setting hides Peek and other-stack examples; inferred parts still show.
- Replaces the apply flow shipped in #18.

## C. Learning screens

**Approved layout (owner, 1 Jan 2027):** `design/prototype.html`, described in section 6 of `design/DESIGN-BRIEF.md`. Build order: C0, C1, then C2 and C3.

### C0. Map, decks and check frame (#167)
As a learner, I want Map, Decks and Check in the header so I always know where I am.
- One header, one main object and a side rail on every screen; no sidebar.
- Existing concept guides stay reachable.

### C1. "Here's your system" map (#49)
As a learner, I want my whole system on one screen.
- The map renders as the schematic from the design brief, labeled in the learner's stack, with the three layers beneath and alternative routes visible.
- Selecting a part opens its deck; progress lights the wiring.
- Works by keyboard and screen reader (parts are a navigable list underneath the drawing).

### C2. Deck view (#50)
As a learner, I want to flip through a concept's cards and rate how well I knew each one.
- Collectible card framing from the design brief; flip by click, tap, or Space.
- Ratings: Still learning, Almost, Got it.
- Reduced motion replaces the flip with a fade.

### C3. Check views (#51)
As a learner, I want to take a concept's checks and see why each answer is right or wrong.
- Match and place-it exercises, fully keyboard accessible, with explanations.
- Both are answered by choosing a part on the map.

## D. Progress, collection, and badges

### D1. Progress tracking and review queue (#52)
As a learner, I want missed cards to come back so I keep learning.
- Ratings schedule cards for review; a "due for review" count shows in the header.
- Each map part shows a progress ring.
- Guests store progress in the browser; signed-in learners store it in the account.
- Built: the schedule and where progress is kept are in the README, "Saved progress".

### D2. Card collection (#53)
As a learner, I want mastered cards to join my collection.
- A card is collected after "Got it" across spaced reviews, not on first flip.
- The collection is grouped by map part and layer and shows what's missing.

### D3. Achievement badges (#54)
As a learner, I want small rewards for real progress.
- Badges: finish a part's deck, pass its check, cover a whole layer, view one concept in three stacks.
- No streaks or loss mechanics.

## E. Accounts and security

### E0. Spike: identity packages (#55)
As a developer, I want the shortest safe path to accounts so I don't build identity by hand.
- Confirms ASP.NET Core Identity with `MapIdentityApi` (cookie mode), EF Core SQLite store for the Identity tables only, Resend for email, built-in rate limiting, React Hook Form + Zod on the web.
- Decision record: [`2027-01-Sign-In-Decision.md`](../research/2027-01-Sign-In-Decision.md), which also compares Cloudflare Access.
- Records the chosen packages and versions; adds "EF Core only for Identity tables; everything else uses Dapper" to `AGENTS.md`.

### E1. Sign-up, sign-in, sign-out (#56)
- Email and password through ASP.NET Core Identity; cookie sessions (`HttpOnly`, `Secure`, `SameSite`) with anti-forgery tokens.
- Lockout and rate limiting on sign-in and sign-up.
- Works through the Pages Function proxy (milestone 3, story 2).

### E2. Roles and ownership (#57)
- Learner reads and writes only their own progress and settings; Author edits concepts, cards, and checks.
- Tests prove 401 when signed out, 403 without the role, and no cross-learner access.

### E3. Guest mode and progress import (#58)
- The app works without an account; guest progress lives in the browser.
- Signing up offers to move guest progress into the account.

## F. Demo flow

### F1. One-minute demo path (#59)
As a first-time visitor, I want to understand devwiki within a minute.
- Pick a partial stack → see it completed → see "Here's your system" → open one deck → finish one check → see a card join the collection.
- No account required; a sign-up prompt appears after the first collected card.
- An E2E test covers the whole path on the fit site.

## Out of scope

- Project types other than web API.
- AI-assisted stack inference.
- Social sign-in, two-factor, password reset (later accounts work).
