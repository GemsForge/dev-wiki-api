import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { getSession, sendChange } from '../account/accountApi';
import { apiBaseUrl } from '../wiki/contentSlice';
import { mergeProgress, parseProgress, schedule, type CardProgress, type CardProgressMap, type CardRating } from './reviewSchedule';

/** Something the learner should know about saving. `signedOut` means the last rating had nowhere to go. */
export type ProgressProblem = 'load' | 'save' | 'browser' | 'signedOut';

interface ProgressState {
  /** Whose progress shows: an account's email, `guest`, or null until the app knows who is here. */
  owner: string | null;
  cards: CardProgressMap;
  /** Ratings that aren't stored yet. */
  unsaved: CardProgressMap;
  saving: boolean;
  problem: ProgressProblem | null;
}

export const guest = 'guest';

const initialState: ProgressState = { owner: null, cards: {}, unsaved: {}, saving: false, problem: null };

interface ProgressRoot { progress: ProgressState }

/** Shows an account's saved progress. Call it again to reload, for example after a guest's progress was moved in (#58). */
export const loadAccountProgress = createAsyncThunk<CardProgressMap, string>('progress/load', async () => {
  const response = await fetch(`${apiBaseUrl}/v1/progress`, { cache: 'no-store', credentials: 'include' });
  if (!response.ok) throw new Error('Progress could not be loaded');
  return parseProgress(await response.json());
});

/** Saves the ratings that aren't stored yet, and brings back what another device saved meanwhile. */
export const saveAccountProgress = createAsyncThunk<{ stored: CardProgressMap; sent: CardProgress[] }, string, { state: ProgressRoot; rejectValue: 'signedOut' }>(
  'progress/save',
  async (email, { getState, rejectWithValue }) => {
    const cards = Object.values(getState().progress.unsaved);
    try {
      const response = await sendChange('/v1/progress', { cards }, email);
      if (!response.ok) throw new Error('Progress could not be saved');
      return { stored: parseProgress(await response.json()), sent: cards };
    } catch (error) {
      // Another tab can sign out or switch accounts, and then trying again won't help.
      if ((await getSession()).email !== email) return rejectWithValue('signedOut');
      throw error;
    }
  },
  { condition: (email, { getState }) => {
    const { owner, saving, unsaved } = getState().progress;
    return owner === email && !saving && Object.keys(unsaved).length > 0;
  } },
);

/** Switches to someone's progress. Ratings made before the app knew who was here are theirs to keep. */
function switchTo(state: ProgressState, owner: string, cards: CardProgressMap) {
  if (state.owner !== null && state.owner !== owner) {
    state.unsaved = {};
    state.problem = null;
  }
  state.owner = owner;
  state.cards = mergeProgress(cards, state.unsaved);
}

const progressSlice = createSlice({
  name: 'progress',
  initialState,
  reducers: {
    rateCard: {
      reducer(state, action: PayloadAction<{ cardId: string; rating: CardRating; at: string }>) {
        const { cardId, rating, at } = action.payload;
        const card = schedule(cardId, rating, state.cards[cardId], new Date(at));
        state.cards[cardId] = card;
        state.unsaved[cardId] = card;
        if (state.problem !== 'load') state.problem = null;
      },
      prepare: (payload: { cardId: string; rating: CardRating }) => ({ payload: { ...payload, at: new Date().toISOString() } }),
    },
    showGuestProgress(state, action: PayloadAction<CardProgressMap>) {
      const signedOut = state.problem === 'signedOut';
      switchTo(state, guest, action.payload);
      if (signedOut) state.problem = 'signedOut';
    },
    guestProgressSaved(state, action: PayloadAction<boolean>) {
      state.unsaved = {};
      if (!action.payload) state.problem = 'browser';
    },
    /** Lets a failed save run again. */
    retrySaving(state) {
      if (state.problem === 'save') state.problem = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadAccountProgress.pending, (state, { meta }) => {
        if (state.owner !== meta.arg) switchTo(state, meta.arg, {});
        if (state.problem === 'load') state.problem = null;
      })
      .addCase(loadAccountProgress.fulfilled, (state, { meta, payload }) => {
        // A rating can be saved while this loads, and this answer may be from before it.
        if (state.owner === meta.arg) state.cards = mergeProgress(payload, state.cards);
      })
      .addCase(loadAccountProgress.rejected, (state, { meta }) => {
        if (state.owner === meta.arg) state.problem = 'load';
      })
      .addCase(saveAccountProgress.pending, (state) => { state.saving = true; })
      .addCase(saveAccountProgress.fulfilled, (state, { meta, payload }) => {
        state.saving = false;
        if (state.owner !== meta.arg) return;
        state.cards = mergeProgress(payload.stored, state.cards);
        state.problem = null;
        // A card rated again while this was saving still has to be saved.
        for (const { cardId, ratedAt } of payload.sent) {
          if (state.unsaved[cardId]?.ratedAt === ratedAt) delete state.unsaved[cardId];
        }
      })
      .addCase(saveAccountProgress.rejected, (state, { meta, payload }) => {
        state.saving = false;
        if (state.owner === meta.arg) state.problem = payload ?? 'save';
      });
  },
});

export const { guestProgressSaved, rateCard, retrySaving, showGuestProgress } = progressSlice.actions;
export const progressReducer = progressSlice.reducer;
