import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ThemeControl } from '../theme/ThemeControl';
import { fetchTopic } from '../wiki/contentSlice';
import { openTopic, setMode, setScreen } from '../wiki/wikiSlice';
import { currentSection, type StudySection } from './sections';

const tabs: { id: StudySection; label: string }[] = [
  { id: 'map', label: 'Map' },
  { id: 'decks', label: 'Decks' },
  { id: 'check', label: 'Check' },
];

/**
 * The app header: Map, Decks and Check, then the stack and light or dark (#167).
 *
 * Until the card decks (#50) and map checks (#51) exist, Decks opens the current guide and Check opens
 * that guide's questions, so no tab leads to an empty page.
 */
export function AppHeader() {
  const dispatch = useAppDispatch();
  const { screen, stack, activeTopic, activeMode, topicProgress } = useAppSelector((state) => state.wiki);
  const { topic, status } = useAppSelector((state) => state.content);
  const section = currentSection(screen, activeMode);

  function openGuide(target: 'decks' | 'check') {
    const onGuide = screen === 'topic' || screen === 'learning';
    const slug = onGuide && activeTopic ? activeTopic : stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point';
    const mode = onGuide ? activeMode : topicProgress[slug]?.activeMode ?? 'read';
    if (!onGuide) dispatch(openTopic(slug));
    // Decks keeps a practice session that is under way; it only leaves the questions.
    if (target === 'check') dispatch(setMode('quiz'));
    else if (mode === 'quiz') dispatch(setMode('read'));
    if (topic?.slug !== slug || status !== 'succeeded') dispatch(fetchTopic(slug));
  }

  function open(target: StudySection) {
    if (target === 'map') dispatch(setScreen('map'));
    else openGuide(target);
  }

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button className="wordmark" type="button" onClick={() => open('map')} aria-label="Dev Wiki home"><span className="wordmark-symbol" aria-hidden="true">d.</span><span>dev<span className="wordmark-light">wiki</span></span></button>
        <nav className="primary-nav" aria-label="Main navigation">
          {tabs.map((tab) => <button key={tab.id} type="button" className={section === tab.id ? 'nav-link current' : 'nav-link'} aria-current={section === tab.id ? 'page' : undefined} onClick={() => open(tab.id)}>{tab.label}</button>)}
        </nav>
        <div className="header-context">
          <span className="context-stack">{stack.length ? stack.slice(0, 3).join(' · ') : 'All stacks'}</span>
          <button className="context-edit" type="button" onClick={() => dispatch(setScreen('setup'))}>{stack.length ? 'Edit stack' : 'Choose stack'}</button>
          <ThemeControl />
        </div>
      </div>
    </header>
  );
}
