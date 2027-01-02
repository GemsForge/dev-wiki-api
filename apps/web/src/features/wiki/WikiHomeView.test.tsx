import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { progressReducer, rateCard } from '../progress/progressSlice';
import { mapReducer } from '../map/mapSlice';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { contentReducer, fetchTopic } from './contentSlice';
import { WikiHomeView } from './WikiHomeView';
import { openTopic, setScreen, setStack, wikiReducer } from './wikiSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const concept = (id: string, title: string) => ({
  id, title, summary: '', category: 'sample', order: 1, stackKeys: [], hasExamples: false,
  guideAvailability: [{ stackKey: 'csharp-dotnet', status: 'planned' }, { stackKey: 'react-typescript', status: 'planned' }],
});
const concepts = [
  ...testStackGraph.map.parts.map((part) => concept(part.conceptId, part.name)),
  concept('data-models', 'Data models'), concept('testing', 'Testing'),
];
concepts[1].guideAvailability[0] = { stackKey: 'csharp-dotnet', status: 'available', topicSlug: 'program-entry-point' } as never;

const files: Record<string, [string, string]> = { 'entry-point': ['csharp-dotnet', 'Program.cs'], logic: ['csharp-dotnet', 'HabitService.cs'], data: ['dapper', 'HabitRepository.cs'] };
const conceptBody = (id: string) => ({
  ...concept(id, id), sections: [], examples: [], relatedConcepts: [],
  deck: { schemaVersion: 1, conceptId: id, cards: (cardless.has(id) ? [] : [1, 2, 3]).map((number) => ({
    id: `${id}-${number}`, number, rarity: number === 1 ? 'common' : 'rare', question: `${id} question ${number}?`, answer: 'Hidden answer.', flowSteps: [],
    whereYoullFindIt: files[id] ? [{ stackKey: files[id][0], location: 'Sample', fileName: files[id][1] }] : [],
  })) },
});

let root: Root; let container: HTMLDivElement;
const failing = new Set<string>();
/** Concepts whose deck is empty. */
const cardless = new Set<string>();
const got = (...ids: string[]) => ids.map((cardId) => rateCard({ cardId, rating: 'got' }));

async function render(stack = ['C#', '.NET', 'Dapper']) {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const path = url.split('/v1/')[1];
    const body = path === 'concepts' ? concepts : path === 'technologies' ? testStackGraph.technologies : path.startsWith('maps/') ? testStackGraph.map
      : path.startsWith('topics/') ? { slug: path.slice(7), title: 'Guide' } : conceptBody(path.slice(9));
    return { ok: !failing.has(path), status: 500, json: async () => body };
  }));
  const store = configureStore({ reducer: { content: contentReducer, map: mapReducer, progress: progressReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
  store.dispatch(setStack(stack));
  store.dispatch(setScreen('map'));
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<Provider store={store}><WikiHomeView /></Provider>); });
  return store;
}

const parts = () => [...container.querySelectorAll<HTMLButtonElement>('.schematic-parts button')];
const part = (name: string) => parts().find((button) => button.textContent === name)!;
const button = (text: string) => [...container.querySelectorAll<HTMLButtonElement>('button')].find((item) => item.textContent === text)!;
const press = (target: HTMLElement) => act(async () => { target.click(); });

afterEach(async () => { await act(async () => root.unmount()); container.remove(); failing.clear(); cardless.clear(); vi.unstubAllGlobals(); });

