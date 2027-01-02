import { describe, expect, it } from 'vitest';
import fonts from '../../fonts.css?raw';
import schematic from '../../schematic.css?raw';
import check from '../check/check.css?raw';
import decks from '../decks/decks.css?raw';
import styleSheet from '../../styles.css?raw';
import tokens from '../../../../../design/tokens.css?raw';

const styles = styleSheet + check + decks;

/** WCAG contrast between two #rrggbb colors. */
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

/** The custom properties in the first rule whose selector list contains `selector`. */
function block(selector: string): Record<string, string> {
  const start = tokens.indexOf('{', tokens.indexOf(selector));
  const body = tokens.slice(start + 1, tokens.indexOf('}', start));
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));
}

const modes = { light: block('[data-theme="devwiki"] {'), dark: block('[data-theme="devwiki"][data-mode="dark"] {') };

describe('the devwiki theme (#167)', () => {
  it('matches the approved prototype in light and dark', () => {
    expect(modes.light).toMatchObject({ bg: '#FAFCFB', surface: '#FFFFFF', ink: '#16201C', muted: '#4A5852', line: '#D3DDD8', accent: '#1F4D3A', tint: '#DCE8E1' });
    expect(modes.dark).toMatchObject({ bg: '#0E1A15', surface: '#14261E', ink: '#E9F1EC', muted: '#A9C2B6', line: '#2A4136', accent: '#2E6B52', tint: '#1F3A2E' });
  });

  for (const [mode, t] of Object.entries(modes)) {
    it(`keeps text readable and focus visible in ${mode}`, () => {
      for (const bg of [t.bg, t.surface, t['surface-2'], t.tint]) {
        for (const text of ['ink', 'muted', 'accent-text']) expect(contrast(t[text], bg), `${text} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(t.focus, bg), `focus on ${bg}`).toBeGreaterThanOrEqual(3);
      }
      expect(contrast(t['on-accent'], t.accent), 'button text').toBeGreaterThanOrEqual(4.5);
      for (const text of ['text', 'comment', 'keyword', 'string', 'number', 'function', 'type', 'punctuation']) expect(contrast(t[`code-${text}`], t['code-bg']), `code ${text}`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.muted, t['warn-bg']), 'notices').toBeGreaterThanOrEqual(4.5);
    });
  }

  it('styles.css holds no colors of its own and only uses names that exist', () => {
    expect(styles.replace(/\/\*[\s\S]*?\*\//g, '').match(/#[0-9a-f]{3,8}\b/gi) ?? []).toEqual([]);
    const defined = new Set([...(tokens + schematic + styles).matchAll(/--([\w-]+):/g)].map((match) => match[1]));
    const used = [...styles.matchAll(/var\(--([\w-]+)/g)].map((match) => match[1]);
    expect(used.filter((name) => !defined.has(name))).toEqual([]);
  });

  it('keeps the map and cards readable, with the brief\'s own colors (#49)', () => {
    const own = Object.fromEntries([...schematic.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((match) => [match[1], match[2].trim()]));
    expect(own).toMatchObject({ trail: '#F2E15B', 'layer-security': '#E8836F', 'layer-modularity': '#6A9BD6', 'layer-testing': '#8DB84A' });
    for (const t of Object.values(modes)) {
      for (const text of ['on-dark', 'on-dark-muted']) expect(contrast(t[text], t.dark), text).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t['on-dark'], t['dark-hover']), 'part name').toBeGreaterThanOrEqual(4.5);
      for (const line of ['wire', 'trail', 'layer-security', 'layer-modularity', 'layer-testing']) expect(contrast(own[line], t.dark), line).toBeGreaterThanOrEqual(3);
    }
    for (const fill of ['trail', 'layer-testing']) expect(contrast(own['on-trail'], own[fill]), fill).toBeGreaterThanOrEqual(4.5);
    for (const text of ['on-card', 'on-card-muted']) expect(contrast(own[text], own['card-fill']), text).toBeGreaterThanOrEqual(4.5);
    for (const rarity of ['common', 'rare', 'epic', 'legendary']) expect(contrast(own['on-rarity'], own[`rarity-${rarity}`]), rarity).toBeGreaterThanOrEqual(4.5);
  });

  it('takes text, control and spacing sizes from the shared tokens (#173)', () => {
    const scale = block(':root {');
    expect(scale).toMatchObject({ 'fs-body': '14px', 'target-min': '36px', 'target-touch': '44px' });
    const px = (group: string) => Object.entries(scale).filter(([name, value]) => name.startsWith(group) && /^\d+px$/.test(value)).map(([, value]) => value);
    const declared = (property: string) => [...styles.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(new RegExp(`[;{\\s](?:${property})\\s*:\\s*([^;}]+)`, 'g'))].flatMap((match) => match[1].split(/[\s/]+/));
    // A fixed size that equals a token ignores the next change to the library.
    expect(declared('font|font-size').filter((value) => px('fs-').includes(value))).toEqual([]);
    expect(declared('(?:padding|margin)[a-z-]*|(?:row-|column-)?gap').filter((value) => px('space-').includes(value))).toEqual([]);
    expect(declared('min-height').filter((value) => ['36px', '44px'].includes(value))).toEqual([]);
  });

  it('uses only the three brief fonts, served by the app', () => {
    expect([...new Set([...fonts.matchAll(/font-family:'([^']+)'/g)].map((match) => match[1]))]).toEqual(['Bricolage Grotesque', 'Manrope', 'IBM Plex Mono']);
    expect(fonts).not.toMatch(/https?:/);
    expect(modes.light['font-heading']).toMatch(/^'Bricolage Grotesque'/);
  });
});
