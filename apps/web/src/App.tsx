import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from './app/hooks';
import { AccountView } from './features/account/AccountView';
import { fetchSession } from './features/account/accountSlice';
import { CheckView } from './features/check/CheckView';
import { DeckView } from './features/decks/DeckView';
import { ReviewView } from './features/decks/ReviewView';
import { AppHeader } from './features/frame/AppHeader';
import { useProgressSync } from './features/progress/useProgressSync';
import { ThemeControl } from './features/theme/ThemeControl';
import { themeStorageKey } from './features/theme/themeSlice';
import { updateThemeColor } from './features/theme/themeColor';
import { LearningHubView } from './features/learning/LearningHubView';
import { ConceptReaderView } from './features/wiki/ConceptReaderView';
import { OnboardingView } from './features/wiki/OnboardingView';
import { WikiHomeView } from './features/wiki/WikiHomeView';

export function App() {
  const dispatch = useAppDispatch();
  const { screen, activeTopic } = useAppSelector((state) => state.wiki);
  const themeMode = useAppSelector((state) => state.theme.mode);
  const { concept, conceptStatus, topic, status } = useAppSelector((state) => state.content);
  const deckStatus = useAppSelector((state) => state.map.decks[activeTopic]?.status);
  const viewKey = screen === 'concept' || screen === 'deck' || screen === 'learning' || screen === 'topic' ? `${screen}:${activeTopic}` : screen;
  const previousViewKey = useRef(viewKey);
  const lastFocusedHeading = useRef<HTMLElement | null>(null);
  const viewReady = screen === 'concept'
    ? conceptStatus === 'failed' || (conceptStatus === 'succeeded' && concept?.id === activeTopic)
    : screen === 'deck' ? deckStatus === 'succeeded' || deckStatus === 'failed'
    : screen === 'learning' || screen === 'topic'
      ? status === 'failed' || (status === 'succeeded' && topic?.slug === activeTopic)
      : true;

  /**
   * Moves focus to the view's h1 so screen readers announce the new page. The outline only shows when
   * the browser treats the focus as keyboard-driven (`:focus-visible` in styles.css, #100).
   */
  function focusMainHeading() {
    const heading = document.querySelector<HTMLElement>('main h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus();
      lastFocusedHeading.current = heading;
    }
  }

  useEffect(() => {
    if (!viewReady) return;
    const focusedHeadingWasRemoved = lastFocusedHeading.current && !lastFocusedHeading.current.isConnected
      && document.activeElement === document.body;
    if (previousViewKey.current === viewKey && !focusedHeadingWasRemoved) return;
    // A new view starts at its top: the page scrolls on a phone, the study pane on a larger window.
    if (previousViewKey.current !== viewKey) {
      window.scrollTo(0, 0);
      const pane = document.querySelector('.study-main');
      if (pane) pane.scrollTop = 0;
    }
    focusMainHeading();
    previousViewKey.current = viewKey;
  }, [viewKey, viewReady]);

  useEffect(() => { dispatch(fetchSession()); }, [dispatch]);
  useProgressSync();

  useEffect(() => {
    const viewTitle = screen === 'setup' ? 'Set up your field guide'
      : screen === 'map' ? 'Your system'
        : screen === 'deck' ? 'Decks'
        : screen === 'check' ? 'Check'
        : screen === 'review' ? 'Review'
        : screen === 'account' ? 'Your account'
        : screen === 'concept' ? (conceptStatus === 'succeeded' && concept?.id === activeTopic ? concept.title : 'Concept reader')
          : (status === 'succeeded' && topic?.slug === activeTopic ? topic.title : 'Learning hub');
    document.title = `${viewTitle} — Dev Wiki`;
  }, [screen, activeTopic, concept, conceptStatus, topic, status]);

  useEffect(() => {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const theme = themeMode === 'system'
        ? (systemTheme.matches ? 'dark' : 'light')
        : themeMode;
      document.documentElement.dataset.mode = theme;
      updateThemeColor();
    };
    applyTheme();
    if (themeMode === 'system') systemTheme.addEventListener('change', applyTheme);
    try {
      localStorage.setItem(themeStorageKey, themeMode);
    } catch {
      // Theme selection still works for the current page.
    }
    return () => systemTheme.removeEventListener('change', applyTheme);
  }, [themeMode]);

  if (screen === 'setup') return <div className="setup-shell"><button className="skip-link" type="button" onClick={focusMainHeading}>Skip to main content</button><header className="setup-toolbar"><ThemeControl /></header><OnboardingView /></div>;

  return (
    <div className="app-shell">
      <button className="skip-link" type="button" onClick={focusMainHeading}>Skip to main content</button>
      <AppHeader />
      {screen === 'map' ? <WikiHomeView /> : screen === 'concept' ? <ConceptReaderView /> : screen === 'deck' ? <DeckView /> : screen === 'check' ? <CheckView /> : screen === 'review' ? <ReviewView /> : screen === 'account' ? <AccountView /> : <LearningHubView />}
    </div>
  );
}
