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
      if (state.activeMode === 'quiz' && action.payload !== 'quiz') {
        state.selectedOption = null;
        state.quizSubmitted = false;
      }
      state.activeMode = action.payload;
    },
    openTopic(state, action: PayloadAction<string>) {
      state.activeTopic = action.payload;
      state.activeMode = 'read';
      state.selectedOption = null;
      state.quizSubmitted = false;
      state.hintVisible = false;
      state.reflectionComplete = false;
      state.screen = 'topic';
    },
    openConcept(state, action: PayloadAction<string>) {
      state.activeTopic = action.payload;
      state.activeMode = 'read';
      state.screen = 'concept';
    },
    selectOption(state, action: PayloadAction<string>) {
      if (!state.quizSubmitted) state.selectedOption = action.payload;
    },
    submitQuiz(state) {
      if (state.selectedOption) state.quizSubmitted = true;
    },
    revealHint(state) {
      state.hintVisible = true;
    },
    completeReflection(state) {
      state.reflectionComplete = true;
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
} = wikiSlice.actions;
export const wikiReducer = wikiSlice.reducer;
