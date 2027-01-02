import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ConceptCard } from '../wiki/types';

/** How well the learner knew a card, in the order the buttons show. */
export type CardRating = 'learning' | 'almost' | 'got';

export const ratingLabels: Record<CardRating, string> = { learning: 'Still learning', almost: 'Almost', got: 'Got it' };

interface DeckState {
  /** The latest rating per card ID. Kept for the current visit until saved progress exists (#52). */
  ratings: Record<string, CardRating>;
}

const initialState: DeckState = { ratings: {} };

const deckSlice = createSlice({
  name: 'decks',
  initialState,
  reducers: {
    rateCard(state, action: PayloadAction<{ cardId: string; rating: CardRating }>) {
      state.ratings[action.payload.cardId] = action.payload.rating;
    },
  },
});

export const { rateCard } = deckSlice.actions;
export const deckReducer = deckSlice.reducer;

/** The next card to study: the first one after `from` that isn't "Got it" yet, going round the deck. Null when all are. */
export function nextCardIndex(cards: ConceptCard[], ratings: Record<string, CardRating>, from = -1): number | null {
  for (let step = 1; step <= cards.length; step += 1) {
    const index = (from + step) % cards.length;
    if (ratings[cards[index].id] !== 'got') return index;
  }
  return null;
}
