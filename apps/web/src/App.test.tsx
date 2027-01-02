import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { checkReducer } from './features/check/checkSlice';
import { progressReducer } from './features/progress/progressSlice';
import { mapReducer } from './features/map/mapSlice';
import { testStackGraph } from './features/stack/stackGraph.fixture';
import { stackGraphReducer } from './features/stack/stackGraphSlice';
import { themeReducer } from './features/theme/themeSlice';
import { accountReducer } from './features/account/accountSlice';
import { contentReducer, fetchTopic } from './features/wiki/contentSlice';
import { openConcept, openDeck, openTopic, setMode, setScreen, wikiReducer } from './features/wiki/wikiSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const question = { prompt: 'Sample question?', context: '', options: [{ id: 'a', text: 'Yes' }, { id: 'b', text: 'No' }], correctOptionId: 'a', explanation: 'Sample.' };
const topic = (slug: string) => ({
  slug, stackKey: 'csharp-dotnet', title: `Guide ${slug}`, summary: 'Sample guide.', readTimeMinutes: 1,
  sections: [{ heading: 'Idea', body: 'Sample.' }], quiz: question, quizQuestions: [question],
  exercise: { title: 'Sample practice', prompt: 'Try it.', starterCode: '', reflection: 'What happened?', hint: 'Look again.' },
});

const entryPoint = { id: 'entry-point', title: 'Entry point', summary: 'Sample.', category: 'sample', order: 1, stackKeys: ['csharp-dotnet'], hasExamples: true, guideAvailability: [{ stackKey: 'csharp-dotnet', status: 'available', topicSlug: 'program-entry-point' }] };

const conceptBody = (id: string) => ({
  ...entryPoint, id, title: id, sections: [], examples: [], relatedConcepts: [],
  deck: { schemaVersion: 1, conceptId: id, cards: [{ id: `${id}-1`, number: 1, rarity: 'common', question: `${id} question?`, answer: 'Sample.', flowSteps: ['a', 'b'], whereYoullFindIt: [] }] },
});

const store = () => configureStore({ reducer: { account: accountReducer, check: checkReducer, content: contentReducer, map: mapReducer, progress: progressReducer, stackGraph: stackGraphReducer, theme: themeReducer, wiki: wikiReducer } });
let root: Root; let container: HTMLDivElement; let fetchMock: ReturnType<typeof vi.fn>; let app: ReturnType<typeof store>;

const tab = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('.primary-nav button')].find((button) => button.textContent === name)!;
const rail = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('.study-rail button')].find((button) => button.textContent === name)!;
const current = () => [...container.querySelectorAll('.primary-nav [aria-current="page"]')].map((button) => button.textContent);
const press = async (button: HTMLButtonElement) => { await act(async () => { button.click(); }); };

beforeEach(async () => {
  fetchMock = vi.fn(async (url: string) => ({ ok: true, json: async () => url.includes('/topics/') ? topic(url.split('/').pop()!) : url.endsWith('/concepts') ? [entryPoint] : url.includes('/concepts/') ? conceptBody(url.split('/').pop()!) : url.includes('/maps/') ? testStackGraph.map : url.endsWith('/technologies') ? testStackGraph.technologies : [] }));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('scrollTo', vi.fn());
  app = store();
  app.dispatch(setScreen('map'));
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<Provider store={app}><App /></Provider>); });
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove(); localStorage.clear(); vi.unstubAllGlobals();
});

