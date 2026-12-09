# Milestone: GemsForge UI library

**Goal:** One installable design system shared by every GemsForge project. It removes repeat UI decisions: every component, size, variant, theme, form pattern, and layout is decided once, documented as a contract, and reused. Wireframes are built from its real components, so design work becomes production code, and Codex and Claude Code build UI from the same contract.

**Status:** On GitHub in [GemsForge/ui](https://github.com/GemsForge/ui) (private) as milestone 1, stories GemsForge/ui#1–#15 (created 2026-11-25). v0 stories: #1 workspace, #2 contracts, #3 tokens, #4 themes, #6 adapters, #7 base components, #12 Storybook. Research:
- `docs/research/2026-11-UI-Audit-Spike.md`
- `docs/research/2026-11-Aura-GemsForgeAPI-Component-Assessment.md`

This work belongs in its own repository (for example `GemsForge/ui`). It is drafted here because the planning started in devwiki.

## Decision update (2026-12-07): reconciled direction

The owner approved a reconciled direction after a cross-project audit that added the tax client platform (GemsForge-LLC/tax-client-platform), the GemsForge brand kit (BRAND.md, 2026-12-06) and two later plans: GemsForgeAPI#568 (publish the Tamagui package) and professional-portfolio#161/#165 (owner studio modelled on the tax client admin). Where this section and older text below disagree, this section wins. Superseded text is kept and marked.

- **GemsForge base look and fonts come from the brand kit:** signature greens (`brand-forest #365e3c`, `brand-green-black #1f2a22`, `brand-off-white #f4f4f2`), Georgia for display headings, the Avenir Next system stack for interface text, a system monospace for code. Brand tokens are layer 1 of the token source; the library never redefines them.
- **Aura Logbook keeps Prism Garden as its own theme family** (Aurora, Earth, Ocean, Sunset, Amethyst, Midnight) and may keep its own heading serif. It is no longer the company base.
- **Client themes stay separate.** The tax client's espresso, ivory and onyx themes are a client theme slot, never part of the GemsForge brand.
- **Shared web components are seeded from the tax client admin set** (`admin/components/ui`, plain React + CSS, documented in its `docs/architecture/admin-ui.md`), restyled from tokens. *Revised later on 2026-12-07:* the interactive components (Button, TextField, Dialog and removable tags as TagGroup) are built on **React Aria Components** as the headless primitive library; layout components (Card and the GemsForge variants) stay plain React. The tax client admin set still informs their API and look.
- **GemsForgeAPI's Console stays on Tamagui** and consumes the generated Tamagui config (`@gemsforge/ui-tamagui`, story #14). Publishing the Tamagui package as every project's library (GemsForgeAPI#568) is not the plan.
- **Token tool unchanged:** DTCG JSON in `@gemsforge/tokens`, generating CSS variables (and Tailwind 4 `@theme`), MUI, Tamagui and React Native outputs.
- **Adoption order:** portfolio and tax client platform first (same stack, owner studio stories), then GemsForgeAPI on tokens, then Aura.

**Story changes still awaiting owner approval** (no issue edited yet): rescope GemsForge/ui #3, #5, #7 and #15; reorder #15 after the web consumers; extend GemsForge/platform #6 to the portfolio and tax client platform; rescope or supersede GemsForgeAPI#568. The proposed per-story map and the audit evidence live in the GemsForge LLC project files (`design-system/cross-project/`).

## Principles

- **Decide once, reuse everywhere.** If a choice (a button size, a form error style, a page layout) has been made, the library holds it. Apps don't re-decide.
- **Two layers of components.** A plain **base** layer that any app could use, and a **GemsForge** layer of branded variants built on top. A shimmer button is a GemsForge variant of the base Button, not a separate component.
- **Every component has a written contract** (below) before it has code.
- **Tokens are the source of truth.** Colors, type, spacing, radius, motion, and fonts are defined once and generated for each platform and kit.
- **Accessible by default.** Keyboard, screen reader, contrast, touch size, and reduced motion are part of each contract, not a later pass.

## Shape

```mermaid
flowchart TB
  tokens[Design tokens<br/>color, type, fonts, space, radius, motion]
  tokens --> themes[Themes<br/>Aura-style families × light/dark]
  themes --> css[CSS variables]
  themes --> mui[MUI Material + Joy adapter]
  themes --> tw[Tailwind 4 theme]
  themes --> rn[React Native theme]
  themes --> tama[Tamagui config<br/>GemsForgeAPI]
  themes --> brand[Brand exports<br/>Canva, CapCut, Google, Apple, Office]
  contracts[Component contracts] --> base[Base components<br/>headless primitives]
  css --> base
  base --> gf[GemsForge variants<br/>shimmer, prism, glow]
  base --> forms[Form kit + validation]
  base --> layouts[Desktop + mobile layout templates]
  gf --> catalog[Component catalog]
  forms --> catalog
  layouts --> catalog
  rules[Agent rules<br/>AGENTS.md + Agent Skill] -.-> catalog
  catalog --> apps[Aura → GemsForgeAPI → all projects]
```

## Component contract

Every component is defined by a contract file before it is built. Agents, the catalog, and tests all read the same contract.

| Field | What it decides | Button example |
|---|---|---|
| `name`, `layer` | Base or GemsForge variant | `Button`, base |
| `purpose` | One sentence on when to use it, and when not to | Triggers an action; use a link for navigation |
| `element` | HTML representation and when it changes | `<button>`; `<a>` when `href` is set |
| `role` and ARIA | Accessibility semantics | Native button role; `aria-busy` while loading; `aria-pressed` for toggles |
| `variants` | Visual styles | `solid`, `soft`, `outline`, `ghost` |
| `tones` | Meaning | `primary`, `neutral`, `danger` |
| `sizes` | Height, padding, type, icon size, minimum touch target | `sm` 32px, `md` 40px, `lg` 48px; touch target at least 44px |
| `props` | API, types, defaults, required | `onPress`, `href`, `startIcon`, `endIcon`, `loading`, `disabled`, `fullWidth` |
| `states` | Every state that must be styled | default, hover, focus-visible, pressed, disabled, loading |
| `slots` | Parts that can be replaced | `startIcon`, `label`, `endIcon`, `spinner` |
| `tokens` | Which tokens it reads | `color.accent.*`, `radius.control`, `space.*`, `font.body` |
| `keyboard` | Expected keys | Enter and Space activate |
| `motion` | Animation and its reduced-motion fallback | Press scale 0.98; none when reduced motion is on |
| `do` / `don't` | Usage rules | One primary button per view; don't use color alone for meaning |

**GemsForge variants extend a base contract.** A `ShimmerButton` contract says: extends `Button`; adds `effect: shimmer`; allowed only with `variant: solid` and `tone: primary`; shimmer stops under reduced motion. It inherits everything else.

## Decisions

- ~~**Aura Logbook is the base design language** (2026-11-25).~~ *Superseded 2026-12-07: the brand kit is the base; Aura is its own theme family.* Its theme combination (crystals and nature meeting web design) speaks for GemsForge.
- ~~**Adoption order:** Aura Logbook first, then GemsForgeAPI, then every other project inherits the shared model.~~ *Superseded 2026-12-07: portfolio and tax client first, Aura last.*
- **Theming follows Aura's model:** a theme selector with several theme families (Aurora, Earth, Ocean, Sunset, Amethyst, Midnight, plus GemsForge and Wireframe), each in light and dark.
- *Superseded 2026-12-07 for the GemsForge base: fonts follow the brand kit (Georgia display, Avenir Next interface). Per-product heading fonts remain allowed, for example Aura's serif.* Original decision: **Each app has its own heading font; body and code fonts are shared** (2026-11-25). devwiki uses Bricolage Grotesque (the user's T3 pick). Aura Logbook keeps elegant serif headings for its calm spa feel: **Cormorant Garamond** (user's pick 1 from `design/aura-serif-picker.html`, replacing Apple-only Iowan Old Style; use at 20px and above). **Manrope** (body) and **IBM Plex Mono** (code) are shared by every GemsForge app, Aura included (user confirmed 2026-11-25). Aura moves from Inter to Manrope; since Manrope has no italics, italic text such as Aura's quotes uses the app's heading serif italic. Every font must work on web, iOS and Android, Apple apps, Google Workspace, Canva, CapCut, and Word/PDF.
- **The library feeds brand work:** color skins, hex palettes, graphics, banners, and logos use the same tokens.

## Package structure (decided 2026-11-25)

The existing `@gemsforge/ui` moves out of GemsForgeAPI (`Console/packages/ui`) into the new `GemsForge/ui` repo and splits into three packages:

| Package | Contents |
|---|---|
| `@gemsforge/tokens` | The single source for colors, fonts, spacing, and themes. Generates CSS variables, MUI theme, Tailwind theme, React Native theme, and Tamagui config |
| `@gemsforge/ui` | New shared React components on an unstyled primitive library (v0: Button, TextField, Card, Dialog, Tag) |
| `@gemsforge/ui-tamagui` | GemsForgeAPI's existing ~20 Tamagui components, moved over and restyled from the shared tokens |

- GemsForgeAPI changes its imports from `@gemsforge/ui` to `@gemsforge/ui-tamagui` and picks up the shared look automatically.
- Aura keeps MUI and adopts the generated MUI theme first, then swaps in shared components one at a time.
- GemButton's prop design and `COMPONENT_API.md` seed the component contracts.
- GemsForgeAPI's sand-colored `wireframe` palette is renamed `sand`, so the grey Wireframe theme keeps its name.
- Revisit making Tamagui the base for everything only if a real React Native app becomes a priority.

## Open decisions

1. **Existing `@gemsforge/ui`:** decided (2026-11-25), hybrid. See "Package structure" below.
2. **Gem style:** decided (2026-11-25): **G1, restrained spa** (`design/gem-style-picker.html`). Soft rounded surfaces and warm neutrals; gems appear only in the small prism mark and thin color accents; no gem-shaped panels. This matches Aura's design doc.
3. **Fonts:** *superseded 2026-12-07, see the decision update.* Earlier: decided. Headings per app (devwiki Bricolage Grotesque, Aura Cormorant Garamond); shared body Manrope and code IBM Plex Mono.
4. **Primitive library:** *decided 2026-12-07: React Aria Components*, for the interactive components from v0 on. An earlier same-day resolution of "none; components are seeded from the tax client admin set" is superseded. Earlier options: React Aria Components or Radix.
5. **Token tool:** Style Dictionary with DTCG JSON (recommended), generating a Tamagui config for GemsForgeAPI.
6. **Where tokens live:** in the package only, or also in Aura's database for runtime editing.
7. **Distribution:** GitHub Packages (private, `@gemsforge/*`) or public npm.

## v0: the smallest release that unblocks other work

The full milestone is large. v0 ships first so the agent design contract, wireframes, and app screens can start using real tokens and components.

**v0 includes:**
- **Decisions made:** font pairing, gem style, and reuse or rename `@gemsforge/ui` (open decisions 1–3).
- **Story 3 (tokens):** primitives plus semantic tokens for two themes only: Aura Earth and Wireframe, each in light and dark.
- **Story 4 (themes):** the ThemeProvider and mode switch, but not the full theme selector.
- **Story 2 (contracts):** the contract format, with Button and TextField contracts.
- **Story 7 (components):** five components: Button, TextField, Card/Surface, Dialog, Tag.
- **Story 12 (catalog):** Storybook showing those five in both themes.
- **Generated outputs:** `tokens.css` plus the MUI adapter (Aura is first to adopt).

**Not in v0:** the other themes, GemsForge variants, form kit, layout templates, brand exports, and the remaining adapters. They follow in later releases.

## Stories

### 0. Spike: audit UI implementations across GemsForge projects

Done as research. Findings are in the two research files above. Its open questions feed the open decisions.

### 1. Create the UI library repository

As a developer, I want a workspace repository for the shared UI library so packages are built, versioned, and published together.

Acceptance criteria:
- Packages for tokens, themes, contracts, components, forms, layouts, and adapters, with one build and test command.
- Packages publish under the `@gemsforge` scope with semantic versioning and a changelog.
- The README explains how a project installs and uses each package.

### 2. Define the component contract format

As a developer, I want every component described by the same contract so agents, docs, and tests agree on what a component is.

Acceptance criteria:
- A contract schema covers name, layer, purpose, element, role and ARIA, variants, tones, sizes, props, states, slots, tokens, keyboard, motion, and do/don't rules.
- A GemsForge variant contract can extend a base contract and narrow its allowed options.
- Contracts are validated in CI; a component without a valid contract fails the build.
- The catalog generates each component's documentation page from its contract.

### 3. Define design tokens

As a developer, I want one token source so every platform gets the same colors, type, spacing, radius, and motion.

Acceptance criteria:
- Primitive tokens (palettes, type scale, spacing, radius, shadows, durations, breakpoints) and semantic tokens (surface, text, border, accent, focus, feedback, effect) are defined once.
- Aura's 14 theme roles map to semantic tokens.
- Text and background pairs meet WCAG AA contrast in every theme and mode.
- Adding a theme does not require editing primitive tokens.

### 4. Build the theme system

As a user, I want to pick a theme family and light or dark mode, the way Aura does, and have every component follow.

Acceptance criteria:
- Theme families: Aurora, Earth, Ocean, Sunset, Amethyst, Midnight, GemsForge, and Wireframe (greys only), each with light and dark.
- A shared ThemeProvider and theme selector component; mode can follow the system setting.
- The chosen theme persists and loads without a flash of the wrong theme.
- Per-user accent colors (Aura's `deriveAuraTokens`) are a library function that keeps contrast at AA.
- Each theme can carry an illustrated banner asset.

### 5. Define cross-platform font roles

As a brand owner, I want one font system used in my apps, documents, videos, and graphics so everything looks like the same company.

Acceptance criteria:
- Tokens define display, body, and code roles with weights and a type scale.
- Each role maps to: web, iOS/Android, Apple apps, Google Workspace, Canva, CapCut, and Word/PDF, with a fallback stack.
- Each font's license covers every platform it is mapped to; the license is recorded.
- A setup guide explains how to install or select the fonts on each platform.
- A specimen page shows each role in every theme.

### 6. Generate kit adapters

As a developer, I want my MUI, Tailwind, React Native, and Tamagui projects to use GemsForge tokens without rewriting their components.

Acceptance criteria:
- MUI Material + Joy theme, Tailwind 4 `@theme` block, React Native theme object, and Tamagui config are generated from the tokens.
- Aura's database theme seed is generated from the tokens rather than edited by hand.
- Changing a token updates every adapter on the next build.

### 7. Build base components

As a developer, I want a base set of accessible components so wireframes and production screens use the same building blocks.

Acceptance criteria:
- Built on the chosen headless primitives, styled only through tokens, each with a valid contract.
- First set: Button, TextField, PasswordField, Select, Checkbox, Switch, SegmentedControl, Card/Surface, Dialog, ConfirmDialog, Tag/StatusPill, Toast, EmptyState, LoadingState, Typography roles.
- Every component supports keyboard use, visible focus, screen readers, 44px touch targets, and reduced motion.
- Switching from the Wireframe theme to a brand theme needs no component changes.

### 8. Build GemsForge variants

As a brand owner, I want signature variants that make GemsForge apps recognizable without forking the base components.

Acceptance criteria:
- Variants such as shimmer button, prism card, glow surface, PrismMark, and banner header each extend a base contract.
- Every variant has a reduced-motion fallback and keeps base accessibility.
- Variants are opt-in; base components never depend on them.

### 9. Build the form kit and validation

As a developer, I want forms built the same way in every app so I don't redesign fields, errors, or submit behavior each time.

Acceptance criteria:
- Form, Field, FieldGroup, and FormActions components wire labels, descriptions, errors, and required markers.
- Validation uses schemas (React Hook Form with Zod) and shows errors inline and in a summary that receives focus on submit.
- Async submit, disabled-while-submitting, and server error patterns are standard.
- Sign-in, sign-up, settings, and search are provided as form templates.

### 10. Provide desktop and mobile layout templates

As a developer, I want ready layouts so new screens start from a decided structure.

Acceptance criteria:
- Templates: app shell with sidebar (desktop) and bottom tab bar (mobile), list and detail, dashboard, settings, auth, and empty first-run.
- Breakpoints, content widths, and spacing come from tokens.
- Each template has a skip link, landmark regions, and a defined focus order.
- Templates render in the Wireframe theme for layout work.

### 11. Publish the accessibility checklist

As a developer, I want one checklist every screen and component must pass so accessibility isn't re-decided per project.

Acceptance criteria:
- The checklist covers WCAG 2.2 AA: contrast, keyboard, focus visibility, labels, error messages, touch target size, reduced motion, and screen reader names.
- Each component contract links the checklist items it satisfies.
- Automated checks (axe) run on every catalog story in CI.
- A short manual check (keyboard-only pass, screen reader pass) is documented for new screens.

### 12. Publish a component catalog

As a developer, I want a browsable catalog so I and my coding agents can see, screenshot, and compare every component, form, and layout.

Acceptance criteria:
- Storybook (or similar) shows every component, variant, size, and state in each theme and mode.
- Forms and layout templates appear as stories.
- The catalog builds in CI and can be deployed for review.

### 13. Export brand assets from tokens

As a brand owner, I want palettes and type exported from the same tokens so graphics, videos, banners, and logos match the apps.

Acceptance criteria:
- Exports: Canva brand kit colors, Google Slides theme colors, Apple Keynote/Pages colors, Office theme colors, and a hex/RGB sheet for CapCut.
- The GemHues palette is reconciled with the tokens, including Olive Grove (`#5C5E0D`, not `#5CED0D`).
- A brand sheet shows logo usage, color skins, and type for banners and graphics.
- A vector (SVG) GemsForge logo exists.

### 14. Ship agent rules with the library

As a developer, I want Codex and Claude Code to follow the same UI rules in every project that installs the library.

Acceptance criteria:
- An `AGENTS.md` block tells agents to use only library components, tokens, form kit, and layout templates; to read a component's contract before using it; and to screenshot results against the catalog before finishing.
- The same rules are packaged as an Agent Skill folder (`SKILL.md`).
- Installing the rules in a project is a documented one-step process.

### 15. Adopt the library in Aura Logbook

As a developer, I want Aura Logbook to be the first app on the shared library, because the library is based on its design.

Acceptance criteria:
- Aura's theme files and database seed come from library tokens.
- Aura's wrappers (AuraButton, AuraInput, AuraModal, SegmentedToggle, StatCard) are replaced by library components.
- Dead components are removed first (`Header`, `MoodStatCard`, `MoodPieChart`, `ProfileCard`, the unused `PrismMark`).
- Visual differences are listed and either fixed or accepted.

GemsForgeAPI adoption, then devwiki and other projects, follow as their own stories.

## Out of scope

- Migrating projects beyond Aura Logbook in this milestone.
- A Figma library; the catalog is the visual source of truth.
- Data-heavy components (data table, inspector, date picker) until GemsForgeAPI adoption.
