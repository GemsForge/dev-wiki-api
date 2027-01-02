import type { CardRating } from '../decks/deckSlice';
import type { ProjectMapPart } from '../stack/types';
import type { WikiConceptSummary } from '../wiki/types';
import type { MapState } from './mapSlice';

export type PartStatus = 'studied' | 'next' | 'not-started';

export const statusWords: Record<PartStatus, string> = { studied: 'studied', next: 'next up', 'not-started': 'not started' };

/**
 * The one place the map and the deck strip read progress from. A part counts as studied once every card in
 * its deck is rated "Got it" (#50). A part without cards counts once its guide or overview has been opened.
 * Saved progress (#52) can supply both later.
 */
export function partStatuses(
  parts: ProjectMapPart[],
  concepts: WikiConceptSummary[],
  { decks, studied }: Pick<MapState, 'decks' | 'studied'>,
  ratings: Record<string, CardRating>,
): Record<string, PartStatus> {
  const isStudied = (part: ProjectMapPart) => {
    const entry = decks[part.conceptId];
    if (entry?.status !== 'succeeded') return false;
    if (entry.deck?.cards.length) return entry.deck.cards.every((card) => ratings[card.id] === 'got');
    return studied[part.conceptId] === true
      || (concepts.find((concept) => concept.id === part.conceptId)?.guideAvailability ?? [])
        .some((guide) => guide.topicSlug !== undefined && studied[guide.topicSlug] === true);
  };
  const next = parts.find((part) => !isStudied(part));
  return Object.fromEntries(parts.map((part) => [part.id, isStudied(part) ? 'studied' : part === next ? 'next' : 'not-started']));
}
