import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchConcept, fetchTopic } from './contentSlice';
import { resolveConceptAction } from './guideSelection';
import { openConcept, openTopic, setMode } from './wikiSlice';

/** Opens the pages around a deck: a concept's guide or overview, and the questions (#50). */
export function useOpenStudy() {
  const dispatch = useAppDispatch();
  const { screen, stack, activeTopic, topicProgress } = useAppSelector((state) => state.wiki);
  const { topic, status, concepts } = useAppSelector((state) => state.content);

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
    /** Opens the current guide's questions, or the entry point's, until the map checks exist (#51). */
    openCheck() {
      const onGuide = screen === 'topic' || screen === 'learning';
      const slug = onGuide && activeTopic ? activeTopic : stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point';
      if (!onGuide) dispatch(openTopic(slug));
      dispatch(setMode('quiz'));
      if (topic?.slug !== slug || status !== 'succeeded') dispatch(fetchTopic(slug));
    },
  };
}
