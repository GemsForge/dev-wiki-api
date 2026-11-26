# Roadmap

**Updated:** 2026-11-25. The map of every milestone. Milestones 1–3 are in this repo (Project #13 Dev Wiki); 4 and 6 are in private [GemsForge/ui](https://github.com/GemsForge/ui) (Project #16); 5 and 7 are in private [GemsForge/platform](https://github.com/GemsForge/platform) (Project #17). All stories are assigned to GemsForge. Product decisions: `../Product-Direction.md`. Design rules: `../../design/DESIGN-BRIEF.md`.

## Milestones

| # | Milestone | Scope | Document | Status | Blocked by |
|---|---|---|---|---|---|
| 1 | MVP: stack-aware developer wiki | devwiki | `MVP-Milestone.md` | On GitHub. Open: #34 (fit site), #36 (design brief), #37 (planning docs) | Nothing |
| 2 | Learning experience and accounts | devwiki | `Learning-Experience-Milestone.md` | GitHub milestone 2: #40–#59 | Nothing; screens restyle when 6 lands |
| 3 | Remote testing and automated deploys | devwiki | `Remote-Testing-Environment-Milestone.md` | GitHub milestone 3: #34, #60–#66 | #34 |
| 4 | GemsForge UI library | GemsForge/ui | `GemsForge-UI-Library-Milestone.md` | GemsForge/ui milestone 1: #1–#15; v0 = #1, #2, #3, #4, #6, #7, #12 | Nothing |
| 5 | Agent design contract | GemsForge/platform | `Agent-Design-Contract-Milestone.md` | GemsForge/platform milestone 1: #1–#6 | Story 5 needs UI library v0 |
| 6 | Wireframes in real code | GemsForge/ui | `Wireframes-In-Code-Milestone.md` | GemsForge/ui milestone 2: #16–#19 | UI library v0 |
| 7 | GemsForge deploy runbook | GemsForge/platform | `Deploy-Runbook-Milestone.md` | GemsForge/platform milestone 2: #7–#11 | Nothing; written during 3 |

## How they connect

```mermaid
flowchart LR
  decide[Decisions made<br/>fonts, package, gem style] --> v0[4. UI library v0]
  v0 --> m5[5. Agent design contract]
  v0 --> m6[6. Wireframes in code]
  m6 -.restyle.-> m2
  m1[1. MVP: #34, #36] --> m3[3. Remote testing]
  m3 --> m7[7. Deploy runbook]
  m2[2. Learning experience] --> m3
  m7 --> aura[Aura Logbook goes live]
  v0 --> aura
```

## What's actually blocked

Less than it feels like:

- **Not blocked:** milestone 2's content model, API, stack graph, accounts, and progress logic; #34; the deploy runbook. None of these need the UI library.
- **UI library v0 is unblocked.** Gem style: G1 restrained spa. The package structure is decided: hybrid split into `@gemsforge/tokens`, `@gemsforge/ui`, and `@gemsforge/ui-tamagui`. Fonts are decided: headings per app (devwiki Bricolage Grotesque, Aura Cormorant Garamond), shared Manrope body and IBM Plex Mono code.
- **Blocked on UI library v0:** milestone 6 (wireframes) and story 5 of milestone 5 (generated `tokens.css`).

## Unblock plan

1. ~~Make the UI library decisions~~ Done: fonts, package structure, and gem style (G1 restrained spa).
2. **Run two tracks in parallel:**
   - **Deploy track:** finish #34, then milestone 3, writing the runbook (milestone 7) as you go.
   - **UI track:** UI library v0 (tokens for Earth and Wireframe, 5 components, Storybook).
3. **Meanwhile:** start milestone 2's content model (group A) and the identity spike (E0). They're backend work and need neither track.
4. **When v0 lands:**
   - install the agent design contract (milestone 5);
   - wireframe devwiki's screens in code (milestone 6);
   - build milestone 2's screens on top.

## Research

- `../research/2026-11-Free-Hosting-Options.md`
- `../research/2026-11-UI-Audit-Spike.md`
- `../research/2026-11-Aura-GemsForgeAPI-Component-Assessment.md`
- `../research/2026-11-Brand-Font-Research.md`

## Facts to remember

- devwiki is live through a Cloudflare Tunnel from the Mac. The portfolio and demo sites are also on Cloudflare. Aura Logbook goes next.
- GemsForgeAPI lives at `/Users/gemsforge/GemsForgeAPI` and already has a Tamagui-based `@gemsforge/ui` package.
- SQLite stays the database everywhere for now.
