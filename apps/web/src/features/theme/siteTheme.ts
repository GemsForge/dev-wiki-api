import { DEFAULT_SITE_THEME, SITE_THEME_IDS, type SiteThemeId } from './siteThemes';

/**
 * Follows the theme the owner picks in GemsForge Studio (#99): one picker
 * controls the portfolio Studio and the Dev Wiki.
 *
 * - Source: the portfolio's public, read-only `GET /api/public/site-theme`
 *   (GemsForge/professional-portfolio#308), which answers `{ theme }`.
 *   Override the address with `VITE_SITE_THEME_URL`.
 * - The last theme read is kept in localStorage (`dev-wiki-site-theme`), and
 *   `index.html` applies it before the first paint, so there is no flash.
 * - Anything unexpected (offline, an old portfolio without the endpoint, an
 *   unknown name) keeps the remembered theme, or Forest.
 */
export const siteThemeStorageKey = 'dev-wiki-site-theme';
export const SITE_THEME_URL: string =
  import.meta.env.VITE_SITE_THEME_URL ?? 'https://www.gemsforge.com/api/public/site-theme';

/** Narrows an unknown value to one of the five site themes. */
export function isSiteThemeId(value: unknown): value is SiteThemeId {
  return typeof value === 'string' && (SITE_THEME_IDS as readonly string[]).includes(value);
}

/** The remembered theme, or the default when nothing valid is stored. */
export function readStoredSiteTheme(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): SiteThemeId {
  try {
    const stored = storage?.getItem(siteThemeStorageKey);
    if (isSiteThemeId(stored)) return stored;
  } catch {
    // Storage can be unavailable (private mode); fall back to the default.
  }
  return DEFAULT_SITE_THEME;
}

/** Puts the theme on `<html data-site-theme>`, which site-themes.css reads, and remembers it. */
export function applySiteTheme(theme: SiteThemeId, root: HTMLElement = document.documentElement): void {
  root.dataset.siteTheme = theme;
  try {
    localStorage.setItem(siteThemeStorageKey, theme);
  } catch {
    // The theme still applies for this page.
  }
}

/**
 * Reads the Studio's theme and applies it. Returns the theme now in use.
 * Never throws: on any failure the remembered (or default) theme stays.
 */
export async function syncSiteTheme(fetcher: typeof fetch = fetch, url: string = SITE_THEME_URL): Promise<SiteThemeId> {
  const fallback = readStoredSiteTheme();
  try {
    const response = await fetcher(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(5000) });
    if (!response.ok) return fallback;
    const body = (await response.json()) as { theme?: unknown };
    if (!isSiteThemeId(body?.theme)) return fallback;
    applySiteTheme(body.theme);
    return body.theme;
  } catch {
    return fallback;
  }
}

/** Matches the browser bar (`<meta name="theme-color">`) to the page colour of the current theme and mode. */
export function updateThemeColor(): void {
  const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  if (paper) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper);
}
