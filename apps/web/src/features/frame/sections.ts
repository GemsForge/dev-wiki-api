import type { WikiScreen } from '../wiki/wikiSlice';

/** The three places in the learning loop, as named in the header. */
export type StudySection = 'map' | 'decks' | 'check';

/** Which header tab the current screen belongs to. Concept overviews belong to the map, and a guide to its deck; the account and review screens to none. */
export function currentSection(screen: WikiScreen): StudySection | null {
  if (screen === 'account' || screen === 'review') return null;
  if (screen === 'check') return 'check';
  return screen === 'deck' || screen === 'learning' || screen === 'topic' ? 'decks' : 'map';
}
