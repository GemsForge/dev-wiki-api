import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { contentReducer } from './contentSlice';
import type { WikiConceptSummary } from './types';
import { wikiReducer } from './wikiSlice';
import { WikiCardGrid } from './WikiCardGrid';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const concepts: WikiConceptSummary[] = [
  { id: 'entry-point', title: 'Entry point', summary: 'Where startup is assembled.', category: 'project-structure', order: 1, stackKeys: ['csharp-dotnet'], hasExamples: true },
  { id: 'endpoints', title: 'Endpoints', summary: 'Connect a route to behavior.', category: 'api', order: 2, stackKeys: [], hasExamples: false },
];

afterEach(() => vi.unstubAllGlobals());

describe('project map component cards', () => {
  it('distinguishes a code guide from an available overview in visible and accessible text', async () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><WikiCardGrid concepts={concepts} /></Provider>); });

    const cards = Array.from(container.querySelectorAll<HTMLButtonElement>('button.component-card'));
    expect(cards).toHaveLength(2);
    expect(cards[0].getAttribute('aria-label')).toBe('Entry point: open concept overview');
    expect(cards[0].textContent).toContain('Read guide');
    expect(cards[1].getAttribute('aria-label')).toBe('Endpoints: open concept overview');
    expect(cards[1].textContent).toContain('Read overview');
    expect(cards.every((card) => !card.disabled)).toBe(true);

    await act(async () => { await root.unmount(); });
    container.remove();
  });

  it('opens the clicked component and requests its content from the API', async () => {
    const concept = { schemaVersion: 1, ...concepts[0], readTimeMinutes: 5, sections: [], examples: [], relatedConcepts: [] };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => concept });
    vi.stubGlobal('fetch', fetchMock);
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    const container = document.createElement('div');
    document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><WikiCardGrid concepts={concepts} /></Provider>); });

    await act(async () => { container.querySelector<HTMLButtonElement>('[aria-label="Entry point: open concept overview"]')?.click(); });
    expect(store.getState().wiki.screen).toBe('concept');
    expect(store.getState().wiki.activeTopic).toBe('entry-point');
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5110/api/v1/concepts/entry-point');
    expect(store.getState().content.conceptStatus).toBe('succeeded');

    await act(async () => { await root.unmount(); });
    container.remove();
  });
});
