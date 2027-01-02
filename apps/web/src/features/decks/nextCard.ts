import type { CardProgressMap } from '../progress/reviewSchedule';
import type { ConceptCard } from '../wiki/types';

/** The next card to study: the first one after `from` that isn't "Got it" yet, going round the deck. Null when all are. */
export function nextCardIndex(cards: ConceptCard[], progress: CardProgressMap, from = -1): number | null {
  for (let step = 1; step <= cards.length; step += 1) {
    const index = (from + step) % cards.length;
    if (progress[cards[index].id]?.rating !== 'got') return index;
  }
  return null;
}
