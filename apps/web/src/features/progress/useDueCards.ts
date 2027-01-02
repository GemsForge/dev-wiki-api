import { useEffect, useState } from 'react';
import { useAppSelector } from '../../app/hooks';
import { useProjectMap } from '../map/useProjectMap';
import type { ProjectMapPart } from '../stack/types';
import type { ConceptCard } from '../wiki/types';
import { isDue, type CardProgress } from './reviewSchedule';

export interface DueCard { card: ConceptCard; part: ProjectMapPart; progress: CardProgress }

/**
 * The cards to review now, across every deck on the map, longest due first. A rated card that no deck has any more
 * is left out. `nextDue` is the first one to come back when nothing is due yet.
 */
export function useDueCards(): { due: DueCard[]; nextDue: CardProgress | null } {
  const decks = useAppSelector((state) => state.map.decks);
  const progress = useAppSelector((state) => state.progress.cards);
  const { parts } = useProjectMap();

  // Cards also come due while the page is open.
  const [, refresh] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => refresh((count) => count + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const now = new Date();
  const rated = parts
    .flatMap((part) => (decks[part.conceptId]?.deck?.cards ?? []).flatMap((card) => (progress[card.id] ? [{ card, part, progress: progress[card.id] }] : [])))
    .sort((a, b) => Date.parse(a.progress.dueAt) - Date.parse(b.progress.dueAt));
  const due = rated.filter((item) => isDue(item.progress, now));
  return { due, nextDue: due.length ? null : rated[0]?.progress ?? null };
}
