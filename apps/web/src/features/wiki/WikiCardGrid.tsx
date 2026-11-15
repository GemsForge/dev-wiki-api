import { useAppDispatch } from '../../app/hooks';
import { fetchConcept } from './contentSlice';
import type { WikiConceptSummary } from './types';
import { openConcept } from './wikiSlice';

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
  return (
    <div className="component-grid">
      {concepts.map((concept) => (
        <button
          className="component-card component-card-ready"
          key={concept.id}
          type="button"
          onClick={() => {
            dispatch(openConcept(concept.id));
            dispatch(fetchConcept(concept.id));
          }}
          aria-label={`${concept.title}: open concept overview`}
        >
          <span className="component-number">{String(concept.order).padStart(2, '0')}</span>
          <span className="component-copy">
            <strong>{concept.title}</strong>
            <span className="component-file">{concept.stackKeys.length ? concept.stackKeys.map((key) => stackLabels[key] ?? key).join(' · ') : 'Stack-neutral overview'}</span>
            <span className="component-description">{concept.summary}</span>
          </span>
          <span className="component-state">{concept.hasExamples ? 'Read guide ↗' : 'Read overview ↗'}</span>
        </button>
      ))}
    </div>
  );
}
