import { useEffect, useState, type KeyboardEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchConcept, fetchStacks } from '../wiki/contentSlice';
import { chosenStackKeys } from '../wiki/stackTranslation';
import type { WikiConcept } from '../wiki/types';
import { setScreen } from '../wiki/wikiSlice';
import { nextCardIndex, rateCard, ratingLabels, type CardRating } from './deckSlice';
import { FlipCard } from './FlipCard';

/** The Decks screen: one large collectible card to flip and rate, with its set beside it (#50). */
export function DeckView() {
  const dispatch = useAppDispatch();
  const conceptId = useAppSelector((state) => state.wiki.activeTopic);
  const { concept, conceptStatus, conceptError, stacksStatus } = useAppSelector((state) => state.content);

  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);

  if (concept?.id !== conceptId) {
    const failed = conceptStatus === 'failed';
    return <StudyFrame label="Decks"><h1 className="deck-title">{failed ? 'This deck could not be loaded' : 'Opening the deck'}</h1>
      <p className="page-lede" role={failed ? 'alert' : 'status'}>{failed ? conceptError : 'Loading the cards…'}</p>
      {failed && <button type="button" className="primary-button" onClick={() => dispatch(fetchConcept(conceptId))}>Try again</button>}
    </StudyFrame>;
  }
  if (!concept.deck?.cards.length) {
    return <StudyFrame label="Decks"><h1 className="deck-title">{concept.title} deck</h1>
      <p className="empty-state">This part has no cards yet.</p>
      <button type="button" className="secondary-button" onClick={() => dispatch(setScreen('map'))}>Back to the map</button>
    </StudyFrame>;
  }
  return <Deck key={concept.id} concept={concept} />;
}

function Deck({ concept }: { concept: WikiConcept }) {
  const dispatch = useAppDispatch();
  const cards = concept.deck!.cards;
  const ratings = useAppSelector((state) => state.decks.ratings);
  const stack = useAppSelector((state) => state.wiki.stack);
  const stacks = useAppSelector((state) => state.content.stacks);
  const [index, setIndex] = useState(() => nextCardIndex(cards, ratings) ?? 0);
  const [flipped, setFlipped] = useState(false);
  // Counts ratings. It is part of the card's key, so the next card starts face up instead of turning over its answer.
  const [turn, setTurn] = useState(0);
  const [focusCard, setFocusCard] = useState(false);
  const [note, setNote] = useState('');
  const card = cards[index];
  const gotCount = cards.filter((item) => ratings[item.id] === 'got').length;

  function flip() {
    setFlipped(!flipped);
    setNote('');
  }

  function rate(rating: CardRating) {
    dispatch(rateCard({ cardId: card.id, rating }));
    const next = nextCardIndex(cards, { ...ratings, [card.id]: rating }, index);
    setNote(next === null ? `You got every card in the ${concept.title} set.`
      : rating === 'got' ? `Card ${card.number}: Got it.` : `Card ${card.number}: ${ratingLabels[rating]}. It will come back.`);
    setIndex(next ?? index);
    setFlipped(false);
    setTurn(turn + 1);
    setFocusCard(true);
  }

  function pick(target: number) {
    setIndex(target);
    setFlipped(false);
    setFocusCard(false);
    setNote('');
  }

  /** Space flips from anywhere in the study area, not only while the card itself has focus. */
  function flipOnSpace(event: KeyboardEvent) {
    if (event.key !== ' ' || event.repeat || (event.target as Element).closest('button, a')) return;
    event.preventDefault();
    flip();
  }

  return (
    <StudyFrame className="deck-view" label="Decks" railLabel={`${concept.title} set`} rail={<>
      <h2 className="deck-set-title">{concept.title} set</h2>
      <ol className="deck-set">{cards.map((item, itemIndex) => <li key={item.id}>
        <button type="button" className={`deck-set-card rarity-${item.rarity}`} aria-current={itemIndex === index ? 'true' : undefined} onClick={() => pick(itemIndex)}>
          <span aria-hidden="true" className={ratings[item.id] === 'got' ? 'mini-card got' : 'mini-card'} />
          <span><b>{item.question.replace(/`/g, '')}</b><small><span className="card-rarity">{item.rarity}</span>, {ratings[item.id] ? ratingLabels[ratings[item.id]].toLowerCase() : 'not rated'}</small></span>
        </button>
      </li>)}</ol>
      <p className="deck-count">{gotCount} of {cards.length} rated “Got it” this visit.</p>
      <button type="button" className="primary-button" onClick={() => dispatch(setScreen('map'))}>See it on the map</button>
    </>}>
      <div className="deck-stage" onKeyDown={flipOnSpace}>
        <div className="deck-heading"><h1 className="deck-title">{concept.title} deck</h1><span>Card {index + 1} of {cards.length}</span></div>
        <FlipCard key={`${card.id}:${turn}`} card={card} partName={concept.title} flipped={flipped} onFlip={flip} focusOnMount={focusCard}
          stackLabel={(key) => stacks.find((option) => option.key === key)?.label ?? key} ownStackKeys={chosenStackKeys(stack)} />
        <div className="deck-rating">
          {flipped ? <div role="group" aria-label="How well did you know it?">
            {(Object.keys(ratingLabels) as CardRating[]).map((rating) => <button type="button" key={rating} className={rating === 'got' ? 'secondary-button rate-got' : 'secondary-button'} onClick={() => rate(rating)}>{ratingLabels[rating]}</button>)}
          </div> : !note && <span>Select the card or press Space to flip it.</span>}
          <span role="status">{note}</span>
        </div>
      </div>
    </StudyFrame>
  );
}
