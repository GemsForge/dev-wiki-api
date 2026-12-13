import { afterEach, describe, expect, it } from 'vitest';
import { applySiteTheme, readStoredSiteTheme, siteThemeStorageKey, syncSiteTheme } from './siteTheme';
import { DEFAULT_SITE_THEME, SITE_THEMES, SITE_THEME_IDS } from './siteThemes';
import styles from '../../styles.css?raw';
import themes from '../../site-themes.css?raw';

/** WCAG relative luminance contrast between two #rrggbb colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const json = (body: unknown, ok = true) => (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.siteTheme;
});

describe('following the GemsForge Studio theme (#99)', () => {
  it('applies and remembers the Studio theme', async () => {
    expect(await syncSiteTheme(json({ theme: 'ocean' }), 'https://example.test/theme')).toBe('ocean');
    expect(document.documentElement.dataset.siteTheme).toBe('ocean');
    expect(localStorage.getItem(siteThemeStorageKey)).toBe('ocean');
  });

  it('keeps the remembered theme when the portfolio is unreachable or answers nonsense', async () => {
    applySiteTheme('sunset');
    const offline = (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch;
    expect(await syncSiteTheme(offline, 'https://example.test/theme')).toBe('sunset');
    expect(await syncSiteTheme(json({ theme: 'neon' }), 'https://example.test/theme')).toBe('sunset');
    expect(await syncSiteTheme(json({}, false), 'https://example.test/theme')).toBe('sunset');
    expect(document.documentElement.dataset.siteTheme).toBe('sunset');
  });

  it('falls back to Forest with nothing valid stored', () => {
    expect(readStoredSiteTheme()).toBe(DEFAULT_SITE_THEME);
    localStorage.setItem(siteThemeStorageKey, 'neon');
    expect(readStoredSiteTheme()).toBe('forest');
  });
});

describe('the copied site-theme catalog', () => {
  it('has the five portfolio themes', () => {
    expect([...SITE_THEME_IDS]).toEqual(['forest', 'ocean', 'sunset', 'amethyst', 'midnight']);
  });

  for (const theme of SITE_THEMES) for (const mode of ['light', 'dark'] as const) {
    it(`${theme.label} ${mode} keeps text readable and focus visible`, () => {
      const p = theme[mode];
      for (const bg of [p.bg, p.surface, p.surface2]) {
        expect(contrast(p.ink, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(p.muted, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(p.goldInk, bg), 'gold labels and kickers').toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(p.bg, p.accent), 'button text on accent').toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.accent, p.surface), 'accent text and links').toBeGreaterThanOrEqual(4.5);
      expect(contrast(p.focus, p.bg), 'focus ring').toBeGreaterThanOrEqual(3);
      expect(contrast(p.codeInk, p.codeBg), 'code').toBeGreaterThanOrEqual(4.5);
    });
  }

  it('styles.css holds no colours of its own, and every theme has CSS', () => {
    expect(styles.match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
    for (const id of SITE_THEME_IDS) {
      expect(themes).toContain(`:root[data-site-theme='${id}'] {`);
      expect(themes).toContain(`:root[data-site-theme='${id}'][data-theme='light'] {`);
    }
    expect(styles).toMatch(/--serif: Georgia/);
    expect(styles).toMatch(/\.primary-button \{[^}]*border-radius:var\(--radius-pill\)/);
    expect(styles).toMatch(/\.component-card \{[^}]*border-radius:var\(--radius-card\)/);
    // Panels and the stack pill too (QA-PP, #99): setup and continue panels, the API notice, the context file tile.
    expect(styles).toMatch(/\.setup-panel \{[^}]*border-radius: var\(--radius-card\)/);
    expect(styles).toMatch(/\.continue-panel \{[^}]*border-radius:var\(--radius-card\)/);
    expect(styles).toMatch(/\.api-notice \{[^}]*border-radius:0 var\(--radius-card\) var\(--radius-card\) 0/);
    expect(styles).toMatch(/\.context-file \{[^}]*border-radius:var\(--radius-ctl\)/);
    expect(styles).toMatch(/\.stack-label \{[^}]*border-radius:var\(--radius-pill\)/);
    for (const sel of ['task-prompt', 'translation-panel']) expect(styles).toMatch(new RegExp(`\\.${sel} \\{[^}]*border-radius:var\\(--radius-card\\)`));
    for (const sel of ['feedback', 'hint-box']) expect(styles).toMatch(new RegExp(`\\.${sel} \\{[^}]*border-radius:0 var\\(--radius-card\\) var\\(--radius-card\\) 0`));
    expect(styles).toMatch(/\.example-picker select \{[^}]*border-radius:var\(--radius-ctl\)/);
    // Code keeps a small radius, as on the portfolio (code blocks stay 4px).
    expect(styles).toMatch(/\.code-sample \{[^}]*border-radius:0 4px 4px 0/);
    expect(styles).toMatch(/\.answer-option \{[^}]*border-radius:var\(--radius-ctl\)/);
  });
});
