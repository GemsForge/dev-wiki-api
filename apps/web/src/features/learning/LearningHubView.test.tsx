import { configureStore } from '@reduxjs/toolkit';
import { renderToStaticMarkup } from 'react-dom/server';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { contentReducer, fetchTopic } from '../wiki/contentSlice';
import type { WikiTopic } from '../wiki/types';
import { openTopic, wikiReducer } from '../wiki/wikiSlice';
import { LearningHubView } from './LearningHubView';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const programTopic: WikiTopic = {
  slug: 'program-entry-point',
  stackKey: 'csharp-dotnet',
  title: 'Starting an ASP.NET Core API',
  summary: 'C# startup content',
  readTimeMinutes: 5,
  sections: [],
  quiz: { prompt: '', context: '', options: [], correctOptionId: 'a', explanation: '' },
  exercise: { title: '', prompt: '', starterCode: '', reflection: '', hint: '' },
  context: { fileName: '~/.zshrc', label: 'Shell · local development', heading: 'Start projects from the terminal' },
};

describe('learning hub', () => {
  it('shows a keyboard reachable startup shortcut that opens the startup topic', async () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(openTopic('program-entry-point'));
    store.dispatch(fetchTopic.pending('program-request', 'program-entry-point'));
    store.dispatch(fetchTopic.fulfilled(programTopic, 'program-request', 'program-entry-point'));
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const shortcut = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Start projects from the terminal'));
    expect(shortcut).toBeTruthy();
    expect(shortcut?.tabIndex).toBe(0);
    await act(async () => { shortcut?.click(); });
    expect(store.getState().wiki.activeTopic).toBe('project-startup-shortcuts');
    expect(store.getState().wiki.screen).toBe('topic');
    await act(async () => root.unmount());
    container.remove();
  });

  it('moves focus to the active step heading when Enter activates a mode button', async () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(openTopic('program-entry-point'));
    store.dispatch(fetchTopic.pending('program-request', 'program-entry-point'));
    store.dispatch(fetchTopic.fulfilled({ ...programTopic, quiz: { ...programTopic.quiz, prompt: 'Question heading' }, exercise: { ...programTopic.exercise, title: 'Practice heading' } }, 'program-request', 'program-entry-point'));
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);

    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const quizTab = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Check understanding'))!;
    quizTab.focus();
    await act(async () => {
      quizTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      quizTab.click();
    });
    expect(store.getState().wiki.activeMode).toBe('quiz');
    expect(document.activeElement).toBe(container.querySelector('.quiz-panel h2'));
    const practiceTab = Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Practice'))!;
    await act(async () => { practiceTab.click(); });
    expect(document.activeElement).toBe(container.querySelector('.practice-panel h2'));
    await act(async () => root.unmount());
    container.remove();
  });
  it('shows the requested stack error instead of a previously loaded lesson', () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(fetchTopic.pending('csharp-request', 'program-entry-point'));
    store.dispatch(fetchTopic.fulfilled(programTopic, 'csharp-request', 'program-entry-point'));
    store.dispatch(openTopic('swift-api-entry-point'));
    store.dispatch(fetchTopic.pending('swift-request', 'swift-api-entry-point'));
    store.dispatch(fetchTopic.rejected(new Error('Unavailable'), 'swift-request', 'swift-api-entry-point', 'Swift lesson unavailable'));

    const markup = renderToStaticMarkup(<Provider store={store}><LearningHubView /></Provider>);

    expect(markup).toContain('Swift lesson unavailable');
    expect(markup).toContain('Try again');
    expect(markup).not.toContain('C# startup content');
  });

  it('shows shell context for the project startup lesson', () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    const startupTopic: WikiTopic = { ...programTopic, slug: 'project-startup-shortcuts', title: 'Start your projects with short terminal commands', summary: 'Startup shortcuts', context: { fileName: '~/.zshrc', label: 'Shell · local development', heading: 'Start projects from the terminal', topLabel: 'LOCAL DEVELOPMENT', language: 'Shell', icon: 'SH', description: 'Shortcuts and shutdown.' } };
    store.dispatch(openTopic('project-startup-shortcuts'));
    store.dispatch(fetchTopic.pending('startup-request', 'project-startup-shortcuts'));
    store.dispatch(fetchTopic.fulfilled(startupTopic, 'startup-request', 'project-startup-shortcuts'));

    const markup = renderToStaticMarkup(<Provider store={store}><LearningHubView /></Provider>);

    expect(markup).toContain('~/.zshrc');
    expect(markup).toContain('Shell · local development');
    expect(markup).toContain('Start projects from the terminal');
    expect(markup).toContain('OTHER LESSONS');
  });
  it('copies lesson code and politely announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    const topic: WikiTopic = { ...programTopic, sections: [{ heading: 'Example', body: 'Example body', code: 'echo ready' }] };
    store.dispatch(openTopic(topic.slug)); store.dispatch(fetchTopic.pending('copy-request', topic.slug));
    store.dispatch(fetchTopic.fulfilled(topic, 'copy-request', topic.slug));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Copy code"]')?.click(); });
    expect(writeText).toHaveBeenCalledWith('echo ready');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Code copied');
    await act(async () => root.unmount()); container.remove();
  });

  it('copies lesson code and politely announces success', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    const topic: WikiTopic = { ...programTopic, sections: [{ heading: 'Example', body: 'Example body', code: 'echo ready' }] };
    store.dispatch(openTopic(topic.slug)); store.dispatch(fetchTopic.pending('copy-request', topic.slug));
    store.dispatch(fetchTopic.fulfilled(topic, 'copy-request', topic.slug));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Copy code"]')?.click(); });
    expect(writeText).toHaveBeenCalledWith('echo ready');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Code copied');
    await act(async () => root.unmount()); container.remove();
  });

});
