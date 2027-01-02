import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchConcept, fetchConcepts, fetchTopic } from './contentSlice';
import { resolveConceptAction } from './guideSelection';
import { WikiCardGrid } from './WikiCardGrid';
import { openConcept, openTopic } from './wikiSlice';

export function WikiHomeView() {
  const dispatch = useAppDispatch();
  const { stack, projectType } = useAppSelector((state) => state.wiki);
  const { concepts, conceptsStatus, conceptsError } = useAppSelector((state) => state.content);
  const stackLabel = stack.length ? stack.join(' · ') : 'All stacks';
  const entryPoint = concepts.find((concept) => concept.id === 'entry-point');
  const entryPointAction = entryPoint ? resolveConceptAction(entryPoint, stack) : null;

  useEffect(() => {
    if (conceptsStatus === 'idle') dispatch(fetchConcepts());
  }, [conceptsStatus, dispatch]);

  function openEntryPoint() {
    if (!entryPoint || !entryPointAction) return;
    if (entryPointAction.kind === 'guide' && entryPointAction.topicSlug) {
      dispatch(openTopic(entryPointAction.topicSlug));
      dispatch(fetchTopic(entryPointAction.topicSlug));
    } else {
      dispatch(openConcept(entryPoint.id));
      dispatch(fetchConcept(entryPoint.id));
    }
  }

  return (
    <StudyFrame label="Project map" railLabel="Where to go next" rail={<>
      {entryPoint && entryPointAction && <section className="continue-panel">
        <div className="continue-mark" aria-hidden="true">↗</div>
        <div><p className="eyebrow">A GOOD PLACE TO START</p><h2>{entryPoint.title}</h2><p>{entryPointAction.statusMessage ?? (entryPointAction.kind === 'guide' ? 'Open the implementation guide for your selected stack.' : 'Read the stack-neutral project overview.')}</p>{entryPointAction.planned && <p className="component-availability">Guide planned</p>}</div>
        <button className="text-button" aria-label={entryPointAction.buttonLabel.replace(' ↗', '')} onClick={openEntryPoint}>{entryPointAction.buttonLabel.replace(' ↗', '')} <span aria-hidden="true">→</span></button>
      </section>}
      <section className="continue-panel">
        <div className="continue-mark" aria-hidden="true">&gt;_</div>
        <div><p className="eyebrow">WORK FASTER</p><h2>Start projects from the terminal</h2><p>Set up project launch shortcuts and understand labels, ports, and shutdown signals.</p></div>
        <button className="text-button" onClick={() => { dispatch(openTopic('project-startup-shortcuts')); dispatch(fetchTopic('project-startup-shortcuts')); }}>Open the terminal lesson <span aria-hidden="true">→</span></button>
      </section>
    </>}>
      <div className="page-kicker"><span>{stack.length ? 'YOUR STACK' : 'STACK-NEUTRAL BROWSE'}</span><span className="kicker-line" /><span>{projectType === 'api' ? 'WEB API' : projectType.toUpperCase()}</span></div>
      <div className="page-heading-row"><div><h1>Explore project concepts</h1><p className="page-lede">Browse the building blocks first, then choose an implementation that fits your stack.</p></div><div className="stack-label"><span className="stack-dot" />{stackLabel}</div></div>
      <section className="map-section" aria-labelledby="map-title">
        <div className="section-heading"><div><p className="eyebrow">PROJECT MAP</p><h2 id="map-title">Explore the building blocks</h2></div><span className="section-aside">{concepts.length ? `01 — ${String(concepts.length).padStart(2, '0')}` : 'CONCEPTS'}</span></div>
        {conceptsStatus === 'loading' && <p className="page-lede" role="status">Loading concepts…</p>}
        {conceptsStatus === 'failed' && conceptsError && <div className="api-notice" role="alert"><span>{conceptsError}</span><button className="text-button" onClick={() => dispatch(fetchConcepts())}>Retry</button></div>}
        {conceptsStatus === 'succeeded' && concepts.length === 0 && <p className="empty-state">No concepts are available yet.</p>}
        {concepts.length > 0 && <WikiCardGrid concepts={concepts} />}
      </section>
    </StudyFrame>
  );
}
