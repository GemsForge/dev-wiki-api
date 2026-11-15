import { configureStore } from '@reduxjs/toolkit';
import { contentReducer } from '../features/wiki/contentSlice';
import { wikiReducer } from '../features/wiki/wikiSlice';

export const store = configureStore({
  reducer: {
    content: contentReducer,
    wiki: wikiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
