import { configureStore } from '@reduxjs/toolkit';
import { accountReducer } from '../features/account/accountSlice';
import { checkReducer } from '../features/check/checkSlice';
import { deckReducer } from '../features/decks/deckSlice';
import { mapReducer } from '../features/map/mapSlice';
import { stackGraphReducer } from '../features/stack/stackGraphSlice';
import { themeReducer } from '../features/theme/themeSlice';
import { contentReducer } from '../features/wiki/contentSlice';
import { wikiReducer } from '../features/wiki/wikiSlice';

export const store = configureStore({
  reducer: {
    account: accountReducer,
    check: checkReducer,
    content: contentReducer,
    decks: deckReducer,
    map: mapReducer,
    stackGraph: stackGraphReducer,
    theme: themeReducer,
    wiki: wikiReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
