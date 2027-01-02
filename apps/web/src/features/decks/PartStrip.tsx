import { Fragment, useEffect, useRef } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { statusWords } from '../map/mapProgress';
import { useProjectMap } from '../map/useProjectMap';
import { openDeck } from '../wiki/wikiSlice';

/** A small version of the schematic above the card: where this deck sits, and the way to the others (#50). */
export function PartStrip({ conceptId }: { conceptId: string }) {
  const dispatch = useAppDispatch();
  const { parts, statuses } = useProjectMap();
  const stripRef = useRef<HTMLElement>(null);

  // On a phone the strip is wider than the screen, so it opens at the current part.
  useEffect(() => {
    const strip = stripRef.current;
    const current = strip?.querySelector('[aria-current]');
    if (!strip || !current) return;
    const [view, box] = [strip.getBoundingClientRect(), current.getBoundingClientRect()];
    strip.scrollLeft += box.left + box.width / 2 - (view.left + view.width / 2);
  }, [conceptId, parts.length]);

  if (!parts.length) return null;
  return (
    <nav className="part-strip" aria-label="Decks by part" ref={stripRef}>
      <div>{parts.map((part, index) => <Fragment key={part.id}>
        {index > 0 && <span aria-hidden="true" className={statuses[parts[index - 1].id] === 'studied' ? 'strip-wire strip-wire-lit' : 'strip-wire'} />}
        <button type="button" className={`part-box part-${statuses[part.id]}`} aria-current={part.conceptId === conceptId ? 'true' : undefined}
          aria-label={`${part.name}: ${statusWords[statuses[part.id]]}`} onClick={() => { if (part.conceptId !== conceptId) dispatch(openDeck(part.conceptId)); }}>{part.name}</button>
      </Fragment>)}</div>
    </nav>
  );
}
