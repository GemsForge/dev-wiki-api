import type { ProjectMapPart } from '../stack/types';
import type { WikiConceptSummary } from '../wiki/types';

export type PartStatus = 'studied' | 'next' | 'not-started';

/**
 * The one place the map reads progress from. A part counts as studied once its guide or overview has been
 * opened this visit; the card decks (#50) and saved progress (#52) can change that rule here.
 */
export function partStatuses(
  parts: ProjectMapPart[],
  concepts: WikiConceptSummary[],
  studied: Record<string, true>,
): Record<string, PartStatus> {
  const isStudied = (part: ProjectMapPart) => studied[part.conceptId] === true
    || (concepts.find((concept) => concept.id === part.conceptId)?.guideAvailability ?? [])
      .some((guide) => guide.topicSlug !== undefined && studied[guide.topicSlug] === true);
  const next = parts.find((part) => !isStudied(part));
  return Object.fromEntries(parts.map((part) => [part.id, isStudied(part) ? 'studied' : part === next ? 'next' : 'not-started']));
}
