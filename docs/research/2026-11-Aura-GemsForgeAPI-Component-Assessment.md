# Assessment: Aura Logbook and GemsForgeAPI as the base of the GemsForge UI library

**Date:** 2026-11-25. Read-only; no project code changed. Follows `2026-11-UI-Audit-Spike.md`, which missed GemsForgeAPI because it lives at `/Users/gemsforge/GemsForgeAPI`, outside `~/GitRepositories`.

## Corrections to earlier findings

- **GemsForgeAPI uses Tamagui 3.0.3** in `Console/` (React 19, Vite 7, Swift/Vapor API, macOS WKWebView host).
- **A package named `@gemsforge/ui` already exists** at `Console/packages/ui`: about 20 components plus Tamagui tokens, documented in `Console/DESIGN_SYSTEM.md` and `COMPONENT_API.md`.
- **GemsForgeAPI already has a palette called `wireframe`**: sand `#fbfaf4`, forest ink `#1E2823`, gold `#8a6526`, mint `#7DB687`. It is not grey, so it collides with the planned grey wireframe theme.

## Aura design language: Prism Garden

A calm "peaceful spa" look: warm stone, linen, and ivory neutrals; jewel hues used sparingly; a small faceted prism mark. Sources: `aura-logbook-api/docs/ux/prism-garden-visual-system.md`, `aura-ui/src/theme/*`, `aura-ui/src/index.css`, SQL seed `010_data_driven_reference_configuration.sql`.

- **Six theme families in light and dark**: Aurora, Earth, Ocean, Sunset, Amethyst, Midnight. Each defines 14 semantic roles: canvas, surface, surfaceRaised, ink, inkMuted, border, controlBorder, primary, primaryContrast, accent, focus, danger, glow, bannerScrim.

| Theme | Dark canvas / primary | Light canvas / primary |
|---|---|---|
| Aurora | `#170F26` / `#B58BE6` | `#FBF6EC` / `#7E5D7B` |
| Earth | `#1C2A22` / `#D5C5A1` | `#F4F5EF` / `#486649` |
| Ocean | `#0C2233` / `#8CC8D5` | `#EFF7F8` / `#266B7A` |
| Sunset | `#351E2B` / `#F3C37A` | `#FFF4ED` / `#985036` |
| Amethyst | `#21182F` / `#D6B8E8` | `#F7F2FA` / `#70458F` |
| Midnight | `#0E1529` / `#AAB4E6` | `#F1F4FB` / `#405689` |

- **Type:** Iowan Old Style display (weight 500), Inter body, no uppercase buttons.
- **Radius:** control .625rem, card 1rem, shell 1.5rem. **Spacing:** 4px base.
- **Elevation:** soft and raised shadows plus a theme-tinted glow.
- **Motion:** the breathing aura orb (4–7s), fully disabled under reduced motion.

**What makes it distinctive:**
- **Per-user aura color.** `deriveAuraTokens` adjusts an OKLCH hue until text reaches 4.5:1 contrast and UI reaches 3:1.
- **Illustrated banners** for each theme, under a text scrim.
- **The faceted PrismMark.**
- **Contrast documented** for every role.

**Tension:** the inspiration image (`GemsForgeAPI-assets/gemsforge/Inspo/Prism Gems pallete .png`) shows chamfered jewel cards and 8 named gems (Berry, Citrus, Sun, Leaf, Tide, Indigo, Orchid, Rose). The Aura design doc says "no gem-shaped panels".

## Proposed first component set

| # | Component | Variants and props | Extract from |
|---|---|---|---|
| 1 | Button | solid/soft/outline/ghost; primary/neutral/danger; sm/md; icons; href; loading | `AuraButton.tsx`, `GemButton` |
| 2 | TextField + PasswordField | label, description, error, required, reveal toggle | `AuraInput.tsx`, `PasswordField.tsx`, `GemTextField` |
| 3 | Surface / Card | flat/soft/raised; default/raised/aura tone; padding | `.aura-panel`, `Surface.tsx`, `GemCard` |
| 4 | Dialog + ConfirmDialog | title, size, placement, fullScreenBelow, actions | `AuraModal.tsx`, `DeleteConfirmDialog.tsx` |
| 5 | AppShell + SideNav + MobileTabBar | nav items, collapsed, skip link, header slot | Aura `layout/*`, Console `AppShell.tsx` |
| 6 | PageHeader / Banner | title, description, eyebrow, art slot, banner image | `ThemeBanner.tsx`, `GemPageTitle` |
| 7 | SegmentedControl | label, options, value, size | `SegmentedToggle.tsx` |
| 8 | Select (single and multi) | options, multiple, searchable | `GSelectField`, `GMultiSelectField` |
| 9 | Switch / ThemeModeToggle | checked, label, description | `ThemeModeToggle.tsx`, `GSwitch` |
| 10 | StatTile | label, value, unit, caption, tone | `StatCard.tsx` |
| 11 | Tag / StatusPill | tone, icon, size; never color alone | `MoodTag.tsx`, `GemStatusPill` |
| 12 | EmptyState + LoadingState | icon, title, description, action | `GemEmptyState`, `GemLoadingState` |
| 13 | Toast / Notice | tone, title, action, duration | `useToast.tsx`, Console `Notice.tsx` |
| 14 | Typography roles + Eyebrow | page, section, body, caption, eyebrow | `.aura-eyebrow`, `GemTypography.tsx` |
| 15 | PrismMark (brand) | size, palette source | `layout/PrismMark.tsx` |

