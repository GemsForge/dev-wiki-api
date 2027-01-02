import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { completeStack } from '../stack/stackCompletion';
import { fetchStackGraph } from '../stack/stackGraphSlice';
import { fetchConcepts } from '../wiki/contentSlice';
import { chosenStackKeys, selectionsByStack } from '../wiki/stackTranslation';
import { knownCards, partStatuses } from './mapProgress';
import { fetchDeck } from './mapSlice';

/** Loads what the map and the deck strip draw: the concepts, the project map and each part's cards. */
export function useLoadProjectMap() {
  const dispatch = useAppDispatch();
  const conceptsStatus = useAppSelector((state) => state.content.conceptsStatus);
  const { graph, status } = useAppSelector((state) => state.stackGraph);

  useEffect(() => {
    if (conceptsStatus === 'idle') dispatch(fetchConcepts());
  }, [conceptsStatus, dispatch]);
  useEffect(() => {
    if (status === 'idle') dispatch(fetchStackGraph());
  }, [status, dispatch]);
  useEffect(() => {
    graph?.map.parts.forEach((part) => { dispatch(fetchDeck(part.conceptId)); });
  }, [graph, dispatch]);
}

/** The map's parts in order, how far the learner is with each, and what fills them in the learner's stack. */
export function useProjectMap() {
  const stack = useAppSelector((state) => state.wiki.stack);
  const concepts = useAppSelector((state) => state.content.concepts);
  const graph = useAppSelector((state) => state.stackGraph.graph);
  const map = useAppSelector((state) => state.map);
  const progress = useAppSelector((state) => state.progress.cards);

  const parts = graph ? [...graph.map.parts].sort((a, b) => a.order - b.order) : [];
  const statuses = partStatuses(parts, concepts, map, progress);
  const coverage = graph ? completeStack(chosenStackKeys(stack), graph.technologies, graph.map).parts : [];
  const coverageOf = (partId?: string) => coverage.find((item) => item.partId === partId);
  return {
    parts,
    statuses,
    known: Object.fromEntries(parts.map((part) => [part.id, knownCards(part, map.decks, progress)])),
    nextPart: parts.find((part) => statuses[part.id] === 'next') ?? parts[0],
    coverageOf,
    /** Only the technologies that fill a part decide its guide, so adding Dapper doesn't hide the C# entry point guide. */
    partStack: (partId?: string) => (coverageOf(partId)?.technologies ?? []).flatMap((technology) => selectionsByStack[technology.key] ?? []),
  };
}
