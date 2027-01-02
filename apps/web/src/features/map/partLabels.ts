import type { PartCoverage } from '../stack/stackCompletion';
import type { ConceptDeck } from '../wiki/types';

/**
 * What a part is called in the learner's stack: the file its cards point to, or the technology that fills it
 * when the cards don't name one. `null` means nothing in the stack fills this part yet.
 */
export function stackLabel(coverage: PartCoverage | undefined, deck: ConceptDeck | null | undefined): string | null {
  if (!coverage || coverage.technologies.length === 0) return null;
  const keys = coverage.technologies.map((technology) => technology.key);
  const file = deck?.cards.flatMap((card) => card.whereYoullFindIt).find((place) => keys.includes(place.stackKey) && place.fileName)?.fileName;
  return file ?? coverage.technologies.map((technology) => technology.label).join(', ');
}