Both apps need components 1–7, 9, 11, 12, and 13. Only GemsForgeAPI needs a data table, an inspector, a multi-select, and a date field.

## Token extraction plan

1. **Primitives (shared base):**
   - OKLCH palettes from Aura's themes, the garden accents, and the GemHues GemsForge set
   - Font families, type scale, 4px spacing, radius, shadows, durations, breakpoints, z-index
2. **Semantic tokens for each theme and mode:**
   - Aura's 14 roles become `color.surface.*`, `color.text.*`, `color.border.*`, `color.accent.*`, `color.focus.ring`, `color.feedback.danger`, `color.effect.*`, and `asset.banner`.
   - Themes: Aurora, Earth, Ocean, Sunset, Amethyst, Midnight, **GemsForge** (from GemHues and Console `gem*`), and a grey **Wireframe**.
3. **Runtime:** ship `deriveAuraTokens` as a library function for per-user aura colors.
4. **Outputs:**
   - CSS variables (`--gf-*`)
   - MUI Material + Joy adapters
   - Tamagui config, for GemsForgeAPI
   - React Native object

## Conflicts to resolve

- **Aura has three or more variable namespaces** (`--aura-color-*`, `--al-theme-*`, `--garden-*`), and its SQL defaults differ from its TypeScript defaults: canvas `#F7F2EA` vs `#FBF6EC`, focus `#654A5D` vs `#4C3451`.
- **Card radius disagrees:** 1rem token, 22px panel, 24 on mobile, 12/16 in Console. **Control radius:** 10 vs 8.
- **Fonts:** Inter + Iowan (Aura) vs Avenir Next (Console).
- **Aura's mood colors are stock Material Design colors.** They have no link to the 8 inspiration gems.
- **Aura mobile still uses an older sage palette** (`constants/Colors.ts`).
- **GemHues:** "Olive Grove" is stored as neon `#5CED0D`, but its name, mood, and filename all point to `#5C5E0D`.
  - HUE-0012 and HUE-0016 share `#D49B7E`.
  - "Golder Amber" is a typo.
  - Several palette, family, and mood fields are empty.
- **Logo:** only a raster version exists (`Console/packages/ui/src/assets/brand/gemsforge-primary-logo.png`). Token-driven brand exports need an SVG.

## Cleanup before extraction (Aura)

- Delete unused components: `layout/Header.tsx`, `dashboard/MoodStatCard.tsx`, `MoodPieChart.tsx`, `profile/ProfileCard.tsx`, and the unused `PrismMark` copy.
- Fix the hardcoded `aura-modal-title` id in `AuraModal.tsx`.

## Sensitive file warning

`GemsForgeAPI-assets/gemsforge/Services_202610191410.csv` contains personal financial account data. Never ship it, commit it to a public repo, or use it as fixture data.

## Open questions

1. Reuse the existing `@gemsforge/ui` name and code, or rename? Does GemsForgeAPI keep Tamagui and consume generated tokens, or migrate?
2. Aura is split across MUI Joy and MUI Material. Consolidate first, or replace both with headless primitives?
3. How literal should the gems be: restrained spa look, or faceted jewel cards and 8 gem hues?
4. Do tokens live in Aura's database (runtime-editable) or in the package (source of truth)?
5. Which font pair, and is Avenir Next licensed for the web?
6. Confirm `#5C5E0D` for Olive Grove. Does the GemsForge palette become its own theme?
7. Align or retire Aura mobile's sage palette?
8. Who produces a vector GemsForge logo?
