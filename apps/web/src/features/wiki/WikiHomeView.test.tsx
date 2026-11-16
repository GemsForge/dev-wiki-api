import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentReducer, fetchConcepts } from './contentSlice';
import { WikiHomeView } from './WikiHomeView';
import { setStack, wikiReducer } from './wikiSlice';
import type { WikiConceptSummary } from './types';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const entryPoint: WikiConceptSummary = {
  id: 'entry-point', title: 'Entry point', summary: 'Where startup is assembled.', category: 'project-structure', order: 1,
  stackKeys: ['csharp-dotnet', 'swift'], hasExamples: true,
  guideAvailability: [
    { stackKey: 'csharp-dotnet', status: 'available', topicSlug: 'program-entry-point' },
    { stackKey: 'swift', status: 'available', topicSlug: 'swift-api-entry-point' },
    { stackKey: 'react-typescript', status: 'planned' },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('project map starting point', () => {
  it('uses the same selected-stack guide action as the Entry point card', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ slug: 'program-entry-point', title: 'What belongs in Program.cs?' }) });
    vi.stubGlobal('fetch', fetchMock);
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(fetchConcepts.fulfilled([entryPoint], 'catalog', undefined));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><WikiHomeView /></Provider>); });

    const action = container.querySelector<HTMLButtonElement>('.continue-panel .text-button')!;
    expect(action.textContent).toContain('Read guide');
    expect(action.textContent).toContain('→');
    expect(action.querySelector('[aria-hidden="true"]')?.textContent).toBe('→');
    expect(action.getAttribute('aria-label')).toBe('Read guide');
    await act(async () => { action.click(); });
    expect(store.getState().wiki.screen).toBe('topic');
    expect(store.getState().wiki.activeTopic).toBe('program-entry-point');

    await act(async () => root.unmount()); container.remove();
  });

  it('uses the overview action when the selected stack has no available guide', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'entry-point', title: 'Entry point' }) });
    vi.stubGlobal('fetch', fetchMock);
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(setStack(['React']));
    store.dispatch(fetchConcepts.fulfilled([entryPoint], 'catalog', undefined));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><WikiHomeView /></Provider>); });

    expect(container.querySelector('.continue-panel')?.textContent).toContain('No guide for React yet');
    const action = container.querySelector<HTMLButtonElement>('.continue-panel .text-button')!;
    expect(action.textContent).toContain('Read overview');
    await act(async () => { action.click(); });
    expect(store.getState().wiki.screen).toBe('concept');
    expect(store.getState().wiki.activeTopic).toBe('entry-point');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5110/api/v1/concepts/entry-point');

    await act(async () => root.unmount()); container.remove();
  });
});
