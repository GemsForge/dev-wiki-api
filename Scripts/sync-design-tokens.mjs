/**
 * Copies the devwiki theme from a GemsForge/ui checkout into `design/tokens.css` (#167).
 *
 * - Source of truth: `packages/tokens/tokens/themes/devwiki.json` in GemsForge/ui, built to
 *   `packages/tokens/dist/themes/devwiki.css`. Change a color there, never in the copy.
 * - Why a copy: the app builds without a token for the private package registry. See
 *   `docs/reference/Design-Tokens-Adoption.md`.
 *
 * Usage, from the repository root:
 *   node Scripts/sync-design-tokens.mjs ../ui          # write the copy
 *   node Scripts/sync-design-tokens.mjs ../ui --check  # exit 1 when the copy is out of date
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const check = args.includes('--check');
const source = args.find((arg) => !arg.startsWith('--'));
if (!source) {
  console.error('Usage: node Scripts/sync-design-tokens.mjs <path-to-GemsForge-ui> [--check]');
  process.exit(1);
}

const target = 'design/tokens.css';
const tokens = resolve(source, 'packages/tokens');
const { version } = JSON.parse(readFileSync(resolve(tokens, 'package.json'), 'utf8'));
const theme = readFileSync(resolve(tokens, 'dist/themes/devwiki.css'), 'utf8');
const commit = execFileSync('git', ['-C', source, 'rev-parse', '--short=7', 'HEAD'], { encoding: 'utf8' }).trim();
const header = `/* Copied by Scripts/sync-design-tokens.mjs from GemsForge/ui ${commit} (@gemsforge/tokens ${version}, devwiki theme). Do not edit by hand. */\n`;

if (check) {
  // Compare the theme itself: a newer GemsForge/ui commit that leaves the theme alone isn't drift.
  const current = readFileSync(target, 'utf8');
  if (current.slice(current.indexOf('\n') + 1) !== theme) {
    console.error(`${target} is out of date. Run: node Scripts/sync-design-tokens.mjs ${source}`);
    process.exit(1);
  }
  console.log(`${target} matches @gemsforge/tokens ${version}.`);
} else {
  writeFileSync(target, header + theme);
  console.log(`Wrote ${target} from @gemsforge/tokens ${version} (${commit}).`);
}
