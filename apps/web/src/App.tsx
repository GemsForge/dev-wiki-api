import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from './app/hooks';
import { ThemeControl } from './features/theme/ThemeControl';
import { themeStorageKey } from './features/theme/themeSlice';
import { syncSiteTheme, updateThemeColor } from './features/theme/siteTheme';
import { LearningHubView } from './features/learning/LearningHubView';
import { ConceptReaderView } from './features/wiki/ConceptReaderView';
import { OnboardingView } from './features/wiki/OnboardingView';
import { WikiHomeView } from './features/wiki/WikiHomeView';
import { fetchConcept, fetchTopic } from './features/wiki/contentSlice';
import { openConcept, openTopic, setScreen, type WikiScreen } from './features/wiki/wikiSlice';

export function App() {
  const dispatch = useAppDispatch();
  const { screen, stack, activeTopic } = useAppSelector((state) => state.wiki);
  const themeMode = useAppSelector((state) => state.theme.mode);
  const { concepts, concept, conceptStatus, topic, status } = useAppSelector((state) => state.content);
  const viewKey = screen === 'concept' || screen === 'learning' || screen === 'topic' ? `${screen}:${activeTopic}` : screen;
  const previousViewKey = useRef(viewKey);
  const lastFocusedHeading = useRef<HTMLElement | null>(null);
  const viewReady = screen === 'concept'
    ? conceptStatus === 'failed' || (conceptStatus === 'succeeded' && concept?.id === activeTopic)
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
    focusMainHeading();
    previousViewKey.current = viewKey;
  }, [viewKey, viewReady]);

  useEffect(() => {
    const viewTitle = screen === 'setup' ? 'Set up your field guide'
      : screen === 'map' ? 'Project concepts'
        : screen === 'concept' ? (conceptStatus === 'succeeded' && concept?.id === activeTopic ? concept.title : 'Concept reader')
          : (status === 'succeeded' && topic?.slug === activeTopic ? topic.title : 'Learning hub');
    document.title = `${viewTitle} — Dev Wiki`;
  }, [screen, activeTopic, concept, conceptStatus, topic, status]);

  // Follow the theme picked in GemsForge Studio (#99); the remembered one is already applied by index.html.
  useEffect(() => {
    void syncSiteTheme().then(updateThemeColor);
  }, []);

  useEffect(() => {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const theme = themeMode === 'system'
        ? (systemTheme.matches ? 'dark' : 'light')
        : themeMode;
      document.documentElement.dataset.theme = theme;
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

  if (screen === 'setup') return <div className="setup-shell"><button className="skip-link" type="button" onClick={focusMainHeading}>Skip to main content</button><div className="setup-toolbar"><ThemeControl /></div><OnboardingView /></div>;

  const activeNav: WikiScreen = screen === 'learning' || screen === 'topic' ? 'learning' : 'map';
  const openLearningHub = () => {
    if ((screen === 'topic' || screen === 'learning') && activeTopic) {
      dispatch(setScreen('learning'));
      if (topic?.slug !== activeTopic) dispatch(fetchTopic(activeTopic));
      return;
    }
    const slug = stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point';
    dispatch(openTopic(slug));
    dispatch(fetchTopic(slug));
  };
  return (
    <div className="app-shell">
      <button className="skip-link" type="button" onClick={focusMainHeading}>Skip to main content</button>
      <header className="app-header">
        <button className="wordmark" onClick={() => dispatch(setScreen('map'))} aria-label="Dev Wiki home"><span className="wordmark-symbol">d.</span><span>dev<span className="wordmark-light">wiki</span></span></button>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={activeNav === 'map' ? 'nav-link current' : 'nav-link'} aria-current={activeNav === 'map' ? 'page' : undefined} onClick={() => dispatch(setScreen('map'))}>Project map</button>
          <button className={activeNav === 'learning' ? 'nav-link current' : 'nav-link'} aria-current={activeNav === 'learning' ? 'page' : undefined} onClick={openLearningHub}>Learning hub</button>
        </nav>
        <div className="header-context"><span className="avatar-mark">G</span><span className="context-stack">{stack.length ? stack.slice(0, 3).join(' · ') : 'All stacks'}</span><button className="context-edit" onClick={() => dispatch(setScreen('setup'))}>{stack.length ? 'Edit stack' : 'Choose stack'}</button><ThemeControl /></div>
      </header>
      <div className="workspace-layout">
        <aside className="sidebar" aria-label="Wiki sections" tabIndex={0}>
          <div className="sidebar-group"><span className="sidebar-label">YOUR WORKSPACE</span><button className={screen === 'map' ? 'sidebar-link active' : 'sidebar-link'} aria-current={screen === 'map' ? 'page' : undefined} onClick={() => dispatch(setScreen('map'))}><span className="sidebar-icon" aria-hidden="true">⌘</span>Project map</button><button className={activeNav === 'learning' ? 'sidebar-link active' : 'sidebar-link'} aria-current={activeNav === 'learning' ? 'page' : undefined} onClick={openLearningHub}><span className="sidebar-icon" aria-hidden="true">↗</span>Learning hub</button></div>
          <div className="sidebar-group"><span className="sidebar-label">CONCEPTS</span>{concepts.map((concept) => <button className="sidebar-sub-link" key={concept.id} onClick={() => { dispatch(openConcept(concept.id)); dispatch(fetchConcept(concept.id)); }}><span className={concept.hasExamples ? 'status-dot complete' : 'status-dot'} aria-hidden="true" />{concept.title}<span className="sr-only">{concept.hasExamples ? 'Guide available' : 'Overview available'}</span></button>)}</div>
          <div className="sidebar-bottom"><span className="sidebar-label">LEARNING PATH</span><div className="path-progress"><div className="path-progress-fill" /></div><span className="progress-caption">1 of 6 topics explored</span></div>
        </aside>
        {screen === 'map' ? <WikiHomeView /> : screen === 'concept' ? <ConceptReaderView /> : <LearningHubView />}
      </div>
      <footer className="app-footer"><span>DEV WIKI · A PRACTICAL FIELD GUIDE</span><span>Built around your stack, one concept at a time.</span></footer>
    </div>
  );
}
