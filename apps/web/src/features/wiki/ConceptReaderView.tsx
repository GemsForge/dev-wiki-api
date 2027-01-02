import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { ConceptExamples } from './ConceptExamples';
import { fetchConcept } from './contentSlice';
import { openConcept, setScreen } from './wikiSlice';

export function ConceptReaderView() {
  const dispatch = useAppDispatch();
  const activeTopic = useAppSelector((state) => state.wiki.activeTopic);
  const { concept, conceptStatus, conceptError, concepts } = useAppSelector((state) => state.content);
  const current = concept?.id === activeTopic ? concept : null;

  if (!current) {
    return <StudyFrame label="Concept reader"><p className="eyebrow">CONCEPT READER</p><h1>{conceptStatus === 'failed' ? 'This concept could not be loaded' : 'Opening concept'}</h1><p className="page-lede" role={conceptStatus === 'failed' ? 'alert' : 'status'}>{conceptError ?? 'Loading the guide and its examples…'}</p>{conceptStatus === 'failed' && <button className="primary-button" onClick={() => dispatch(fetchConcept(activeTopic))}>Try again <span aria-hidden="true">→</span></button>}</StudyFrame>;
  }

  return (
    <StudyFrame className="concept-reader" label="Concept reader" railLabel="Around this concept" rail={<>
        {current.relatedConcepts.length > 0 && <section className="related-concepts"><p className="eyebrow">RELATED CONCEPTS</p><div>{current.relatedConcepts.map((id) => { const related = concepts.find((item) => item.id === id); return related ? <button type="button" className="secondary-button" key={id} onClick={() => { dispatch(openConcept(id)); dispatch(fetchConcept(id)); }}>{related.title} <span aria-hidden="true">→</span></button> : null; })}</div></section>}
        <button className="text-button concept-back" onClick={() => dispatch(setScreen('map'))}>← Back to all concepts</button>
    </>}>
      <div className="page-kicker"><span>CONCEPT READER</span><span className="kicker-line" /><span>{current.category.toUpperCase()}</span></div>
      <div className="learning-title"><div><h1>{current.title}</h1><p className="page-lede">{current.summary}</p></div><span className="read-time">{current.readTimeMinutes} min read</span></div>

      <article className="lesson-article concept-article">
        {current.sections.map((section) => <section className="lesson-section" key={section.heading}><h2>{section.heading}</h2><p>{section.explanation}</p>{section.scenario && <p className="scenario-note"><strong>In practice</strong> {section.scenario}</p>}</section>)}
        <ConceptExamples key={current.id} concept={current} />
      </article>
    </StudyFrame>
  );
}
