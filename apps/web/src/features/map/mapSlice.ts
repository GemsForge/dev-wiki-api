import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { apiBaseUrl, fetchConcept, fetchTopic } from '../wiki/contentSlice';
import type { ConceptCheck, ConceptDeck, WikiConcept } from '../wiki/types';
import { openConcept, openTopic } from '../wiki/wikiSlice';

export interface DeckEntry {
  status: 'loading' | 'succeeded' | 'failed';
  deck: ConceptDeck | null;
  checks: ConceptCheck[];
}

export interface MapState {
  /** The part the learner picked, or null to follow their next part. */
  selectedPartId: string | null;
  /** Concept ids and guide slugs opened this visit. Saved progress (#52) can fill this in later. */
  studied: Record<string, true>;
  /** The concept or guide the learner opened last, and the guide that is loaded, to tell reading from prefetching. */
  openedId: string | null;
  loadedTopic: string | null;
  decks: Record<string, DeckEntry>;
}

const initialState: MapState = { selectedPartId: null, studied: {}, openedId: null, loadedTopic: null, decks: {} };

/**
 * Loads one part's deck and checks. It is separate from `fetchConcept`, which opens the reader, so that
 * looking at a part never counts as studying it.
 */
export const fetchDeck = createAsyncThunk<{ deck: ConceptDeck | null; checks: ConceptCheck[] }, string, { rejectValue: string; state: { map: MapState } }>(
  'map/fetchDeck',
  async (conceptId, { rejectWithValue }) => {
    try {
      const response = await fetch(`${apiBaseUrl}/v1/concepts/${encodeURIComponent(conceptId)}`);
      if (!response.ok) return rejectWithValue('These cards could not be loaded.');
      const { deck, checks } = (await response.json()) as WikiConcept;
      return { deck: deck ?? null, checks: checks ?? [] };
    } catch {
      return rejectWithValue('These cards could not be loaded.');
    }
  },
  { condition: (conceptId, { getState }) => !['loading', 'succeeded'].includes(getState().map.decks[conceptId]?.status) },
);

/** Counts a page as studied once the learner opened it and it loaded, in whichever order that happened. */
function markStudied(state: MapState, id: string) {
  state.studied[id] = true;
}

const mapSlice = createSlice({
  name: 'map',
  initialState,
  reducers: {
    selectPart(state, action: PayloadAction<string | null>) {
      state.selectedPartId = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDeck.pending, (state, action) => { state.decks[action.meta.arg] = { status: 'loading', deck: null, checks: [] }; })
      .addCase(fetchDeck.fulfilled, (state, action) => { state.decks[action.meta.arg] = { status: 'succeeded', ...action.payload }; })
      .addCase(fetchDeck.rejected, (state, action) => {
        if (!action.meta.condition) state.decks[action.meta.arg] = { status: 'failed', deck: null, checks: [] };
      })
      .addCase(fetchConcept.fulfilled, (state, action) => {
        if (state.openedId === action.meta.arg) markStudied(state, action.meta.arg);
      })
      .addCase(fetchTopic.fulfilled, (state, action) => {
        state.loadedTopic = action.meta.arg;
        if (state.openedId === action.meta.arg) markStudied(state, action.meta.arg);
      })
      .addCase(openConcept, (state, action) => { state.openedId = action.payload; })
      .addCase(openTopic, (state, action) => {
        state.openedId = action.payload;
        // The guide can already be loaded, and then it isn't fetched again.
        if (state.loadedTopic === action.payload) markStudied(state, action.payload);
      });
  },
});

export const { selectPart } = mapSlice.actions;
export const mapReducer = mapSlice.reducer;
