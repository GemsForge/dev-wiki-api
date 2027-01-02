import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { chosenStackKeys } from '../wiki/stackTranslation';
import { completeStack } from './stackCompletion';
import { fetchStackGraph } from './stackGraphSlice';

/**
 * The technologies in the learner's own stack: the ones they chose, then the ones those bring with them
 * (Dapper brings C# / .NET). Suggestions aren't included. Empty while the learner browses without a stack.
 */
export function useOwnStackKeys(): string[] {
  const dispatch = useAppDispatch();
  const stack = useAppSelector((state) => state.wiki.stack);
  const { graph, status } = useAppSelector((state) => state.stackGraph);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchStackGraph());
  }, [dispatch, status]);

  const chosen = chosenStackKeys(stack);
  if (!graph) return chosen;
  const inferred = completeStack(chosen, graph.technologies, graph.map).technologies
    .filter((technology) => technology.source === 'implied').map((technology) => technology.key);
  return [...chosen, ...inferred];
}

/** Whether to leave out other stacks: the learner asked for it and has a stack to show (#48). */
export function useHidesOtherStacks(): boolean {
  return useAppSelector((state) => state.wiki.onlyMyStack && state.wiki.stack.length > 0);
}
