---
name: devwiki-design
description: devwiki's visual design rules. Use before designing, mocking up, restyling or reviewing any devwiki screen, component, theme, CSS, HTML concept or visual asset (web app, design/ mockups, cards, badges, the system map). Loads design/DESIGN-BRIEF.md and asks for distinct directions with a self-critique against the brief's never-list.
---

# devwiki design

1. Read `design/DESIGN-BRIEF.md` in full before any design work. It is the source of truth and overrides default layout habits and generic web-app patterns.
2. For the chosen look, open `design/taste-picker-round2.html` (T3 font, P1 colors). For the approved layout and its interactions, open `design/prototype.html` (section 6 of the brief).
3. Hold to the non-negotiables:
   - The system schematic (a circuit-style map) is the anchor, and collectible trading-style cards are the memorable object.
   - Display font is Bricolage Grotesque (decided, devwiki only; not a GemsForge-wide heading font). Body is Manrope (no italics; emphasize with weight) and code is IBM Plex Mono: the shared GemsForge body/code fonts. Only the brief's color tokens; yellow means progress.
   - Never present a proposal as the owner's decision. The brief's "Decided vs proposed" table is the only list of decisions.
   - Fresh and soft: cool mist/white/forest (no beige or linen page), accent colors kept small, no bubbly fonts.
   - The logo and wordmark stay unchanged.
4. **New screens or redesigns:** give 2–3 structurally different directions, not color variants. For each, state how it anchors on the schematic and where cards appear. For a small tweak, make the change directly.
5. **Before handing over:** check every item in the brief's §7 "Never" list (pass/fail per direction) and WCAG AA contrast in light and dark. Confirm that one element leads on every screen. Fix any failure and report what you changed.
6. Write mockups as self-contained HTML in `design/`, showing light and dark. Use the brief's glossary terms when explaining choices to the owner, who is not a designer.

To brief another agent by hand, such as Codex, use `design/design-prompt-template.md`.