describe('the system map (#49)', () => {
  it('lists the parts in order, labeled in the learner\'s stack, with every route and layer', async () => {
    await render();
    expect(parts().map((item) => item.getAttribute('aria-label'))).toEqual([
      'Request, any client: next up, 0 of 3 cards known', 'Entry point, Program.cs: not started, 0 of 3 cards known', 'Routing, C# / .NET: not started, 0 of 3 cards known',
      'Logic, HabitService.cs: not started, 0 of 3 cards known', 'Data, HabitRepository.cs: not started, 0 of 3 cards known', 'Response, C# / .NET: not started, 0 of 3 cards known',
    ]);
    expect(container.querySelectorAll('.wire')).toHaveLength(7);
    expect(container.querySelectorAll('.wire-alternative')).toHaveLength(2);
    expect(part('Logic').closest('li')?.textContent).toContain('Another way to Response: Answers without touching storage.');
    expect([...container.querySelectorAll('.trace-name')].map((name) => name.textContent)).toEqual(['Security', 'Modularity', 'Testing']);
    expect(container.querySelector('.component-card')).toBeNull();
  });

  it('relabels the same map when the stack changes, and says what is missing', async () => {
    const store = await render();
    await act(async () => { store.dispatch(setStack(['Swift'])); });
    expect(part('Logic').getAttribute('aria-label')).toBe('Logic, Swift: not started, 0 of 3 cards known');
    expect(part('Data').getAttribute('aria-label')).toBe('Data, not chosen yet: not started, 0 of 3 cards known');
  });

  it('shows the selected part\'s next card, set count and layer notes, but never the answer', async () => {
    await render();
    expect(part('Request').getAttribute('aria-pressed')).toBe('true');
    await press(part('Logic'));
    expect(part('Logic').getAttribute('aria-pressed')).toBe('true');
    expect(parts().filter((item) => item.getAttribute('aria-pressed') === 'true')).toHaveLength(1);
    const card = container.querySelector('.next-card')!;
    expect(card.textContent).toContain('logic question 1?');
    expect(card.textContent).toContain('1 of 3 cards');
    expect(card.textContent).toContain('common');
    expect(container.textContent).not.toContain('Hidden answer.');
    expect(container.querySelector('.schematic-detail')?.textContent).toContain('Security at logic.');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Logic selected.');
  });

  it('opens the selected part\'s deck', async () => {
    const store = await render();
    await press(part('Entry point'));
    await press(button('Study Entry point'));
    expect(store.getState().wiki).toMatchObject({ screen: 'deck', activeTopic: 'entry-point' });
  });

  it('opens the guide or overview of a part without cards, with a reason', async () => {
    cardless.add('entry-point').add('routing');
    const store = await render();
    await press(part('Entry point'));
    await press(button('Study Entry point'));
    expect(store.getState().wiki).toMatchObject({ screen: 'topic', activeTopic: 'program-entry-point' });

    await act(async () => { store.dispatch(setScreen('map')); });
    await press(part('Routing'));
    expect(container.querySelector('.next-study')?.textContent).toContain('No guide for C# / .NET yet');
    await press(button('Study Routing'));
    expect(store.getState().wiki).toMatchObject({ screen: 'concept', activeTopic: 'routing' });
  });

  it('lights a part\'s wiring once every card is "Got it", and moves "you are here" on', async () => {
    const store = await render();
    expect(container.querySelector('.schematic-progress')?.textContent).toBe('0 of 6 parts studied. Next up: Request.');
    await act(async () => { got('request-1', 'request-2').forEach(store.dispatch); });
    expect(container.querySelectorAll('.wire-lit')).toHaveLength(0);
    expect(container.querySelector('.next-card')?.textContent).toContain('request question 3?');
    expect(container.querySelector('.next-card')?.textContent).toContain('3 of 3 cards');
    await act(async () => { got('request-3').forEach(store.dispatch); });
    expect(part('Request').getAttribute('aria-label')).toContain('studied');
    expect(container.querySelectorAll('.wire-lit')).toHaveLength(1);
    expect(part('Entry point').getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.next-study h2')?.textContent).toBe('You are here');
  });

  it('counts a part without cards once its guide is opened, not when it only loaded', async () => {
    cardless.add('entry-point');
    const store = await render();
    await act(async () => { await store.dispatch(fetchTopic('program-entry-point')); });
    expect(part('Entry point').getAttribute('aria-label')).toContain('not started');
    await act(async () => { store.dispatch(openTopic('program-entry-point')); });
    expect(part('Entry point').getAttribute('aria-label')).toContain('studied');
  });

  it('does not count a part as studied when its overview fails to open', async () => {
    cardless.add('request');
    await render();
    failing.add('concepts/request');
    await press(button('Study Request'));
    expect(container.querySelectorAll('.wire-lit')).toHaveLength(0);
  });

  it('keeps the concepts that are not on the map, and the terminal lesson', async () => {
    const store = await render();
    expect([...container.querySelectorAll('.continue-panel button')].map((item) => item.textContent)).toEqual(['Data models', 'Testing', 'Start projects from the terminal']);
    await press(button('Testing'));
    expect(store.getState().wiki).toMatchObject({ screen: 'concept', activeTopic: 'testing' });
  });

  it('offers a retry and every concept when the map cannot load', async () => {
    failing.add('maps/web-api');
    await render();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('The map could not be loaded.');
    expect(container.querySelectorAll('.continue-panel button')).toHaveLength(concepts.length + 1);
    failing.clear();
    await press(button('Retry'));
    expect(parts()).toHaveLength(6);
  });

  it('retries one part\'s cards without losing the map', async () => {
    failing.add('concepts/request');
    await render();
    expect(container.querySelector('.next-study [role="alert"]')?.textContent).toContain('could not be loaded');
    failing.clear();
    await press(button('Retry'));
    expect(container.querySelector('.next-card')?.textContent).toContain('request question 1?');
  });
});
