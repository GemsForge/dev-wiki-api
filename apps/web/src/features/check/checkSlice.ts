import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ConceptCheck } from '../wiki/types';

export type CheckKind = ConceptCheck['type'];

export interface CheckProgress {
  /** The file the learner is matching now. Place-it checks don't use it. */
  itemId: string | null;
  /** The latest answer, whose explanation shows: what was chosen, and for which file. */
  last: { itemId: string | null; choice: string; correct: boolean } | null;
  /** Correct answers so far: the chosen part or job, by file. A place-it check has one, under `placed`. */
  correct: Record<string, string>;
  /** Counts answers, so that giving the same one twice is announced twice. */
  turn: number;
}

/** The key a place-it check's single correct answer is kept under. */
export const placed = 'placed';

/** Shared so that reading a check nobody started never makes a new object. */
export const notStarted: CheckProgress = { itemId: null, last: null, correct: {}, turn: 0 };

interface CheckState {
  kind: CheckKind;
  /** The open check of each kind. Without one, the first is open. */
  openId: Partial<Record<CheckKind, string>>;
  /** Progress by check ID, for this visit only. */
  progress: Record<string, CheckProgress>;
}

const initialState: CheckState = { kind: 'place-it', openId: {}, progress: {} };

const progressOf = (state: CheckState, checkId: string) => (state.progress[checkId] ??= { ...notStarted, correct: {} });

const checkSlice = createSlice({
  name: 'check',
  initialState,
  reducers: {
    chooseKind(state, action: PayloadAction<CheckKind>) {
      state.kind = action.payload;
    },
    openCheck(state, action: PayloadAction<{ kind: CheckKind; checkId: string }>) {
      state.openId[action.payload.kind] = action.payload.checkId;
    },
    /** Picks up a file to match. A file that is already matched shows its explanation again instead. */
    chooseItem(state, action: PayloadAction<{ checkId: string; itemId: string }>) {
      const { checkId, itemId } = action.payload;
      const progress = progressOf(state, checkId);
      const choice = progress.correct[itemId];
      progress.itemId = choice ? null : itemId;
      progress.last = choice ? { itemId, choice, correct: true } : null;
      progress.turn += 1;
    },
    /** Records an answer for the file in hand, or for the one question of a place-it check. */
    answer(state, action: PayloadAction<{ checkId: string; choice: string; correct: boolean }>) {
      const { checkId, choice, correct } = action.payload;
      const progress = progressOf(state, checkId);
      progress.last = { itemId: progress.itemId, choice, correct };
      progress.turn += 1;
      if (!correct) return;
      progress.correct[progress.itemId ?? placed] = choice;
      progress.itemId = null;
    },
    startAgain(state, action: PayloadAction<{ kind: CheckKind; checkIds: string[] }>) {
      action.payload.checkIds.forEach((id) => { delete state.progress[id]; });
      delete state.openId[action.payload.kind];
    },
  },
});

export const { answer, chooseItem, chooseKind, openCheck, startAgain } = checkSlice.actions;
export const checkReducer = checkSlice.reducer;
