import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchConcept } from './contentSlice';
import { openConcept, setScreen } from './wikiSlice';

const stackNames: Record<string, string> = {
  'csharp-dotnet': 'C# / .NET',
  swift: 'Swift / Vapor',
  'react-typescript': 'React / TypeScript',
  redux: 'Redux',
  dapper: 'Dapper',
  sqlite: 'SQLite',
  postgresql: 'PostgreSQL',
  'react-native': 'React Native',
};

export function ConceptReaderView() {
  const dispatch = useAppDispatch();
  const { activeTopic, stack } = useAppSelector((state) => state.wiki);
  const { concept, conceptStatus, conceptError, concepts } = useAppSelector((state) => state.content);
  const [exampleId, setExampleId] = useState('');

  const current = concept?.id === activeTopic ? concept : null;
  useEffect(() => {
    if (!current) return;
    const preferredKeys = stack.includes('Swift') ? ['swift']
      : stack.includes('C#') || stack.includes('.NET') ? ['csharp-dotnet']
        : stack.includes('React') || stack.includes('TypeScript') ? ['react-typescript'] : [];
    const preferredExample = current.examples.find((example) => example.stackKeys.some((key) => preferredKeys.includes(key)));
    setExampleId(preferredExample?.id ?? current.examples[0]?.id ?? '');
  }, [current?.id, stack]);
  const selectedExample = current?.examples.find((example) => example.id === exampleId) ?? current?.examples[0];

  if (!current) {
    return <main className="page-content"><p className="eyebrow">CONCEPT READER</p><h1>{conceptStatus === 'failed' ? 'This concept could not be loaded' : 'Opening concept'}</h1><p className="page-lede" role={conceptStatus === 'failed' ? 'alert' : 'status'}>{conceptError ?? 'Loading the guide and its examples…'}</p>{conceptStatus === 'failed' && <button className="primary-button" onClick={() => dispatch(fetchConcept(activeTopic))}>Try again <span aria-hidden="true">→</span></button>}</main>;
  }

  return (
    <main className="page-content concept-reader">
      <div className="page-kicker"><span>CONCEPT READER</span><span className="kicker-line" /><span>{current.category.toUpperCase()}</span></div>
      <div className="learning-title"><div><p className="eyebrow">PROJECT CONCEPT</p><h1>{current.title}</h1><p className="page-lede">{current.summary}</p></div><span className="read-time">{current.readTimeMinutes} min read</span></div>

      <article className="lesson-article concept-article">
        {current.sections.map((section) => <section className="lesson-section" key={section.heading}><h2>{section.heading}</h2><p>{section.explanation}</p>{section.scenario && <p className="scenario-note"><strong>In practice</strong> {section.scenario}</p>}</section>)}

        {selectedExample ? <section className="concept-example" aria-labelledby="example-title">
          <div className="example-heading"><div><p className="eyebrow">CODE EXAMPLE</p><h2 id="example-title">{stackNames[selectedExample.stackKeys[0]] ?? selectedExample.stackKeys.join(' · ')}</h2></div>
            {current.examples.length > 1 && <label className="example-picker">Implementation<select value={selectedExample.id} onChange={(event) => setExampleId(event.target.value)}>{current.examples.map((example) => <option value={example.id} key={example.id}>{example.stackKeys.map((key) => stackNames[key] ?? key).join(' · ')}</option>)}</select></label>}
          </div>
          <p className="example-scenario">{selectedExample.scenario}</p>
          <pre className="code-sample"><code>{selectedExample.code}</code></pre>
          <p className="example-caption">{selectedExample.caption} <span>{selectedExample.language.toUpperCase()}</span></p>
        </section> : <div className="empty-state"><strong>Concept overview</strong><p>Stack-specific code examples are being prepared. You can still explore the idea and how it fits into a project.</p></div>}

        {current.relatedConcepts.length > 0 && <section className="related-concepts"><p className="eyebrow">RELATED CONCEPTS</p><div>{current.relatedConcepts.map((id) => { const related = concepts.find((item) => item.id === id); return related ? <button type="button" className="secondary-button" key={id} onClick={() => { dispatch(openConcept(id)); dispatch(fetchConcept(id)); }}>{related.title} <span aria-hidden="true">→</span></button> : null; })}</div></section>}
        <button className="text-button concept-back" onClick={() => dispatch(setScreen('map'))}>← Back to all concepts</button>
      </article>
    </main>
  );
}
