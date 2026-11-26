# Milestone: Wireframes in real code (GemsForge-wide)

**Goal:** Wireframes are built from the UI library's TypeScript components in a grey Wireframe theme, shown in Storybook. They become the production screens instead of throwaway mockups, and they give coding agents an exact contract to follow.

**Status:** On GitHub in [GemsForge/ui](https://github.com/GemsForge/ui) as milestone 2, stories GemsForge/ui#16–#19 (created 2026-11-25). **Blocked by UI library v0** (tokens, Wireframe theme, first components, Storybook).

## How it works

```mermaid
flowchart LR
  brief[Design brief] --> wf[Wireframe contract<br/>per screen]
  wf --> story[Storybook story<br/>Wireframe theme]
  story --> review[You review in browser]
  review --> themed[Switch to brand theme]
  themed --> app[Production screen]
  story -.-> figma[Figma via Code Connect<br/>later]
```

## Stories

### 1. Define the wireframe contract
As a developer, I want each screen described the same way so agents build what I approved.
- A screen contract names: layout template, regions, components (by library name and variant), content, states (loading, empty, error, success), and breakpoints.
- Contracts live next to the screen's story and are validated in CI.

### 2. Wireframe devwiki's learning screens
- Onboarding with stack completion, the system map, deck view, check views, collection, and settings with Peek.
- Each screen exists as a Storybook story in the Wireframe theme, desktop and mobile.

### 3. Turn wireframes into production screens
- Switching a screen from the Wireframe theme to the devwiki theme needs no component changes.
- Visual differences from the design brief are listed and fixed or accepted.

### 4. Connect Storybook to Figma (later)
As a developer, I want Figma to show the same components as code without many API calls.
- Figma Code Connect links library components to Figma components.
- Storybook stays the source of truth; Figma is for exploring and presenting.

## Out of scope

- Hand-drawn wireframes or Figma-first design.
