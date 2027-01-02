import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchConcept, fetchTopic } from './contentSlice';
import { resolveConceptAction } from './guideSelection';
import { openConcept, openTopic, setMode } from './wikiSlice';

/** Opens the pages around a deck: a concept's guide or overview (#50). */
export function useOpenStudy() {
  const dispatch = useAppDispatch();
  const { stack, topicProgress } = useAppSelector((state) => state.wiki);
  const { concepts } = useAppSelector((state) => state.content);

  return {
    /** Opens the stack's guide when there is one, or the concept's overview. */
    openGuide(conceptId: string, selection: string[] = stack) {
      const concept = concepts.find((item) => item.id === conceptId);
      const action = concept && resolveConceptAction(concept, selection);
      if (action?.kind === 'guide' && action.topicSlug) {
        dispatch(openTopic(action.topicSlug));
        // Reading keeps a practice session that is under way; it only leaves the questions.
        if (topicProgress[action.topicSlug]?.activeMode === 'quiz') dispatch(setMode('read'));
        dispatch(fetchTopic(action.topicSlug));
      } else {
        dispatch(openConcept(conceptId));
        dispatch(fetchConcept(conceptId));
      }
    },
  };
}
