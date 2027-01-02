import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { partStatuses } from '../map/mapProgress';
import { fetchDeck, selectPart } from '../map/mapSlice';
import { NextCard } from '../map/NextCard';
import { stackLabel } from '../map/partLabels';
import { SystemSchematic } from '../map/SystemSchematic';
import { completeStack } from '../stack/stackCompletion';
import { fetchStackGraph } from '../stack/stackGraphSlice';
import { fetchConcept, fetchConcepts, fetchTopic } from './contentSlice';
import { resolveConceptAction } from './guideSelection';
import { chosenStackKeys, selectionsByStack } from './stackTranslation';
import { openConcept, openTopic } from './wikiSlice';

const systemNames: Record<string, string> = { api: 'your web API', web: 'the web API behind your web app', mobile: 'the web API behind your mobile app' };

/** The Map screen: the learner's system as a schematic, with the selected part's next card beside it (#49). */
export function WikiHomeView() {
  const dispatch = useAppDispatch();
  const { stack, projectType } = useAppSelector((state) => state.wiki);
  const { concepts, conceptsStatus, conceptsError } = useAppSelector((state) => state.content);
  const { graph, status: graphStatus } = useAppSelector((state) => state.stackGraph);
  const { selectedPartId, studied, decks } = useAppSelector((state) => state.map);

  useEffect(() => {
    if (conceptsStatus === 'idle') dispatch(fetchConcepts());
  }, [conceptsStatus, dispatch]);
  useEffect(() => {
    if (graphStatus === 'idle') dispatch(fetchStackGraph());
  }, [graphStatus, dispatch]);
  useEffect(() => {
    graph?.map.parts.forEach((part) => { dispatch(fetchDeck(part.conceptId)); });
  }, [graph, dispatch]);

  function open(conceptId: string, selection = stack) {
    const concept = concepts.find((item) => item.id === conceptId);
    const action = concept && resolveConceptAction(concept, selection);
    if (action?.kind === 'guide' && action.topicSlug) {
      dispatch(openTopic(action.topicSlug));
      dispatch(fetchTopic(action.topicSlug));
    } else {
      dispatch(openConcept(conceptId));
      dispatch(fetchConcept(conceptId));
    }
  }

  const parts = graph ? [...graph.map.parts].sort((a, b) => a.order - b.order) : [];
  const statuses = partStatuses(parts, concepts, studied);
  const selected = parts.find((part) => part.id === selectedPartId) ?? parts.find((part) => statuses[part.id] === 'next') ?? parts[0];
  const coverage = graph ? completeStack(chosenStackKeys(stack), graph.technologies, graph.map).parts : [];
  const labels = Object.fromEntries(parts.map((part) => [part.id,
    stackLabel(coverage.find((item) => item.partId === part.id), decks[part.conceptId]?.deck) ?? (part.id === 'request' ? 'any client' : 'not chosen yet')]));
  const selectedDeck = selected && decks[selected.conceptId];
  const nextCard = selectedDeck?.deck?.cards[0];
  const selectedConcept = concepts.find((concept) => concept.id === selected?.conceptId);
  // Only the technologies that fill this part decide its guide, so adding Dapper doesn't hide the C# entry point guide.
  const partStack = (coverage.find((item) => item.partId === selected?.id)?.technologies ?? []).flatMap((technology) => selectionsByStack[technology.key] ?? []);
  const hint = selectedConcept && resolveConceptAction(selectedConcept, partStack).statusMessage;
  // Concepts with no part on the map stay reachable, and so does everything when the map can't load.
  const otherConcepts = concepts.filter((concept) => !parts.some((part) => part.conceptId === concept.id));

  return (
    <StudyFrame label="Project map" railLabel="Where to go next" rail={<>
      {selected && <section className="next-study" aria-labelledby="next-study-title">
        <h2 id="next-study-title">{statuses[selected.id] === 'next' ? 'You are here' : selected.name}</h2>
        {nextCard && <NextCard card={nextCard} partName={selected.name} total={selectedDeck.deck!.cards.length} />}
        {selectedDeck?.status === 'loading' && <p className="next-study-note">Loading cards…</p>}
        {selectedDeck?.status === 'succeeded' && !nextCard && <p className="next-study-note">No cards for this part yet.</p>}
        {selectedDeck?.status === 'failed' && <p className="next-study-note" role="alert">These cards could not be loaded. <button type="button" className="text-button" onClick={() => dispatch(fetchDeck(selected.conceptId))}>Retry</button></p>}
        <button type="button" className="primary-button" onClick={() => open(selected.conceptId, partStack)}>Study {selected.name}</button>
        {hint && <p className="next-study-note">{hint}</p>}
      </section>}
      <section className="continue-panel" aria-labelledby="also-title">
        <h2 id="also-title">{parts.length ? 'Also in this project' : 'Project concepts'}</h2>
        {otherConcepts.map((concept) => <button key={concept.id} type="button" className="text-button" onClick={() => open(concept.id)}>{concept.title}</button>)}
        <button type="button" className="text-button" onClick={() => { dispatch(openTopic('project-startup-shortcuts')); dispatch(fetchTopic('project-startup-shortcuts')); }}>Start projects from the terminal</button>
      </section>
    </>}>
      <div className="page-heading-row"><div><h1>Here’s your system</h1><p className="page-lede">Follow a request through {systemNames[projectType] ?? 'your web API'}, then pick a part to study. Dashed wires show other routes it can take.</p></div></div>
      {selected && graph
        ? <SystemSchematic map={graph.map} statuses={statuses} labels={labels} selectedPartId={selected.id} onSelect={(partId) => dispatch(selectPart(partId))} />
        : graphStatus === 'failed'
          ? <div className="api-notice" role="alert"><span>The map could not be loaded.</span><button type="button" className="text-button" onClick={() => dispatch(fetchStackGraph())}>Retry</button></div>
          : <p className="page-lede" role="status">{graph ? 'This project has no map yet.' : 'Drawing your map…'}</p>}
      <p className="sr-only" role="status">{selectedPartId && selected ? `${selected.name} selected. Its next card and study button are in Where to go next.` : ''}</p>
      {conceptsStatus === 'failed' && conceptsError && <div className="api-notice" role="alert"><span>{conceptsError}</span><button type="button" className="text-button" onClick={() => dispatch(fetchConcepts())}>Retry</button></div>}
    </StudyFrame>
  );
}