describe('the Map, Decks and Check frame (#167)', () => {
  it('names the three places and marks the current one', async () => {
    expect([...container.querySelectorAll('.primary-nav button')].map((button) => button.textContent)).toEqual(['Map', 'Decks', 'Check']);
    expect(current()).toEqual(['Map']);
    await press(tab('Decks'));
    expect(current()).toEqual(['Decks']);
    expect(container.querySelector('.flip-card')?.textContent).toContain('request question?');
    await press(tab('Check'));
    expect(current()).toEqual(['Check']);
    expect(container.querySelector('.check-view')).toBeTruthy();
    expect(document.title).toBe('Check — Dev Wiki');
    expect(document.activeElement?.tagName).toBe('H1');
    await press(tab('Map'));
    expect(current()).toEqual(['Map']);
  });

  it('keeps a guide under Decks, with its own questions, and keeps a practice session for when it is opened again', async () => {
    await act(async () => { app.dispatch(openTopic('program-entry-point')); await app.dispatch(fetchTopic('program-entry-point')); });
    await act(async () => { app.dispatch(setMode('quiz')); });
    expect(container.querySelector('.quiz-panel')?.textContent).toContain('Sample question?');
    expect(current()).toEqual(['Decks']);
    await act(async () => { app.dispatch(setMode('practice')); });
    await press(tab('Decks'));
    expect(container.querySelector('.flip-card')).toBeTruthy();
    await press([...container.querySelectorAll<HTMLButtonElement>('.part-strip button')].find((button) => button.textContent === 'Entry point')!);
    await press(rail('Read the guide'));
    expect(container.querySelector('.practice-panel')).toBeTruthy();
  });

  it('opens the deck again where the learner left it, and its guide for reading after a check (#50)', async () => {
    await act(async () => { app.dispatch(openDeck('entry-point')); });
    await press(rail('Check what you know'));
    expect(current()).toEqual(['Check']);
    await press(tab('Decks'));
    expect(app.getState().wiki).toMatchObject({ screen: 'deck', activeTopic: 'entry-point' });
    await press(rail('Read the guide'));
    expect(container.querySelector('.lesson-article')).toBeTruthy();
  });

  it('moves focus to the deck title when a deck opens (#50)', async () => {
    await press(tab('Decks'));
    expect(document.activeElement?.textContent).toBe('Request deck');
    await press([...container.querySelectorAll<HTMLButtonElement>('.part-strip button')].find((button) => button.textContent === 'Logic')!);
    expect(document.activeElement?.textContent).toBe('Logic deck');
  });

  it('starts each new screen at the top of its pane (#170)', async () => {
    const pane = () => container.querySelector<HTMLElement>('.study-main')!;
    await press(tab('Decks'));
    pane().scrollTop = 200;
    await press(tab('Check'));
    expect(pane().scrollTop).toBe(0);
  });

  it('keeps concept guides under Map', async () => {
    await act(async () => { app.dispatch(openConcept('routing')); });
    expect(current()).toEqual(['Map']);
  });

  it('still reaches the overview of a concept whose card opens a guide', async () => {
    await act(async () => { app.dispatch(openTopic('program-entry-point')); await app.dispatch(fetchTopic('program-entry-point')); });
    await press([...container.querySelectorAll<HTMLButtonElement>('.study-rail button')].find((button) => button.textContent?.includes('Entry point overview'))!);
    expect(app.getState().wiki).toMatchObject({ screen: 'concept', activeTopic: 'entry-point' });
  });

  it('has no sidebar or made-up progress, and puts the rail after the main object', () => {
    expect(container.querySelector('.sidebar')).toBeNull();
    expect(container.textContent).not.toMatch(/topics explored/);
    expect(container.querySelector('.study-main + aside.study-rail')?.getAttribute('aria-label')).toBe('Where to go next');
  });

  it('switches light and dark, remembers it, and never asks the Studio for a theme', async () => {
    const select = container.querySelector<HTMLSelectElement>('.theme-control select')!;
    expect(document.documentElement.dataset.mode).toBe('light');
    await act(async () => { select.value = 'dark'; select.dispatchEvent(new Event('change', { bubbles: true })); });
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(localStorage.getItem('dev-wiki-theme')).toBe('dark');
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('site-theme'))).toBe(false);
  });

  it('opens the account screen from the header, marks no tab, and goes back (#56)', async () => {
    const header = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('.header-context button')].find((button) => button.textContent === name)!;
    await press(tab('Decks'));
    await press(header('Sign in'));
    expect(current()).toEqual([]);
    expect(document.title).toBe('Your account — Dev Wiki');
    expect(container.querySelector('h1')?.textContent).toBe('Sign-in isn’t available');
    await press([...container.querySelectorAll('button')].find((button) => button.textContent === 'Back to studying')!);
    expect(current()).toEqual(['Decks']);
  });
});
