import { useAppDispatch, useAppSelector } from './app/hooks';
import { LearningHubView } from './features/learning/LearningHubView';
import { OnboardingView } from './features/wiki/OnboardingView';
import { WikiHomeView } from './features/wiki/WikiHomeView';
import { setScreen, type WikiScreen } from './features/wiki/wikiSlice';

export function App() {
  const dispatch = useAppDispatch();
  const { screen, stack } = useAppSelector((state) => state.wiki);

  if (screen === 'setup') return <OnboardingView />;

  const activeNav: WikiScreen = screen === 'learning' || screen === 'topic' ? 'learning' : 'map';
  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="wordmark" onClick={() => dispatch(setScreen('map'))} aria-label="Dev Wiki home"><span className="wordmark-symbol">d.</span><span>dev<span className="wordmark-light">wiki</span></span></button>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={activeNav === 'map' ? 'nav-link current' : 'nav-link'} onClick={() => dispatch(setScreen('map'))}>Project map</button>
          <button className={activeNav === 'learning' ? 'nav-link current' : 'nav-link'} onClick={() => dispatch(setScreen('learning'))}>Learning hub</button>
        </nav>
        <div className="header-context"><span className="avatar-mark">G</span><span className="context-stack">{stack.slice(0, 3).join(' · ')}</span><button className="context-edit" onClick={() => dispatch(setScreen('setup'))}>Edit stack</button></div>
      </header>
      <div className="workspace-layout">
        <aside className="sidebar" aria-label="Wiki sections">
          <div className="sidebar-group"><span className="sidebar-label">YOUR WORKSPACE</span><button className={screen === 'map' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => dispatch(setScreen('map'))}><span className="sidebar-icon">⌘</span>Project map</button><button className={activeNav === 'learning' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => dispatch(setScreen('learning'))}><span className="sidebar-icon">↗</span>Learning hub</button></div>
          <div className="sidebar-group"><span className="sidebar-label">.NET API BASICS</span><button className="sidebar-sub-link" onClick={() => dispatch(setScreen('learning'))}><span className="status-dot complete" />Project structure</button><button className="sidebar-sub-link" onClick={() => dispatch(setScreen('learning'))}><span className="status-dot" />Models &amp; DTOs</button><button className="sidebar-sub-link" onClick={() => dispatch(setScreen('learning'))}><span className="status-dot" />Data access</button></div>
          <div className="sidebar-bottom"><span className="sidebar-label">LEARNING PATH</span><div className="path-progress"><div className="path-progress-fill" /></div><span className="progress-caption">1 of 6 topics explored</span></div>
        </aside>
        {screen === 'map' ? <WikiHomeView /> : <LearningHubView />}
      </div>
      <footer className="app-footer"><span>DEV WIKI · A PRACTICAL FIELD GUIDE</span><span>Built around your stack, one concept at a time.</span></footer>
    </div>
  );
}
