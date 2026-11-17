import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentReducer } from './contentSlice';
import type { ConceptGuideAvailability, WikiConceptSummary } from './types';
import { setStack, wikiReducer } from './wikiSlice';
import { WikiCardGrid } from './WikiCardGrid';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const stackKeys = ['csharp-dotnet', 'swift', 'react-typescript', 'redux', 'dapper', 'sqlite', 'postgresql', 'react-native'];
const plannedForAll: ConceptGuideAvailability[] = stackKeys.map((stackKey) => ({ stackKey, status: 'planned' }));
const entryPointGuides: ConceptGuideAvailability[] = [
  { stackKey: 'csharp-dotnet', status: 'available', topicSlug: 'program-entry-point' },
  { stackKey: 'swift', status: 'available', topicSlug: 'swift-api-entry-point' },
  ...stackKeys.filter((key) => !['csharp-dotnet', 'swift'].includes(key)).map((stackKey) => ({ stackKey, status: 'planned' as const })),
];
const concepts: WikiConceptSummary[] = [
  { id: 'entry-point', title: 'Entry point', summary: 'Where startup is assembled.', category: 'project-structure', order: 1, stackKeys: ['csharp-dotnet', 'swift'], hasExamples: true, guideAvailability: entryPointGuides },
  { id: 'endpoints', title: 'Endpoints', summary: 'Connect a route to behavior.', category: 'api', order: 2, stackKeys: [], hasExamples: false, guideAvailability: plannedForAll },
  { id: 'data-models', title: 'Data models', summary: 'Represent stored data.', category: 'data', order: 3, stackKeys: [], hasExamples: false, guideAvailability: plannedForAll },
  { id: 'dtos', title: 'DTOs', summary: 'Shape the API boundary.', category: 'api', order: 4, stackKeys: [], hasExamples: false, guideAvailability: plannedForAll },
  { id: 'data-access', title: 'Data access', summary: 'Keep persistence at the boundary.', category: 'data', order: 5, stackKeys: [], hasExamples: false, guideAvailability: plannedForAll },
  { id: 'testing', title: 'Testing', summary: 'Check observable behavior.', category: 'quality', order: 6, stackKeys: [], hasExamples: false, guideAvailability: plannedForAll },
];

afterEach(() => vi.unstubAllGlobals());

function renderGrid() {
  const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  return { store, container, root };
}

describe('project map component cards', () => {
  it('shows all six components and makes accessible names include the visible action label', async () => {
    const { store, container, root } = renderGrid();
    await act(async () => { root.render(<Provider store={store}><WikiCardGrid concepts={concepts} /></Provider>); });

    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('button.component-card'));
    expect(cards.map((card) => card.querySelector('strong')?.textContent)).toEqual(['Entry point', 'Endpoints', 'Data models', 'DTOs', 'Data access', 'Testing']);
    expect(cards[0].textContent).toContain('Read guide');
    expect(cards[0].getAttribute('aria-label')).toContain('Read guide');
    expect(cards[1].textContent).toContain('Read overview');
    expect(cards[1].textContent).toContain('Guide planned');
    expect(cards[1].getAttribute('aria-label')).toContain('Read overview');
    expect(cards[1].getAttribute('aria-label')).toContain('Guide planned');

    await act(async () => { store.dispatch(setStack(['React'])); });
    expect(cards[0].textContent).toContain('No guide for React yet — read the overview.');
    expect(cards[0].textContent).toContain('Guide planned');
    expect(cards[0].getAttribute('aria-label')).toContain('Read overview');
    expect(cards[0].getAttribute('aria-label')).toContain('No guide for React yet');

    await act(async () => { await root.unmount(); });
    container.remove();
  });

  it('opens the Entry point guide selected for the current stack from its map component', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ slug: 'program-entry-point', title: 'What belongs in Program.cs?' }) });
    vi.stubGlobal('fetch', fetchMock);
    const { store, container, root } = renderGrid();
    await act(async () => { root.render(<Provider store={store}><WikiCardGrid concepts={concepts} /></Provider>); });

    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label*="Entry point: Read guide"]')?.click(); });
    expect(store.getState().wiki.screen).toBe('topic');
    expect(store.getState().wiki.activeTopic).toBe('program-entry-point');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5110/api/v1/topics/program-entry-point');

    await act(async () => { await root.unmount(); });
    container.remove();
  });

  it('opens an overview instead of another stack guide when the selected stack guide is planned', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ id: 'entry-point', title: 'Entry point' }) });
    vi.stubGlobal('fetch', fetchMock);
    const { store, container, root } = renderGrid();
    store.dispatch(setStack(['React']));
    await act(async () => { root.render(<Provider store={store}><WikiCardGrid concepts={concepts} /></Provider>); });

    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label*="Entry point: Read overview"]')?.click(); });
    expect(store.getState().wiki.screen).toBe('concept');
    expect(store.getState().wiki.activeTopic).toBe('entry-point');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5110/api/v1/concepts/entry-point');
    expect(fetchMock).not.toHaveBeenCalledWith('http://localhost:5110/api/v1/topics/program-entry-point');

    await act(async () => { await root.unmount(); });
    container.remove();
  });
});
