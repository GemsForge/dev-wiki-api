# Adopting the GemsForge design tokens in a product

How a GemsForge product or client site takes its colours, type, spacing, radii, shadows and focus rings from `@gemsforge/tokens` ([GemsForge/ui](https://github.com/GemsForge/ui)). First done for the tax client platform in [GemsForge-LLC/tax-client-platform#115](https://github.com/GemsForge-LLC/tax-client-platform/pull/115) (story #114).

## Where things live

| Repo | Owns |
|---|---|
| GemsForge/ui | Token source (`tokens/*.json`), the contrast contract, generated `dist/` (`tokens.css`, `themes/<name>.css`, `tokens.json`), `components/components.css`, catalog, `docs/adopting.md` |
| The product | `design/tokens.css` (generated copy, never edited by hand), its own site-only values, a sync script and a test |

## The model: copy and check, not install

`@gemsforge/tokens` is private and unpublished, so a product keeps a **generated, committed copy** and a script that rebuilds it from a GemsForge/ui checkout:

```sh
git -C ../ui checkout staging        # the ref you want; run npm run build there if you changed tokens
node scripts/sync-design-tokens.ts --from ../ui          # write
node scripts/sync-design-tokens.ts --from ../ui --check  # fail if stale
```

Why: no new dependency in the product build, the generated header records the package version and the GemsForge/ui commit, and `--check` shows drift. When the package is published, point `--from` at `node_modules/@gemsforge/tokens` and keep the script.

The Dev Wiki does the same with `Scripts/sync-design-tokens.mjs` (one file, `design/tokens.css`, the `devwiki` theme only). Its text, control and spacing sizes come from the same file (#173). `designTokens.test.ts` fails when a fixed size that equals a token comes back.

The tax platform's script (`scripts/sync-design-tokens.ts`) writes three files:

- `design/tokens.css`: the scales plus the client themes, one of them as the `:root` default.
- `public/css/tokens.css`: the same file for pages served as static assets (public/ isn't processed by the build). A test keeps the two identical.
- `design/tokens.json`: resolved theme values and the contrast pairs, for tests.

## Which file a product takes

| Product | Take |
|---|---|
| GemsForge's own site or tool | `dist/tokens.css` (brand default, light and dark, plus every theme) |
| A client site with one theme | `dist/themes/<theme>.css` |
| A client template that switches themes at runtime (the tax platform) | Scales once + each client theme block; only the default keeps `:root`. Never the `gemsforge` brand block |

## Migration steps

1. **Capture before.** Run the app locally with default content and record computed styles of every element (colour, background, borders, font, spacing, radius, shadow, outline) on each page, each theme, desktop and phone, plus full-page screenshots.
2. **Load the tokens first.** Static pages: `<link href="/css/tokens.css">` before the site stylesheet. Bundled apps: import `design/tokens.css` before other CSS.
3. **Delete the product's own theme colour blocks.** Keep only values with no semantic token (hero gradients, footer greys, logo switches), built from tokens where one fits (`color-mix(in srgb, var(--on-dark) 14%, transparent)` instead of `rgba(255,255,255,.14)`).
4. **Swap scales mechanically.** Font sizes, weights, line heights, tracking and spacing that exactly equal a scale step become `var(--fs-*)`, `var(--fw-*)`, `var(--lh-*)`, `var(--space-*)`. Leave non-matching values alone so nothing shifts.
5. **Rename aliases.** `--text` → `--ink`, `--sans`/`--font` → `--font-sans`, focus outlines → `var(--focus-width) solid var(--focus)` with `var(--focus-offset)`.
6. **Capture after and diff.** Every remaining difference must be intended. In the tax platform the only ones were accessibility fixes.
7. **Test.** Copies identical; every theme defines every contract token; every contrast pair passes; no brand layer on a client site; product CSS doesn't redefine a token; pages load the tokens first. Run axe on each page in each theme.

## Gotchas

- **Extracted values can differ by surface.** The tokens took `--surface-2` from the tax admin, but the public site used a different alternate-section colour per theme. Don't override the token: add a product value (`--section-alt: var(--bg)` or `var(--tint)` per theme).
- **Don't borrow a token for its value.** The hero gold equals `--focus-on-dark` in two themes, but it isn't a focus ring; keep it a product value so a theme can change its focus colour safely.
- **Density differs between surfaces.** The admin keeps a 12px card radius, lighter shadows and 15px body text as product overrides with a comment, not new tokens.
- **Field borders.** Inputs bordered with `--line` are about 1.3:1. Use `--control-line` (3:1, WCAG 1.4.11); it's a visible, deliberate change.
- **Emails stay hex.** Email clients don't support CSS custom properties.
- **Computed `color-mix()` serialises as `color(srgb …)`.** Normalise before diffing, or every translucent white shows as a false change.
- **A dark card needs every child coloured.** The tax site's featured service card had a `<button>` that inherited dark text on the dark fill (1.31:1); axe found it during the migration.

## Related

- GemsForge/ui `docs/adopting.md` (token mapping table) and `docs/contrast.md`.
- Tax platform: `docs/architecture/design-tokens.md`, `scripts/sync-design-tokens.ts`, `test/scripts/design-tokens.test.ts`.
