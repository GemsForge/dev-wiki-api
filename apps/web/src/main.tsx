import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { App } from './App';
import { store } from './app/store';
import { ApiStatusNotice } from './features/apiStatus/ApiStatusNotice';
import '../../../design/tokens.css';
import './schematic.css';
import './fonts.css';
import './styles.css';
import './features/check/check.css';
import './features/decks/decks.css';
import './features/progress/progress.css';
import './features/account/account.css';
import './features/apiStatus/apiStatus.css';

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ApiStatusNotice />
    <Provider store={store}>
      <App />
    </Provider>
  </React.StrictMode>,
);
