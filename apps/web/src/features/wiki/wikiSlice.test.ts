import { describe, expect, it } from 'vitest';
import { clearStack, completeReflection, openConcept, openTopic, selectOption, setMode, setStack, submitQuiz, toggleStack, wikiReducer } from './wikiSlice';

describe('wiki workflow', () => {
  it('keeps the selected stack in sync with onboarding toggles', () => {
    const initial = wikiReducer(undefined, { type: 'init' });
    const removed = wikiReducer(initial, toggleStack('.NET'));
    expect(removed.stack).not.toContain('.NET');
    const restored = wikiReducer(removed, toggleStack('.NET'));
    expect(restored.stack).toContain('.NET');
  });

  it('clears stack context for browsing and opens a stack-neutral concept', () => {
    const initial = wikiReducer(undefined, { type: 'init' });
    const browsing = wikiReducer(initial, clearStack());
    expect(browsing.stack).toEqual([]);
    const concept = wikiReducer(browsing, openConcept('entry-point'));
    expect(concept.activeTopic).toBe('entry-point');
    expect(concept.screen).toBe('concept');
  });

  it('updates stack choices without changing the project type', () => {
    const initial = { ...wikiReducer(undefined, { type: 'init' }), projectType: 'api' };
    const translated = wikiReducer(initial, setStack(['SQLite', 'Swift']));
    expect(translated.stack).toEqual(['SQLite', 'Swift']);
    expect(translated.projectType).toBe('api');
  });

  it('does not submit an unanswered quiz and locks an answer after submission', () => {
    const initial = wikiReducer(undefined, { type: 'init' });
    const unanswered = wikiReducer(initial, submitQuiz());
    expect(unanswered.quizSubmitted).toBe(false);
    const selected = wikiReducer(unanswered, selectOption('a'));
    const submitted = wikiReducer(selected, submitQuiz());
    const changed = wikiReducer(submitted, selectOption('b'));
    expect(changed.quizSubmitted).toBe(true);
    expect(changed.selectedOption).toBe('a');
  });

  it('keeps quiz answers when moving between learning steps', () => {
    const current = { ...wikiReducer(undefined, { type: 'init' }), activeMode: 'quiz' as const, selectedOption: 'a', quizSubmitted: true };
    const next = wikiReducer(current, setMode('read'));
    expect(next.selectedOption).toBe('a');
    expect(next.quizSubmitted).toBe(true);
  });

  it('resets quiz and practice state when a learner opens a topic', () => {
    const current = { ...wikiReducer(undefined, { type: 'init' }), selectedOption: 'b', quizSubmitted: true, hintVisible: true };
    const next = wikiReducer(current, openTopic('swift-api-entry-point'));
    expect(next.selectedOption).toBeNull();
    expect(next.quizSubmitted).toBe(false);
    expect(next.hintVisible).toBe(false);
    const reflected = wikiReducer(next, completeReflection());
    expect(reflected.reflectionComplete).toBe(true);
    const restored = wikiReducer(reflected, openTopic('program-entry-point'));
    expect(restored.selectedOption).toBe('b');
    expect(restored.hintVisible).toBe(true);
  });
});
