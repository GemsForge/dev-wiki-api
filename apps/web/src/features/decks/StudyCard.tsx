import { useEffect, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ratingLabels, type CardRating } from '../progress/reviewSchedule';
import { useHidesOtherStacks, useOwnStackKeys } from '../stack/useOwnStackKeys';
import { fetchStacks } from '../wiki/contentSlice';
import type { ConceptCard } from '../wiki/types';
import { FlipCard } from './FlipCard';

interface StudyCardProps {
  heading: ReactNode;
  card: ConceptCard;
  partName: string;
  /** Goes up with every rating or pick, so the next card starts face up instead of turning over its answer. */
  turn: number;
  focusCard: boolean;
  /** What happened to the card before this one. */
  note: string;
  onFlip: () => void;
  onRate: (rating: CardRating) => void;
}

/** One card to flip and rate. Decks (#50) and Review (#52) share it. */
export function StudyCard({ heading, card, partName, turn, focusCard, note, onFlip, onRate }: StudyCardProps) {
  const dispatch = useAppDispatch();
  const { stacks, stacksStatus } = useAppSelector((state) => state.content);
  const ownStackKeys = useOwnStackKeys();
  const ownStackOnly = useHidesOtherStacks();
  const cardKey = `${card.id}:${turn}`;
  const [flippedKey, setFlippedKey] = useState('');
  const flipped = flippedKey === cardKey;

  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);

  function flip() {
    setFlippedKey(flipped ? '' : cardKey);
    onFlip();
  }

  /** Space flips from anywhere in the study area, not only while the card itself has focus. */
  function flipOnSpace(event: KeyboardEvent) {
    if (event.key !== ' ' || event.repeat || (event.target as Element).closest('button, a')) return;
    event.preventDefault();
    flip();
  }

  return (
    <div className="deck-stage" onKeyDown={flipOnSpace}>
      {heading}
      <FlipCard key={cardKey} card={card} partName={partName} flipped={flipped} onFlip={flip} focusOnMount={focusCard}
        stackLabel={(key) => stacks.find((option) => option.key === key)?.label ?? key} ownStackKeys={ownStackKeys} ownStackOnly={ownStackOnly} />
      <div className="deck-rating">
        {flipped ? <div role="group" aria-label="How well did you know it?">
          {(Object.keys(ratingLabels) as CardRating[]).map((rating) => <button type="button" key={rating} className={rating === 'got' ? 'secondary-button rate-got' : 'secondary-button'} onClick={() => onRate(rating)}>{ratingLabels[rating]}</button>)}
        </div> : !note && <span>Select the card<span className="space-hint"> or press Space</span> to flip it.</span>}
        <span role="status">{note}</span>
      </div>
    </div>
  );
}
