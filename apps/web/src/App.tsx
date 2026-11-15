import { useAppDispatch, useAppSelector } from './app/hooks';
import { LearningHubView } from './features/learning/LearningHubView';
import { ConceptReaderView } from './features/wiki/ConceptReaderView';
import { OnboardingView } from './features/wiki/OnboardingView';
import { WikiHomeView } from './features/wiki/WikiHomeView';
import { fetchConcept, fetchTopic } from './features/wiki/contentSlice';
import { openConcept, setScreen, type WikiScreen } from './features/wiki/wikiSlice';

export function App() {
  const dispatch = useAppDispatch();
  const { screen, stack } = useAppSelector((state) => state.wiki);
  const concepts = useAppSelector((state) => state.content.concepts);

  if (screen === 'setup') return <OnboardingView />;

  const activeNav: WikiScreen = screen === 'learning' || screen === 'topic' ? 'learning' : 'map';
  const openLearningHub = () => {
    dispatch(fetchTopic(stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point'));
    dispatch(setScreen('learning'));
  };
  return (
    <div className="app-shell">
      <header className="app-header">
        <button className="wordmark" onClick={() => dispatch(setScreen('map'))} aria-label="Dev Wiki home"><span className="wordmark-symbol">d.</span><span>dev<span className="wordmark-light">wiki</span></span></button>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className={activeNav === 'map' ? 'nav-link current' : 'nav-link'} onClick={() => dispatch(setScreen('map'))}>Project map</button>
          <button className={activeNav === 'learning' ? 'nav-link current' : 'nav-link'} onClick={openLearningHub}>Learning hub</button>
        </nav>
        <div className="header-context"><span className="avatar-mark">G</span><span className="context-stack">{stack.length ? stack.slice(0, 3).join(' · ') : 'All stacks'}</span><button className="context-edit" onClick={() => dispatch(setScreen('setup'))}>{stack.length ? 'Edit stack' : 'Choose stack'}</button></div>
      </header>
      <div className="workspace-layout">
        <aside className="sidebar" aria-label="Wiki sections">
          <div className="sidebar-group"><span className="sidebar-label">YOUR WORKSPACE</span><button className={screen === 'map' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => dispatch(setScreen('map'))}><span className="sidebar-icon">⌘</span>Project map</button><button className={activeNav === 'learning' ? 'sidebar-link active' : 'sidebar-link'} onClick={openLearningHub}><span className="sidebar-icon">↗</span>Learning hub</button></div>
          <div className="sidebar-group"><span className="sidebar-label">CONCEPTS</span>{concepts.map((concept) => <button className="sidebar-sub-link" key={concept.id} onClick={() => { dispatch(openConcept(concept.id)); dispatch(fetchConcept(concept.id)); }}><span className={concept.hasExamples ? 'status-dot complete' : 'status-dot'} />{concept.title}</button>)}</div>
          <div className="sidebar-bottom"><span className="sidebar-label">LEARNING PATH</span><div className="path-progress"><div className="path-progress-fill" /></div><span className="progress-caption">1 of 6 topics explored</span></div>
        </aside>
        {screen === 'map' ? <WikiHomeView /> : screen === 'concept' ? <ConceptReaderView /> : <LearningHubView />}
      </div>
      <footer className="app-footer"><span>DEV WIKI · A PRACTICAL FIELD GUIDE</span><span>Built around your stack, one concept at a time.</span></footer>
    </div>
  );
}
