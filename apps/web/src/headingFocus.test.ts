import { describe, expect, it } from 'vitest';
import styles from './styles.css?raw';

/**
 * Guards the heading focus rule (#100). App.tsx focuses `main h1` after every view change so screen
 * readers announce the new page; the outline must only show for keyboard-driven focus. jsdom can't
 * evaluate `:focus-visible`, so the browser behaviour is checked by hand and in the PR evidence.
 */
describe('main heading focus outline (#100)', () => {
  const rules = styles.replace(/\/\*[\s\S]*?\*\//g, '');

  it('does not outline the heading on every programmatic focus', () => {
    expect(rules).not.toMatch(/main h1:focus\s*\{[^}]*outline:\s*3px/);
  });

  it('removes the outline when focus is not keyboard-driven', () => {
    expect(rules).toMatch(/main h1:focus:not\(:focus-visible\)\s*\{[^}]*outline:\s*none/);
  });

  it('keeps a visible indicator for keyboard users', () => {
    expect(rules).toMatch(/main h1:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--focus\)/);
  });
});
