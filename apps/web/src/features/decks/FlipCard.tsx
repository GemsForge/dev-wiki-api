import { useEffect, useRef } from 'react';
import { InlineCodeText } from '../wiki/InlineCodeText';
import { noExampleYet } from '../wiki/stackTranslation';
import type { ConceptCard } from '../wiki/types';

interface FlipCardProps {
  card: ConceptCard;
  /** The part the card belongs to, shown in its title band. */
  partName: string;
  flipped: boolean;
  onFlip: () => void;
  /** Move focus to the card when it appears, so the learner can keep going with the keyboard. */
  focusOnMount: boolean;
  stackLabel: (key: string) => string;
  /** Technology keys in the learner's own stack. */
  ownStackKeys: string[];
  /** Leaves out the places in other stacks (#48). */
  ownStackOnly: boolean;
}

function Band({ card, partName }: { card: ConceptCard; partName: string }) {
  return <span className="card-band"><span>{partName}</span><span className="card-number">#{String(card.number).padStart(2, '0')}</span></span>;
}

/**
 * One collectible card: the question on the front, the answer on the back (#50). The side facing away
 * is `inert`, so neither the keyboard nor a screen reader can reach it before the card is flipped.
 */
export function FlipCard({ card, partName, flipped, onFlip, focusOnMount, stackLabel, ownStackKeys, ownStackOnly }: FlipCardProps) {
  const frontRef = useRef<HTMLButtonElement>(null);
  const answerRef = useRef<HTMLParagraphElement>(null);
  const previouslyFlipped = useRef(flipped);
  const places = card.whereYoullFindIt.filter((place) => !ownStackOnly || ownStackKeys.includes(place.stackKey));

  useEffect(() => {
    if (focusOnMount) frontRef.current?.focus();
  }, [focusOnMount]);

  // The side that had focus is now inert, so focus follows the card round to what the learner asked for.
  useEffect(() => {
    if (previouslyFlipped.current === flipped) return;
    previouslyFlipped.current = flipped;
    (flipped ? answerRef.current : frontRef.current)?.focus({ preventScroll: true });
  }, [flipped]);

  return (
    <div className={`flip-card rarity-${card.rarity}${flipped ? ' flipped' : ''}`}>
      <div className="flip-card-turn">
        <button ref={frontRef} type="button" className="card-side card-front" inert={flipped} onClick={onFlip}>
          <Band card={card} partName={partName} />
          <span className="card-question"><InlineCodeText text={card.question} /></span>
          <span className="card-foot"><span>Think of your answer, then flip</span><span className="card-rarity">{card.rarity}</span></span>
        </button>
        <div className="card-side card-back" role="group" aria-label="Back of the card" inert={!flipped}>
          <Band card={card} partName={partName} />
          <div className="card-body">
            <p className="card-answer" ref={answerRef} tabIndex={-1}><InlineCodeText text={card.answer} /></p>
            <ol className="card-flow" aria-label="How it flows">{card.flowSteps.map((step) => <li key={step}>{step}</li>)}</ol>
            <div className="card-places">
              <h2>Where you’ll find it</h2>
              {places.length > 0 ? <ul>{places.map((place) => {
                const own = ownStackKeys.includes(place.stackKey);
                return <li key={`${place.stackKey}:${place.location}`} className={own ? 'own-stack' : undefined}>
                  <span className="place-stack">{stackLabel(place.stackKey)}{own && <b>Your stack</b>}</span>
                  {place.fileName && <span className="place-file">{place.fileName}</span>}
                  <span className="place-location"><InlineCodeText text={place.location} /></span>
                </li>;
              })}</ul> : <p>{noExampleYet(ownStackKeys)}.</p>}
            </div>
            <button type="button" className="card-flip-back" onClick={onFlip}>Flip back</button>
          </div>
        </div>
      </div>
    </div>
  );
}
