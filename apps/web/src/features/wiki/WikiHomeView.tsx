import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { nextCardIndex } from '../decks/nextCard';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchDeck, selectPart } from '../map/mapSlice';
import { NextCard } from '../map/NextCard';
import { stackLabel } from '../map/partLabels';
import { SystemSchematic } from '../map/SystemSchematic';
import { useLoadProjectMap, useProjectMap } from '../map/useProjectMap';
import { fetchStackGraph } from '../stack/stackGraphSlice';
import { fetchConcepts, fetchTopic } from './contentSlice';
import { resolveConceptAction } from './guideSelection';
import { useOpenStudy } from './useOpenStudy';
import { openDeck, openTopic } from './wikiSlice';

const systemNames: Record<string, string> = { api: 'your web API', web: 'the web API behind your web app', mobile: 'the web API behind your mobile app' };

/** The Map screen: the learner's system as a schematic, with the selected part's next card beside it (#49). */
export function WikiHomeView() {
  const dispatch = useAppDispatch();
  const { projectType } = useAppSelector((state) => state.wiki);
  const { concepts, conceptsStatus, conceptsError } = useAppSelector((state) => state.content);
  const { graph, status: graphStatus } = useAppSelector((state) => state.stackGraph);
  const { selectedPartId, decks } = useAppSelector((state) => state.map);
  const progress = useAppSelector((state) => state.progress.cards);

  useLoadProjectMap();
  const { parts, statuses, known, nextPart, coverageOf, partStack } = useProjectMap();
  const { openGuide } = useOpenStudy();
  const selected = parts.find((part) => part.id === selectedPartId) ?? nextPart;
  const labels = Object.fromEntries(parts.map((part) => [part.id,
    stackLabel(coverageOf(part.id), decks[part.conceptId]?.deck) ?? (part.id === 'request' ? 'any client' : 'not chosen yet')]));
  const selectedDeck = selected && decks[selected.conceptId];
  const cards = selectedDeck?.deck?.cards ?? [];
  const nextCard = cards[nextCardIndex(cards, progress) ?? 0];
  const noCards = selectedDeck?.status === 'succeeded' && cards.length === 0;
  const selectedConcept = concepts.find((concept) => concept.id === selected?.conceptId);
  // A part without cards opens its guide instead, so it says when that is only an overview.
  const hint = noCards && selectedConcept && resolveConceptAction(selectedConcept, partStack(selected?.id)).statusMessage;
  // Concepts with no part on the map stay reachable, and so does everything when the map can't load.
  const otherConcepts = concepts.filter((concept) => !parts.some((part) => part.conceptId === concept.id));

  return (
    <StudyFrame label="Project map" railLabel="Where to go next" rail={<>
      {selected && <section className="next-study" aria-labelledby="next-study-title">
        <h2 id="next-study-title">{statuses[selected.id] === 'next' ? 'You are here' : selected.name}</h2>
        {nextCard && <NextCard card={nextCard} partName={selected.name} position={cards.indexOf(nextCard) + 1} total={cards.length} />}
        {selectedDeck?.status === 'loading' && <p className="next-study-note">Loading cards…</p>}
        {noCards && <p className="next-study-note">No cards for this part yet.</p>}
        {selectedDeck?.status === 'failed' && <p className="next-study-note" role="alert">These cards could not be loaded. <button type="button" className="text-button" onClick={() => dispatch(fetchDeck(selected.conceptId))}>Retry</button></p>}
        <button type="button" className="primary-button" onClick={() => { if (noCards) openGuide(selected.conceptId, partStack(selected.id)); else dispatch(openDeck(selected.conceptId)); }}>Study {selected.name}</button>
        {hint && <p className="next-study-note">{hint}</p>}
      </section>}
      <section className="continue-panel" aria-labelledby="also-title">
        <h2 id="also-title">{parts.length ? 'Also in this project' : 'Project concepts'}</h2>
        {otherConcepts.map((concept) => <button key={concept.id} type="button" className="text-button" onClick={() => openGuide(concept.id)}>{concept.title}</button>)}
        <button type="button" className="text-button" onClick={() => { dispatch(openTopic('project-startup-shortcuts')); dispatch(fetchTopic('project-startup-shortcuts')); }}>Start projects from the terminal</button>
      </section>
    </>}>
      <div className="page-heading-row"><div><h1>Here’s your system</h1><p className="page-lede">Follow a request through {systemNames[projectType] ?? 'your web API'}, then pick a part to study. Dashed wires show other routes it can take.</p></div></div>
      {selected && graph
        ? <SystemSchematic map={graph.map} statuses={statuses} known={known} labels={labels} selectedPartId={selected.id} onSelect={(partId) => dispatch(selectPart(partId))} />
        : graphStatus === 'failed'
          ? <div className="api-notice" role="alert"><span>The map could not be loaded.</span><button type="button" className="text-button" onClick={() => dispatch(fetchStackGraph())}>Retry</button></div>
          : <p className="page-lede" role="status">{graph ? 'This project has no map yet.' : 'Drawing your map…'}</p>}
      <p className="sr-only" role="status">{selectedPartId && selected ? `${selected.name} selected. Its next card and study button are in Where to go next.` : ''}</p>
      {conceptsStatus === 'failed' && conceptsError && <div className="api-notice" role="alert"><span>{conceptsError}</span><button type="button" className="text-button" onClick={() => dispatch(fetchConcepts())}>Retry</button></div>}
    </StudyFrame>
  );
}
