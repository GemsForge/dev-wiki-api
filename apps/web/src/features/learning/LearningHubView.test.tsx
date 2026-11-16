import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { contentReducer, fetchTopic } from '../wiki/contentSlice';
import type { WikiTopic } from '../wiki/types';
import { openTopic, setMode, wikiReducer } from '../wiki/wikiSlice';
import { LearningHubView } from './LearningHubView';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const startupTopic: WikiTopic = {
  slug: 'project-startup-shortcuts', stackKey: 'shell', title: 'Start projects from the terminal', summary: 'Use `journal` with `$HOME`.', readTimeMinutes: 5,
  sections: [{ heading: 'Functions', body: 'Use `type journal` to inspect.', code: 'journal() { echo ready; }' }, { heading: 'Signals', body: 'Press Ctrl-C.', code: 'SIGINT', copyable: false }],
  quiz: { prompt: 'First question?', context: '`echo ready`', options: [{ id: 'a', text: 'Correct `choice`' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'That is the `function`.' },
  quizQuestions: [
    { prompt: 'First question?', context: '`echo ready`', options: [{ id: 'a', text: 'Correct' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'First explanation.' },
    { prompt: 'Second question?', context: '', options: [{ id: 'a', text: 'Other' }, { id: 'b', text: 'Correct' }], correctOptionId: 'b', explanation: 'Second explanation.' },
    { prompt: 'Third question?', context: '', options: [{ id: 'a', text: 'Correct' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'Third explanation.' },
  ],
  exercise: { title: 'Practice launcher', prompt: 'Create `guideapi`.', starterCode: 'guideapi() { echo ready; }', reflection: 'Check your launcher against this list.', hint: 'Try `type guideapi`.', answerKeyItems: ['type <name> shows your function', 'pwd is unchanged afterwards'] },
  context: { fileName: '~/.zshrc', label: 'Shell · local development', heading: 'Start projects from the terminal', topLabel: 'LOCAL DEVELOPMENT', lessonHeading: 'Overview' },
};

function setup(mode: 'read' | 'quiz' | 'practice' = 'read') {
  const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
  store.dispatch(openTopic(startupTopic.slug));
  store.dispatch(fetchTopic.pending('request', startupTopic.slug));
  store.dispatch(fetchTopic.fulfilled(startupTopic, 'request', startupTopic.slug));
  if (mode !== 'read') store.dispatch(setMode(mode));
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  return { store, container, root };
}

describe('learning hub walkthrough', () => {
  it('moves focus to feedback after checking and to the next question heading', async () => {
    const { store, container, root } = setup('quiz')
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="false"]')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(document.activeElement?.textContent).toContain('That’s right.');
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(document.activeElement?.textContent).toContain('Second question?');
    await act(async () => root.unmount()); container.remove();
  });

  it('shows a quiz summary and continues to practice', async () => {
    const { store, container, root } = setup('quiz');
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    for (let i = 0; i < 3; i++) {
      await act(async () => { container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="false"]')?.click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    }
    expect(container.textContent).toContain('You answered 2 of 3 correctly.');
    await act(async () => { container.querySelector<HTMLButtonElement>('button') && Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Continue to practice'))?.click(); });
    expect(store.getState().wiki.activeMode).toBe('practice');
    expect(document.activeElement?.textContent).toContain('Practice launcher');
    await act(async () => root.unmount()); container.remove();
  });

  it('renders inline code without visible backticks and omits the current lesson from Other lessons', async () => {
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    expect(container.textContent).not.toContain('`');
    expect(container.querySelector('.learning-title code')?.textContent).toBe('journal');
    expect(container.textContent?.match(/Use journal with \$HOME\./g)).toHaveLength(1);
    const sampleCode = container.querySelector('.lesson-code pre code') as HTMLElement;
    expect(sampleCode.className).toBe('');
    expect(sampleCode.getAttribute('style')).toBeNull();
    expect(container.querySelector('.other-lessons')?.textContent).not.toContain('Start projects from the terminal');
    expect(container.querySelectorAll('.other-lessons button')).toHaveLength(2);
    await act(async () => { store.dispatch(setMode('quiz')); });
    expect(container.textContent).not.toContain('`');
    await act(async () => { store.dispatch(setMode('practice')); });
    expect(container.textContent).not.toContain('`');
    expect(container.querySelectorAll('.practice-panel .feedback ul li')).toHaveLength(0);
    await act(async () => { container.querySelector<HTMLButtonElement>('.practice-panel .primary-button')?.click(); });
    expect(container.querySelectorAll('.practice-panel .feedback ul li')).toHaveLength(2);
    await act(async () => root.unmount()); container.remove();
  });

  it('offers quiz summary and practice for a single-question topic', async () => {
    const topic = { ...startupTopic, quizQuestions: undefined };
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(openTopic(topic.slug));
    store.dispatch(fetchTopic.pending('single', topic.slug));
    store.dispatch(fetchTopic.fulfilled(topic, 'single', topic.slug));
    store.dispatch(setMode('quiz'));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="false"]')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(container.textContent).toContain('You answered 1 of 1 correctly.');
    expect(Array.from(container.querySelectorAll('button')).some((button) => button.textContent?.includes('Continue to practice'))).toBe(true);
    await act(async () => root.unmount()); container.remove();
  });

  it('shows visible and announced copy confirmation with a section-specific name', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.useFakeTimers();
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const copy = container.querySelector<HTMLButtonElement>('[aria-label="Copy code: Functions"]')!;
    await act(async () => { copy.click(); });
    expect(copy.textContent).toBe('Copied');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Code copied');
    expect(container.querySelector('[aria-label="Copy code: Signals"]')).toBeNull();
    expect(writeText).toHaveBeenCalledWith('journal() { echo ready; }');
    await act(async () => { vi.advanceTimersByTime(2100); });
    expect(copy.textContent).toBe('Copy code');
    vi.useRealTimers();
    await act(async () => root.unmount()); container.remove();
  });

  it('shows a recoverable failure announcement when the clipboard rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.useFakeTimers();
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const copy = container.querySelector<HTMLButtonElement>('[aria-label="Copy code: Functions"]')!;
    await act(async () => { copy.click(); });
    expect(copy.textContent).toBe('Copy failed');
    expect(container.querySelector('[role="status"]')?.textContent).toBe("Couldn't copy. Select the code and copy it manually.");
    await act(async () => { vi.advanceTimersByTime(2100); });
    expect(copy.textContent).toBe('Copy code');
    vi.useRealTimers();
    await act(async () => root.unmount()); container.remove();
  });

  it('keeps the question region keyboard reachable and topic progress in Redux', async () => {
    const { store, container, root } = setup('quiz');
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    expect(container.querySelector('pre[role="region"][tabindex="0"]')).toBeTruthy();
    await act(async () => root.unmount()); container.remove();
    const { wikiReducer: reducer } = await import('../wiki/wikiSlice');
    const initial = reducer(undefined, { type: 'init' });
    const progressed = reducer({ ...initial, activeTopic: 'project-startup-shortcuts', activeMode: 'quiz', selectedOption: 'b', quizSubmitted: true }, { type: 'wiki/setMode', payload: 'read' });
    const other = reducer(progressed, { type: 'wiki/openTopic', payload: 'program-entry-point' });
    const restored = reducer(other, { type: 'wiki/openTopic', payload: 'project-startup-shortcuts' });
    expect(restored.selectedOption).toBe('b');
    expect(restored.quizSubmitted).toBe(true);
    expect(restored.activeMode).toBe('read');
  });
});
