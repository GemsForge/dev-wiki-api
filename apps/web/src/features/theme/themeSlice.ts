import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type ThemeMode = 'system' | 'light' | 'dark';
export const themeStorageKey = 'dev-wiki-theme';

function readThemeMode(): ThemeMode {
  try {
    const stored = localStorage.getItem(themeStorageKey);
    if (stored === 'system' || stored === 'light' || stored === 'dark') return stored;
  } catch {
    // The current session can still use its theme when storage is unavailable.
  }
  // Light or dark follows the visitor's device unless they choose otherwise (#99).
  return 'system';
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: { mode: readThemeMode() },
  reducers: {
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      state.mode = action.payload;
    },
  },
});

export const { setThemeMode } = themeSlice.actions;
export const themeReducer = themeSlice.reducer;
