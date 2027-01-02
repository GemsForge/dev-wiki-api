import { useEffect, useState, type KeyboardEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchDeck, selectPart } from '../map/mapSlice';
import { useLoadProjectMap, useProjectMap } from '../map/useProjectMap';
import { fetchStacks } from '../wiki/contentSlice';
import { resolveConceptAction } from '../wiki/guideSelection';
import { chosenStackKeys } from '../wiki/stackTranslation';
import type { ConceptCard } from '../wiki/types';
import { useOpenStudy } from '../wiki/useOpenStudy';
import { setScreen } from '../wiki/wikiSlice';
import { nextCardIndex, rateCard, ratingLabels, type CardRating } from './deckSlice';
import { FlipCard } from './FlipCard';
import { PartStrip } from './PartStrip';

/** The Decks screen: one large collectible card to flip and rate, with its set beside it (#50). */
export function DeckView() {
  const dispatch = useAppDispatch();
  const conceptId = useAppSelector((state) => state.wiki.activeTopic);
  const entry = useAppSelector((state) => state.map.decks[conceptId]);
  const stacksStatus = useAppSelector((state) => state.content.stacksStatus);
  const conceptTitle = useAppSelector((state) => state.content.concepts.find((concept) => concept.id === conceptId)?.title);
  const partName = useProjectMap().parts.find((part) => part.conceptId === conceptId)?.name ?? conceptTitle ?? 'Card';

  useLoadProjectMap();
  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);
  useEffect(() => { dispatch(fetchDeck(conceptId)); }, [dispatch, conceptId]);

  const cards = entry?.deck?.cards ?? [];
  if (cards.length) return <Deck key={conceptId} conceptId={conceptId} cards={cards} partName={partName} />;

  const failed = entry?.status === 'failed';
  const empty = entry?.status === 'succeeded';
  return <StudyFrame className="deck-view" label="Decks">
    <PartStrip conceptId={conceptId} />
    <h1 className="deck-title">{failed ? 'This deck could not be loaded' : empty ? `${partName} deck` : 'Opening the deck'}</h1>
    <p className="page-lede" role={failed ? 'alert' : 'status'}>{failed ? 'Could not load these cards. Check your connection and try again.' : empty ? 'This part has no cards yet.' : 'Loading the cards…'}</p>
    {failed && <button type="button" className="primary-button" onClick={() => dispatch(fetchDeck(conceptId))}>Try again</button>}
    {empty && <button type="button" className="secondary-button" onClick={() => dispatch(setScreen('map'))}>Back to the map</button>}
  </StudyFrame>;
}

function Deck({ conceptId, cards, partName }: { conceptId: string; cards: ConceptCard[]; partName: string }) {
  const dispatch = useAppDispatch();
  const ratings = useAppSelector((state) => state.decks.ratings);
  const stack = useAppSelector((state) => state.wiki.stack);
  const { stacks, concepts } = useAppSelector((state) => state.content);
  const { parts, coverageOf, partStack } = useProjectMap();
  const { openGuide } = useOpenStudy();
  const part = parts.find((item) => item.conceptId === conceptId);
  const concept = concepts.find((item) => item.id === conceptId);
  const hasGuide = concept && resolveConceptAction(concept, partStack(part?.id)).kind === 'guide';
  // The learner's picks, and what those bring with them, as the map labels its parts.
  const ownStackKeys = [...chosenStackKeys(stack), ...(coverageOf(part?.id)?.technologies.map((technology) => technology.key) ?? [])];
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
    // The set is done, so "you are here" on the map moves on to the next part.
    if (next === null) dispatch(selectPart(null));
    setNote(next === null ? `You got every card in the ${partName} set.`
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
    <StudyFrame className="deck-view" label="Decks" railLabel={`${partName} set`} rail={<>
      <h2 className="deck-set-title">{partName} set</h2>
      <ol className="deck-set">{cards.map((item, itemIndex) => <li key={item.id}>
        <button type="button" className={`deck-set-card rarity-${item.rarity}`} aria-current={itemIndex === index ? 'true' : undefined} onClick={() => pick(itemIndex)}>
          <span aria-hidden="true" className={ratings[item.id] === 'got' ? 'mini-card got' : 'mini-card'} />
          <span><b>{item.question.replace(/`/g, '')}</b><small><span className="card-rarity">{item.rarity}</span>, {ratings[item.id] ? ratingLabels[ratings[item.id]].toLowerCase() : 'not rated'}</small></span>
        </button>
      </li>)}</ol>
      <p className="deck-count">{gotCount} of {cards.length} rated “Got it” this visit.</p>
      <button type="button" className="primary-button" onClick={() => { if (part) dispatch(selectPart(part.id)); dispatch(setScreen('map')); }}>See it on the map</button>
      <button type="button" className="secondary-button" onClick={() => dispatch(setScreen('check'))}>Check what you know</button>
      <button type="button" className="text-button" onClick={() => openGuide(conceptId, partStack(part?.id))}>{hasGuide ? 'Read the guide' : 'Read the overview'}</button>
    </>}>
      <PartStrip conceptId={conceptId} />
      <div className="deck-stage" onKeyDown={flipOnSpace}>
        <div className="deck-heading"><h1 className="deck-title">{partName} deck</h1><span>Card {index + 1} of {cards.length}</span></div>
        <FlipCard key={`${card.id}:${turn}`} card={card} partName={partName} flipped={flipped} onFlip={flip} focusOnMount={focusCard}
          stackLabel={(key) => stacks.find((option) => option.key === key)?.label ?? key} ownStackKeys={ownStackKeys} />
        <div className="deck-rating">
          {flipped ? <div role="group" aria-label="How well did you know it?">
            {(Object.keys(ratingLabels) as CardRating[]).map((rating) => <button type="button" key={rating} className={rating === 'got' ? 'secondary-button rate-got' : 'secondary-button'} onClick={() => rate(rating)}>{ratingLabels[rating]}</button>)}
          </div> : !note && <span>Select the card<span className="space-hint"> or press Space</span> to flip it.</span>}
          <span role="status">{note}</span>
        </div>
      </div>
    </StudyFrame>
  );
}
