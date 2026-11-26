# Research: one GemsForge font system across platforms

**Date:** 2026-11-25. **Platforms:** web, iOS/Android (Expo), Apple apps, Google Workspace, Canva, CapCut, Word/PDF. **Specimen:** `design/gemsforge-font-specimen.html`.

## Current fonts: drop all four as the system

| Font | Problem |
|---|---|
| Avenir Next | Paid web license (single styles from about $98, family about $999); not in Google Docs; not in Canva's library |
| Iowan Old Style | Paid; Apple-only and now a "document-support" font hidden from standard menus |
| Comfortaa | Free everywhere, but a rounded display face that tires readers in long text |
| Inter | Free everywhere, but the most overused default; reads as generic |

## Candidate pairings (all OFL, on Google Fonts)

| # | Display / Body / Code | Canva Free built-in | Notes |
|---|---|---|---|
| **A** | Fraunces / Albert Sans / IBM Plex Mono | All three | Soft old-style serif over a calm grotesk; full italics; Fraunces SOFT axis on web only |
| B | Cormorant Garamond / Manrope / DM Mono | All three | Most spa-like; Cormorant is headline-only; Manrope has no italics |
| C | Newsreader / Nunito Sans / JetBrains Mono | Not confirmed (likely Pro upload) | Best reading; Nunito Sans is the closest free successor to Avenir Next |
| D | Source Serif 4 / Source Sans 3 / Source Code Pro | Sans only | Coherent superfamily; calm but not distinctive |
| E | IBM Plex Serif / Sans / Mono | Sans and Mono | Engineered, slightly corporate |
| F | Fraunces / Figtree / JetBrains Mono | Fraunces only confirmed | Friendly geometric body, close to Avenir |

**Recommendation:** A, with C as runner-up. A is the only distinctive trio confirmed free in Canva without uploads, and works on every other platform.

## How each platform gets the fonts

- **Web:** self-host or Google Fonts; variable axes available.
- **Expo:** `@expo-google-fonts/*`, static weights (variable fonts aren't supported on every platform).
- **Google Docs/Slides/Sheets:** "More fonts" lists Google Fonts; no custom uploads; named static weights only (no SOFT/opsz axes).
- **Apple apps:** Mac via Font Book; iPhone/iPad via a font app (Settings > General > Fonts).
- **Canva:** Free uses the built-in library only. Uploading needs Pro, takes static OTF/TTF/WOFF (no variable, no WOFF2), under 15 MB.
- **CapCut:** mobile can import .ttf/.otf (Text > Font > Import); desktop uses fonts installed in the OS after a restart; Brand Kit upload may need Pro.
- **Word/PDF:** install locally; enable "Embed fonts in the file"; OFL allows embedding; TTF embeds most reliably.

## Fallback stacks (pairing A)

- Display: `"Fraunces", "Iowan Old Style", "Charter", Georgia, "Times New Roman", serif`
- Body: `"Albert Sans", "Avenir Next", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
- Code: `"IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace`

## Verify before committing

1. Search Google Docs "More fonts" for Fraunces and Albert Sans.
2. Check Canva's font panel on your own account; free/Pro marks vary by region and change over time.

## Sources

- Avenir Next pricing: https://www.myfonts.com/fonts/linotype/avenir-next-pro/
- Canva uploads: https://www.canva.com/help/upload-fonts/
- Canva Free font check (Sep 2026): https://moda.app/blog/canva-font-pairings
- Google Docs fonts: https://zapier.com/blog/how-to-add-fonts-to-google-docs
- macOS 27 fonts: https://support.apple.com/en-us/127491
- Google Fonts metadata: https://fonts.google.com/metadata/fonts
- Expo fonts: https://docs.expo.dev/develop/user-interface/fonts
- iPhone fonts: https://support.apple.com/guide/iphone/install-and-manage-fonts-iphb2517689c/ios
- CapCut fonts: https://blitzcutai.com/blog/how-to-add-fonts-to-capcut and https://www.capcut.com/resource/manage-brand-assets
- Word embedding: https://support.microsoft.com/en-us/office/fonts/benefits-of-embedding-custom-fonts

**Unverified:** Canva rules come from search snippets (help pages blocked automated reads); CapCut plan rules come from third-party and marketing pages.
