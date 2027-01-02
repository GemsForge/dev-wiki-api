import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchDeck, selectPart } from '../map/mapSlice';
import { useLoadProjectMap, useProjectMap } from '../map/useProjectMap';
import { guest, rateCard } from '../progress/progressSlice';
import { isDue, ratingLabels, schedule, whenDue, type CardRating } from '../progress/reviewSchedule';
import { resolveConceptAction } from '../wiki/guideSelection';
import type { ConceptCard } from '../wiki/types';
import { useOpenStudy } from '../wiki/useOpenStudy';
import { setScreen } from '../wiki/wikiSlice';
import { nextCardIndex } from './nextCard';
import { PartStrip } from './PartStrip';
import { StudyCard } from './StudyCard';

/** The Decks screen: one large collectible card to flip and rate, with its set beside it (#50). */
export function DeckView() {
  const dispatch = useAppDispatch();
  const conceptId = useAppSelector((state) => state.wiki.activeTopic);
  const entry = useAppSelector((state) => state.map.decks[conceptId]);
  const conceptTitle = useAppSelector((state) => state.content.concepts.find((concept) => concept.id === conceptId)?.title);
  const partName = useProjectMap().parts.find((part) => part.conceptId === conceptId)?.name ?? conceptTitle ?? 'Card';

  useLoadProjectMap();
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
  const progress = useAppSelector((state) => state.progress.cards);
  const inBrowser = useAppSelector((state) => state.progress.owner === guest);
  const concepts = useAppSelector((state) => state.content.concepts);
  const { parts, partStack } = useProjectMap();
  const { openGuide } = useOpenStudy();
  const part = parts.find((item) => item.conceptId === conceptId);
  const concept = concepts.find((item) => item.id === conceptId);
  const hasGuide = concept && resolveConceptAction(concept, partStack(part?.id)).kind === 'guide';
  const [index, setIndex] = useState(() => nextCardIndex(cards, progress) ?? 0);
  const [turn, setTurn] = useState(0);
  const [focusCard, setFocusCard] = useState(false);
  const [note, setNote] = useState('');
  const card = cards[index];
  const gotCount = cards.filter((item) => progress[item.id]?.rating === 'got').length;
  const now = new Date();

  function rate(rating: CardRating) {
    const rated = schedule(card.id, rating, progress[card.id], new Date());
    dispatch(rateCard({ cardId: card.id, rating }));
    const next = nextCardIndex(cards, { ...progress, [card.id]: rated }, index);
    // The set is done, so "you are here" on the map moves on to the next part.
    if (next === null) dispatch(selectPart(null));
    setNote(next === null ? `You got every card in the ${partName} set. This one comes back ${whenDue(rated, new Date())}.`
      : rating === 'got' ? `Card ${card.number}: Got it. It comes back ${whenDue(rated, new Date())}.` : `Card ${card.number}: ${ratingLabels[rating]}. It will come back.`);
    setIndex(next ?? index);
    setTurn(turn + 1);
    setFocusCard(true);
  }

  function pick(target: number) {
    setIndex(target);
    setTurn(turn + 1);
    setFocusCard(false);
    setNote('');
  }

  function describe(cardId: string) {
    const saved = progress[cardId];
    if (!saved) return 'not rated';
    return `${ratingLabels[saved.rating].toLowerCase()}${saved.rating === 'got' && isDue(saved, now) ? ', due for review' : ''}`;
  }

  return (
    <StudyFrame className="deck-view" label="Decks" railLabel={`${partName} set`} rail={<>
      <h2 className="deck-set-title">{partName} set</h2>
      <ol className="deck-set">{cards.map((item, itemIndex) => <li key={item.id}>
        <button type="button" className={`deck-set-card rarity-${item.rarity}`} aria-current={itemIndex === index ? 'true' : undefined} onClick={() => pick(itemIndex)}>
          <span aria-hidden="true" className={progress[item.id]?.rating === 'got' ? 'mini-card got' : 'mini-card'} />
          <span><b>{item.question.replace(/`/g, '')}</b><small><span className="card-rarity">{item.rarity}</span>, {describe(item.id)}</small></span>
        </button>
      </li>)}</ol>
      <p className="deck-count">{gotCount} of {cards.length} rated “Got it”. Ratings are kept in {inBrowser ? 'this browser' : 'your account'}.</p>
      <button type="button" className="primary-button" onClick={() => { if (part) dispatch(selectPart(part.id)); dispatch(setScreen('map')); }}>See it on the map</button>
      <button type="button" className="secondary-button" onClick={() => dispatch(setScreen('check'))}>Check what you know</button>
      <button type="button" className="text-button" onClick={() => openGuide(conceptId, partStack(part?.id))}>{hasGuide ? 'Read the guide' : 'Read the overview'}</button>
    </>}>
      <PartStrip conceptId={conceptId} />
      <StudyCard card={card} partName={partName} turn={turn} focusCard={focusCard} note={note} onFlip={() => setNote('')} onRate={rate}
        heading={<div className="deck-heading"><h1 className="deck-title">{partName} deck</h1><span>Card {index + 1} of {cards.length}</span></div>} />
    </StudyFrame>
  );
}
