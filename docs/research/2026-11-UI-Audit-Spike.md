# Spike: UI and theming audit across GemsForge projects

**Date:** 2026-11-25. **Story:** spike 0 in `docs/roadmap/GemsForge-UI-Library-Milestone.md`. Read-only scan of `~/GitRepositories`; no project code changed.

**Status:** Findings complete. Decisions pending the open questions below.

## Summary

- Every project defines its own tokens by hand. There is no shared package.
- Four projects (portfolio, dev-wiki, notion-ui, knowledge library) already share an informal **"Forest"** look: ink `#1e2823`, dark paper `#121915`, gold `#e3c48a`, mint `#b5d7b6`, Avenir Next, and a `data-theme` + `prefers-color-scheme` toggle. Each copied it rather than importing it.
- Aura has its own identity: six themes in light and dark, tokens stored in its database, MUI Material and MUI Joy (beta) together.
- **Correction:** GemsForgeAPI (at `/Users/gemsforge/GemsForgeAPI`, outside the scanned folder) uses Tamagui and already has an `@gemsforge/ui` package. See `2026-11-Aura-GemsForgeAPI-Component-Assessment.md`.
- **Tamagui is not used in any project under `~/GitRepositories`.** The native app (aura-mobile) uses plain React Native `StyleSheet` with 10 hardcoded colors and no dark palette, so Aura looks different on web and mobile.

## Projects with a UI

| Project (last commit) | Platform | Kit | Tokens live in | Light/dark | Primary / ink | Fonts |
|---|---|---|---|---|---|---|
| aura-ui (2026-11-24) | React + Vite 6 | MUI Material 7.1, MUI Joy 5 beta, Emotion, Tailwind 4 (barely used) | SQL seed → `src/theme/prismGarden.ts`, `interfaceThemes.ts`, `index.ts` | 6 themes × 2 modes | Earth `#486649`, ink `#352D2C` | Inter, Iowan Old Style |
| aura-mobile | Expo 58 / RN 0.88 | StyleSheet | `constants/Colors.ts` | Light only | `#627A68`, ink `#242B27` | `'serif'`, system |
| professional-portfolio (2026-11-22) | Next 16 + React 19 | shadcn (Radix), Tailwind 4 | Three competing sets: `app/globals.css`, `public/assets/site.css`, `public/assets/redesign.css` | Yes | `#355a3a`, ink `#1e2823` | Avenir Next (Arial in globals) |
| dev-wiki web (2026-11-15) | React 19 + Vite 7 | Plain CSS | `apps/web/src/styles.css` | Yes, dark default | `#285b3c`, ink `#1e2823` | Avenir Next, Iowan, SFMono |
| notion-ui (2026-11-17) | React 19 + Vite 8 | Plain CSS | `notion-ui/src/index.css` (copy of portfolio) | Yes | ink `#1e2823`, gold `#e3c48a` | Avenir Next |
| gpt-mulitplayer-game (2026-10-28) | React + Vite + three.js | Plain CSS | `src/shared/styles/theme.css` | Light only | pink `#e8a6b5`, ink `#51495c` | Space Grotesk, DM Mono |
| Developer Reference library | Static HTML | Inline styles | `index.html` | Light only | `#355A3A` | Avenir Next |

No UI: aura-logbook-api.wiki, gemsforge-github, repo-template, notion-api, notion-library. Duplicate clones: `aura-logbook`, `professional-portfolio-131`. Brand assets: `GemsForgeAPI-assets/gemsforge/GemHues_202610191414.json`. chromalock-coop has only static previews.

## Drift

- **Greens:** at least nine near-duplicates (`#355a3a`, `#294d38`, `#2f4e39`, `#285b3c`, `#486649`, `#627A68`, `#87917B`, `#315F3D`, `#9CAF88`).
- **Light backgrounds:** `#f4f2e8`, `#eae9df`, `#F2F2DB`, `#F7F2EA`, `#F5F4EF`.
- **Fonts:** Avenir Next (4 projects), Inter + Iowan (Aura), Space Grotesk (game), Arial (shadcn default), generic serif (mobile).
- **Corner radius:** 3px, 0.625rem, 22px.
- **Theme toggle:** four separate implementations.
- **Hardcoded styles:**
  - aura-ui has 128 hex values outside its theme folder, about 840 numeric spacing or radius values in `sx` props, and 45 `!important` rules.
  - The portfolio has 211 hex values in its legacy CSS.
  - dev-wiki and notion-ui are clean.

## Kits the shared library must serve

1. MUI Material + Joy (aura-ui, largest and most active)
2. React Native StyleSheet (aura-mobile)
3. Tailwind 4 / shadcn (portfolio)
4. Plain CSS variables (dev-wiki, notion-ui, static HTML)

## Recommendation

- **Token source:** Style Dictionary with DTCG JSON. Generate:
  - CSS variables, which also feed Tailwind 4 `@theme`
  - a TypeScript object for the MUI Material and Joy themes
  - a React Native theme object
  - Aura's SQL seed

  Tamagui as the source would mean adopting Tamagui first. A Tamagui output can be added later.
- **Components:** keep each project's kit behind thin adapters. Build only a small shared set (Button, Input, Dialog, Card, ThemeToggle) on React Aria Components (unstyled, accessible, with a path to native). Radix is the alternative if shared components stay web-only.
- **Themes:** one token set with `forest` (shared look), `aura-*` (six), `game-pastel`, and a grey `wireframe` theme.
- **Migration order:** dev-wiki → notion-ui → portfolio → aura-ui → aura-mobile → game and knowledge library (optional).

## Open questions

1. Which green and which light background are canonical? Is GemHues the brand source? (It has a flagged `#5CED0D` / `#5C5E0D` discrepancy.)
2. Does Aura keep its own identity as a theme of the shared system, or converge on Forest?
3. Should Aura's tokens stay editable at runtime from the database, or become build-time only?
4. Is more native work planned (Tamagui or more Expo apps)? This decides React Aria vs Radix.
5. Should Aura stay on MUI Joy (beta) or consolidate onto MUI Material?
6. Are the game and chromalock in scope, or deliberately off-brand?
7. Should the duplicate clones be ignored or cleaned up?
8. Distribute privately on GitHub Packages or publicly on npm?
