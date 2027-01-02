import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { useLoadProjectMap } from '../map/useProjectMap';
import { rateCard } from '../progress/progressSlice';
import { ratingLabels, schedule, whenDue, type CardRating } from '../progress/reviewSchedule';
import { useDueCards } from '../progress/useDueCards';
import { setScreen } from '../wiki/wikiSlice';
import { PartStrip } from './PartStrip';
import { StudyCard } from './StudyCard';

const counted = (count: number) => (count === 1 ? '1 card' : `${count} cards`);

/**
 * The review queue (#52): every card that is due, from all decks, longest due first. "Still learning" makes a card
 * due again at once, which puts it at the end of the queue; the other ratings take it out.
 */
export function ReviewView() {
  const dispatch = useAppDispatch();
  const progress = useAppSelector((state) => state.progress.cards);
  const loading = useAppSelector((state) => state.progress.owner === null || state.stackGraph.status === 'idle' || state.stackGraph.status === 'loading'
    || Object.values(state.map.decks).some((entry) => entry.status === 'loading'));
  const { due, nextDue } = useDueCards();
  const [turn, setTurn] = useState(0);
  const [note, setNote] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const current = due[0];
  const finished = !current && turn > 0;

  useLoadProjectMap();
  // The last card leaves the page with the focus on it, so the heading takes over.
  useEffect(() => {
    if (!finished || !headingRef.current) return;
    headingRef.current.tabIndex = -1;
    headingRef.current.focus();
  }, [finished]);

  function rate(rating: CardRating) {
    const { card } = current;
    const rated = schedule(card.id, rating, progress[card.id], new Date());
    dispatch(rateCard({ cardId: card.id, rating }));
    setNote(`${current.part.name} card ${card.number}: ${ratingLabels[rating]}. It comes back ${rating === 'learning' ? 'in this review' : whenDue(rated, new Date())}.`);
    setTurn(turn + 1);
  }

  const heading = <div className="deck-heading"><h1 className="deck-title" ref={headingRef}>Review</h1>{current && <span>{counted(due.length)} due</span>}</div>;
  if (!current) {
    return <StudyFrame className="deck-view" label="Review">
      <div className="deck-stage">
        {heading}
        <p className="page-lede" role="status">{loading ? 'Gathering your cards…'
          : `${finished ? 'That’s every card for now.' : 'Nothing is due for review.'} ${nextDue ? `Your next card comes back ${whenDue(nextDue, new Date())}.` : 'Rate a few cards in a deck, and they come back here when it’s time.'}`}</p>
        <div><button type="button" className="primary-button" onClick={() => dispatch(setScreen('map'))}>Back to the map</button></div>
      </div>
    </StudyFrame>;
  }

  return (
    <StudyFrame className="deck-view" label="Review" railLabel="Due for review" rail={<>
      <h2 className="deck-set-title">Due for review</h2>
      <ol className="review-queue">{due.map(({ card, part, progress: saved }) => <li key={card.id} className={`rarity-${card.rarity}`} aria-current={card === current.card ? 'true' : undefined}>
        <span aria-hidden="true" className={saved.rating === 'got' ? 'mini-card got' : 'mini-card'} />
        <span><b>{card.question.replace(/`/g, '')}</b><small>{part.name}, {ratingLabels[saved.rating].toLowerCase()}</small></span>
      </li>)}</ol>
      <button type="button" className="secondary-button" onClick={() => dispatch(setScreen('map'))}>Back to the map</button>
    </>}>
      <PartStrip conceptId={current.part.conceptId} />
      <StudyCard card={current.card} partName={current.part.name} turn={turn} focusCard={turn > 0} note={note} onFlip={() => setNote('')} onRate={rate} heading={heading} />
    </StudyFrame>
  );
}
