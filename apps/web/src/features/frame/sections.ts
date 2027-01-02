import type { WikiScreen } from '../wiki/wikiSlice';

/** The three places in the learning loop, as named in the header. */
export type StudySection = 'map' | 'decks' | 'check';

/** Which header tab the current screen belongs to. Concept overviews belong to the map. */
export function currentSection(screen: WikiScreen, activeMode: 'read' | 'quiz' | 'practice'): StudySection {
  if (screen === 'deck') return 'decks';
  if (screen !== 'learning' && screen !== 'topic') return 'map';
  return activeMode === 'quiz' ? 'check' : 'decks';
}
