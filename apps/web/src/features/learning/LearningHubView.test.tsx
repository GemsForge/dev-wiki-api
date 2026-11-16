import { configureStore } from '@reduxjs/toolkit';
import { renderToStaticMarkup } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { contentReducer, fetchTopic } from '../wiki/contentSlice';
import type { WikiTopic } from '../wiki/types';
import { openTopic, wikiReducer } from '../wiki/wikiSlice';
import { LearningHubView } from './LearningHubView';

const programTopic: WikiTopic = {
  slug: 'program-entry-point',
  stackKey: 'csharp-dotnet',
  title: 'Starting an ASP.NET Core API',
  summary: 'C# startup content',
  readTimeMinutes: 5,
  sections: [],
  quiz: { prompt: '', context: '', options: [], correctOptionId: 'a', explanation: '' },
  exercise: { title: '', prompt: '', starterCode: '', reflection: '', hint: '' },
};

describe('learning hub', () => {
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
    const startupTopic: WikiTopic = { ...programTopic, slug: 'project-startup-shortcuts', title: 'Start your projects with short terminal commands', summary: 'Startup shortcuts' };
    store.dispatch(openTopic('project-startup-shortcuts'));
    store.dispatch(fetchTopic.pending('startup-request', 'project-startup-shortcuts'));
    store.dispatch(fetchTopic.fulfilled(startupTopic, 'startup-request', 'project-startup-shortcuts'));

    const markup = renderToStaticMarkup(<Provider store={store}><LearningHubView /></Provider>);

    expect(markup).toContain('~/.zshrc');
    expect(markup).toContain('Shell · local development');
    expect(markup).toContain('Launch with confidence');
    expect(markup).not.toContain('Program.cs');
  });
});
