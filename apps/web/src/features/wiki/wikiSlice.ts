import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type WikiScreen = 'setup' | 'map' | 'learning' | 'topic' | 'concept' | 'deck' | 'check' | 'review' | 'account';

interface WikiState {
  screen: WikiScreen;
  /** Where the account screen was opened from, to go back to. */
  accountReturn: WikiScreen;
  projectType: string;
  stack: string[];
  /** Leaves out Peek and other stacks' examples. Off by default (#48). */
  onlyMyStack: boolean;
  dismissedSuggestions: string[];
  activeTopic: string;
  /** The concept whose deck was open last this visit. */
  lastDeckId: string | null;
  activeMode: 'read' | 'quiz' | 'practice';
  selectedOption: string | null;
  quizSubmitted: boolean;
  hintVisible: boolean;
  reflectionText: string;
  reflectionComplete: boolean;
  quizIndex: number;
  quizResults: boolean[];
  topicProgress: Record<string, TopicProgress>;
}

interface TopicProgress {
  activeMode: WikiState['activeMode'];
  selectedOption: string | null;
  quizSubmitted: boolean;
  hintVisible: boolean;
  reflectionText: string;
  reflectionComplete: boolean;
  quizIndex: number;
  quizResults: boolean[];
}

const emptyProgress = (): TopicProgress => ({ activeMode: 'read', selectedOption: null, quizSubmitted: false, hintVisible: false, reflectionText: '', reflectionComplete: false, quizIndex: 0, quizResults: [] });

function saveProgress(state: WikiState) {
  if (!state.activeTopic || state.screen === 'concept' || state.screen === 'deck') return;
  state.topicProgress[state.activeTopic] = {
    activeMode: state.activeMode,
    selectedOption: state.selectedOption,
    quizSubmitted: state.quizSubmitted,
    hintVisible: state.hintVisible,
    reflectionText: state.reflectionText,
    reflectionComplete: state.reflectionComplete,
    quizIndex: state.quizIndex,
    quizResults: [...state.quizResults],
  };
}

const initialState: WikiState = {
  screen: 'setup',
  accountReturn: 'map',
  projectType: 'api',
  stack: ['C#', '.NET'],
  onlyMyStack: false,
  dismissedSuggestions: [],
  activeTopic: 'program-entry-point',
  lastDeckId: null,
  activeMode: 'read',
  selectedOption: null,
  quizSubmitted: false,
  hintVisible: false,
  reflectionText: '',
  reflectionComplete: false,
  quizIndex: 0,
  quizResults: [],
  topicProgress: {},
};

const wikiSlice = createSlice({
  name: 'wiki',
  initialState,
  reducers: {
    setScreen(state, action: PayloadAction<WikiScreen>) {
      state.screen = action.payload;
    },
    openAccount(state) {
      if (state.screen !== 'account') state.accountReturn = state.screen;
      state.screen = 'account';
    },
    closeAccount(state) {
      state.screen = state.accountReturn;
    },
    setProjectType(state, action: PayloadAction<string>) {
      state.projectType = action.payload;
    },
    toggleStack(state, action: PayloadAction<string>) {
      state.stack = state.stack.includes(action.payload)
        ? state.stack.filter((item) => item !== action.payload)
        : [...state.stack, action.payload];
    },
    clearStack(state) {
      state.stack = [];
    },
    setStack(state, action: PayloadAction<string[]>) {
      state.stack = [...new Set(action.payload)];
    },
    setOnlyMyStack(state, action: PayloadAction<boolean>) {
      state.onlyMyStack = action.payload;
    },
    addToStack(state, action: PayloadAction<string[]>) {
      state.stack = [...new Set([...state.stack, ...action.payload])];
    },
    dismissSuggestion(state, action: PayloadAction<string>) {
      if (!state.dismissedSuggestions.includes(action.payload)) state.dismissedSuggestions.push(action.payload);
    },
    setMode(state, action: PayloadAction<'read' | 'quiz' | 'practice'>) {
      state.activeMode = action.payload;
      saveProgress(state);
    },
    openTopic(state, action: PayloadAction<string>) {
      saveProgress(state);
      state.activeTopic = action.payload;
      const progress = state.topicProgress[action.payload] ?? emptyProgress();
      state.activeMode = progress.activeMode;
      state.selectedOption = progress.selectedOption;
      state.quizSubmitted = progress.quizSubmitted;
      state.hintVisible = progress.hintVisible;
      state.reflectionText = progress.reflectionText;
      state.reflectionComplete = progress.reflectionComplete;
      state.quizIndex = progress.quizIndex;
      state.quizResults = [...progress.quizResults];
      state.screen = 'topic';
      saveProgress(state);
    },
    openConcept(state, action: PayloadAction<string>) {
      saveProgress(state);
      state.activeTopic = action.payload;
      state.activeMode = 'read';
      state.screen = 'concept';
    },
    /** Opens the card deck of one concept (#50). */
    openDeck(state, action: PayloadAction<string>) {
      saveProgress(state);
      state.activeTopic = action.payload;
      state.activeMode = 'read';
      state.lastDeckId = action.payload;
      state.screen = 'deck';
    },
    selectOption(state, action: PayloadAction<string>) {
      if (!state.quizSubmitted) { state.selectedOption = action.payload; saveProgress(state); }
    },
    submitQuiz(state) {
      if (state.selectedOption) {
        state.quizSubmitted = true;
        saveProgress(state);
      }
    },
    recordQuizResult(state, action: PayloadAction<boolean>) {
      state.quizResults[state.quizIndex] = action.payload;
      state.quizSubmitted = true;
      saveProgress(state);
    },
    advanceQuiz(state) {
      state.quizIndex += 1;
      state.selectedOption = null;
      state.quizSubmitted = false;
      saveProgress(state);
    },
    revealHint(state) {
      state.hintVisible = true;
      saveProgress(state);
    },
    updateReflection(state, action: PayloadAction<string>) {
      state.reflectionText = action.payload;
      state.reflectionComplete = false;
      saveProgress(state);
    },
    completeReflection(state) {
      state.reflectionComplete = true;
      saveProgress(state);
    },
  },
});

export const {
  setScreen,
  openAccount,
  closeAccount,
  setProjectType,
  toggleStack,
  clearStack,
  setStack,
  setOnlyMyStack,
  addToStack,
  dismissSuggestion,
  setMode,
  openTopic,
  openConcept,
  openDeck,
  selectOption,
  submitQuiz,
  revealHint,
  updateReflection,
  completeReflection,
  advanceQuiz,
  recordQuizResult,
} = wikiSlice.actions;
export const wikiReducer = wikiSlice.reducer;
