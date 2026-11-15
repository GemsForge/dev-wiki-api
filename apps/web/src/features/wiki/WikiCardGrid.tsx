import { useAppDispatch } from '../../app/hooks';
import { openTopic } from './wikiSlice';

const components = [
  { title: 'Entry point', file: 'Program.cs', description: 'Startup and service wiring', topic: 'program-entry-point', state: 'ready', mark: '01' },
  { title: 'Endpoints', file: 'Routes and controllers', description: 'Map requests to behavior', topic: 'endpoints', state: 'soon', mark: '02' },
  { title: 'Data models', file: 'Entities and query models', description: 'Represent stored and read data', topic: 'data-models', state: 'soon', mark: '03' },
  { title: 'DTOs', file: 'Request and response types', description: 'Shape the API boundary', topic: 'dtos', state: 'soon', mark: '04' },
  { title: 'Data access', file: 'Dapper and SQLite', description: 'Keep SQL and persistence clear', topic: 'data-access', state: 'soon', mark: '05' },
  { title: 'Testing', file: 'Unit and integration tests', description: 'Check behavior with confidence', topic: 'testing', state: 'soon', mark: '06' },
];

export function WikiCardGrid() {
  const dispatch = useAppDispatch();
  return (
    <div className="component-grid">
      {components.map((component) => (
        <button
          className={`component-card ${component.state === 'ready' ? 'component-card-ready' : ''}`}
          key={component.title}
          onClick={() => component.state === 'ready' && dispatch(openTopic(component.topic))}
          disabled={component.state !== 'ready'}
          aria-label={`${component.title}: ${component.state === 'ready' ? 'open guide' : 'guide coming soon'}`}
        >
          <span className="component-number">{component.mark}</span>
          <span className="component-copy">
            <strong>{component.title}</strong>
            <span className="component-file">{component.file}</span>
            <span className="component-description">{component.description}</span>
          </span>
          <span className="component-state">{component.state === 'ready' ? 'Explore ↗' : 'Coming soon'}</span>
        </button>
      ))}
    </div>
  );
}
