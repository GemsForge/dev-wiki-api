import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ThemeControl } from '../theme/ThemeControl';
import { useLoadProjectMap, useProjectMap } from '../map/useProjectMap';
import { ProgressNotice } from '../progress/ProgressNotice';
import { useDueCards } from '../progress/useDueCards';
import { openAccount, openDeck, setScreen } from '../wiki/wikiSlice';
import { currentSection, type StudySection } from './sections';

const tabs: { id: StudySection; label: string }[] = [
  { id: 'map', label: 'Map' },
  { id: 'decks', label: 'Decks' },
  { id: 'check', label: 'Check' },
];

/**
 * The app header: Map, Decks and Check, the cards due for review (#52), then the stack, light or dark (#167), and
 * the account (#56).
 *
 * Decks opens the last deck of this visit, or the next part's. Check opens the checks on the map (#51).
 */
export function AppHeader() {
  const dispatch = useAppDispatch();
  const { screen, stack, lastDeckId } = useAppSelector((state) => state.wiki);
  const account = useAppSelector((state) => state.account.status);
  useLoadProjectMap();
  const { nextPart } = useProjectMap();
  const dueCount = useDueCards().due.length;
  const section = currentSection(screen);

  function open(target: StudySection) {
    if (target === 'decks') dispatch(openDeck(lastDeckId ?? nextPart?.conceptId ?? 'entry-point'));
    else dispatch(setScreen(target));
  }

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <button className="wordmark" type="button" onClick={() => open('map')} aria-label="Dev Wiki home"><span className="wordmark-symbol" aria-hidden="true">d.</span><span>dev<span className="wordmark-light">wiki</span></span></button>
        <nav className="primary-nav" aria-label="Main navigation">
          {tabs.map((tab) => <button key={tab.id} type="button" className={section === tab.id ? 'nav-link current' : 'nav-link'} aria-current={section === tab.id ? 'page' : undefined} onClick={() => open(tab.id)}>{tab.label}</button>)}
          {dueCount > 0 && <button type="button" className={screen === 'review' ? 'nav-link review-link current' : 'nav-link review-link'} aria-current={screen === 'review' ? 'page' : undefined}
            aria-label={`${dueCount} due for review`} onClick={() => dispatch(setScreen('review'))}>{dueCount} due<span className="review-link-more"> for review</span></button>}
        </nav>
        <div className="header-context">
          <span className="context-stack">{stack.length ? stack.slice(0, 3).join(' · ') : 'All stacks'}</span>
          <button className="context-edit" type="button" onClick={() => dispatch(setScreen('setup'))}>{stack.length ? 'Edit stack' : 'Choose stack'}</button>
          <ThemeControl />
          {account !== 'loading' && <button className="context-edit" type="button" aria-current={screen === 'account' ? 'page' : undefined} onClick={() => dispatch(openAccount())}>{account === 'signedIn' ? 'Account' : 'Sign in'}</button>}
        </div>
      </div>
      <ProgressNotice />
    </header>
  );
}
