import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type WikiScreen = 'setup' | 'map' | 'learning' | 'topic' | 'concept';

interface WikiState {
  screen: WikiScreen;
  projectType: string;
  stack: string[];
  activeTopic: string;
  activeMode: 'read' | 'quiz' | 'practice';
  selectedOption: string | null;
  quizSubmitted: boolean;
  hintVisible: boolean;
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
  reflectionComplete: boolean;
  quizIndex: number;
  quizResults: boolean[];
}

const emptyProgress = (): TopicProgress => ({ activeMode: 'read', selectedOption: null, quizSubmitted: false, hintVisible: false, reflectionComplete: false, quizIndex: 0, quizResults: [] });

function saveProgress(state: WikiState) {
  if (!state.activeTopic || state.screen === 'concept') return;
  state.topicProgress[state.activeTopic] = {
    activeMode: state.activeMode,
    selectedOption: state.selectedOption,
    quizSubmitted: state.quizSubmitted,
    hintVisible: state.hintVisible,
    reflectionComplete: state.reflectionComplete,
    quizIndex: state.quizIndex,
    quizResults: [...state.quizResults],
  };
}

const initialState: WikiState = {
  screen: 'setup',
  projectType: 'api',
  stack: ['C#', '.NET'],
  activeTopic: 'program-entry-point',
  activeMode: 'read',
  selectedOption: null,
  quizSubmitted: false,
  hintVisible: false,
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
    completeReflection(state) {
      state.reflectionComplete = true;
      saveProgress(state);
    },
  },
});

export const {
  setScreen,
  setProjectType,
  toggleStack,
  clearStack,
  setStack,
  setMode,
  openTopic,
  openConcept,
  selectOption,
  submitQuiz,
  revealHint,
  completeReflection,
  advanceQuiz,
  recordQuizResult,
} = wikiSlice.actions;
export const wikiReducer = wikiSlice.reducer;
