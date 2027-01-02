import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchConcept, fetchTopic } from './contentSlice';
import type { WikiConceptSummary } from './types';
import { resolveConceptAction } from './guideSelection';
import { openConcept, openTopic } from './wikiSlice';

const stackLabels: Record<string, string> = {
  'csharp-dotnet': 'C# / .NET',
  swift: 'Swift / Vapor',
  'react-typescript': 'React / TypeScript',
  redux: 'Redux',
  dapper: 'Dapper',
  sqlite: 'SQLite',
  postgresql: 'PostgreSQL',
  'react-native': 'React Native',
};

export function WikiCardGrid({ concepts }: { concepts: WikiConceptSummary[] }) {
  const dispatch = useAppDispatch();
  const selectedStack = useAppSelector((state) => state.wiki.stack);
  return (
    <div className="component-grid">
      {concepts.map((concept) => {
        const action = resolveConceptAction(concept, selectedStack);
        const visibleLabel = action.buttonLabel.replace(' ↗', '');
        const accessibleLabel = `${concept.title}: ${visibleLabel}${action.statusMessage ? `. ${action.statusMessage}` : ''}${action.planned ? ' Guide planned.' : ''}`;
        return <button
          className={`component-card ${action.kind === 'guide' ? 'component-card-ready' : ''}${action.planned ? ' component-card-planned' : ''}`}
          key={concept.id}
          type="button"
          onClick={() => {
            if (action.kind === 'guide' && action.topicSlug) {
              dispatch(openTopic(action.topicSlug));
              dispatch(fetchTopic(action.topicSlug));
            } else {
              dispatch(openConcept(concept.id));
              dispatch(fetchConcept(concept.id));
            }
          }}
          aria-label={accessibleLabel}
        >
          <span className="component-number">{String(concept.order).padStart(2, '0')}</span>
          <span className="component-copy">
            <strong>{concept.title}</strong>
            <span className="component-file">{concept.stackKeys.length ? concept.stackKeys.map((key) => stackLabels[key] ?? key).join(' · ') : 'Stack-neutral overview'}</span>
            <span className="component-description">{concept.summary}</span>
            {/* "Guide planned" below already says this on screen, so the full sentence is kept for the card's name only. */}
            {action.statusMessage && <span className={action.planned ? 'sr-only' : 'component-availability'}>{action.statusMessage}</span>}
          </span>
          <span className="component-foot"><span className="component-state">{action.buttonLabel}</span>{action.planned && <span className="component-availability">Guide planned</span>}</span>
        </button>;
      })}
    </div>
  );
}
