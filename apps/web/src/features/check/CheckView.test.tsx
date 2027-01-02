import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { progressReducer, rateCard } from '../progress/progressSlice';
import { mapReducer } from '../map/mapSlice';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { contentReducer } from '../wiki/contentSlice';
import type { ConceptCheck, MatchCheck } from '../wiki/types';
import { wikiReducer } from '../wiki/wikiSlice';
import { mixChecks } from './checkRules';
import { checkReducer, chooseKind } from './checkSlice';
import { CheckView } from './CheckView';
import css from './check.css?raw';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const placeIt = (partId: string): ConceptCheck => ({
  type: 'place-it', id: `place-${partId}`, prompt: 'Where?', behavior: `Do the ${partId} thing.`, projectType: 'web-api',
  options: [{ partId, isCorrect: true, explanation: `${partId} is right because it fits.` }, { partId: 'response', isCorrect: false, explanation: 'The response comes too late.' }],
});
const match: MatchCheck = {
  type: 'match', id: 'match-files', prompt: 'Match each file to the job it does.',
  items: [{ id: 'program', stackKey: 'csharp-dotnet', fileName: 'Program.cs' }, { id: 'main', stackKey: 'swift', fileName: 'main.swift' }, { id: 'routes', stackKey: 'swift', fileName: 'routes.swift' }],
  jobs: [{ id: 'start', description: 'Starts the app', partId: 'entry-point' }, { id: 'route', description: 'Connects routes', partId: 'routing' }],
  answers: [{ itemId: 'program', jobId: 'start', explanation: 'Program.cs starts it.' }, { itemId: 'main', jobId: 'start', explanation: 'main.swift starts it.' }, { itemId: 'routes', jobId: 'route', explanation: 'routes.swift connects them.' }],
};
const listMatch = { ...match, jobs: match.jobs.map(({ id, description }) => ({ id, description })) };
const graph = { ...testStackGraph, map: { ...testStackGraph.map, parts: testStackGraph.map.parts.map((part) => ({ ...part, summary: `What ${part.name} does.` })) } };

const store = () => configureStore({ reducer: { check: checkReducer, content: contentReducer, map: mapReducer, progress: progressReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
let app: ReturnType<typeof store>; let root: Root; let container: HTMLDivElement;
let checks: Record<string, ConceptCheck[]>; let failing: Set<string>;

const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const button = (name: string) => [...container.querySelectorAll('button')].find((item) => item.textContent === name)!;
const part = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('.schematic-parts button')].find((item) => item.textContent === name)!;
const file = (name: string) => [...container.querySelectorAll<HTMLButtonElement>('.check-file')].find((item) => item.textContent?.startsWith(name))!;
const press = async (item: HTMLElement) => { await act(async () => { item.click(); }); };
const feedback = () => find('.check-feedback').textContent;

async function open() {
  await act(async () => { root.render(<Provider store={app}><CheckView /></Provider>); });
}
async function openMatch() {
  app.dispatch(chooseKind('match'));
  await open();
}

beforeEach(() => {
  checks = { logic: [placeIt('logic')], 'entry-point': [match, placeIt('entry-point')] };
  failing = new Set();
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const last = url.split('/').pop()!;
    if (failing.has(last)) return { ok: false, status: 500 };
    return { ok: true, json: async () => last === 'technologies' ? graph.technologies : url.includes('/maps/') ? graph.map
      : last === 'stacks' ? [{ key: 'swift', label: 'Swift', category: 'x' }] : last === 'concepts' ? [] : { id: last, checks: checks[last] ?? [] } };
  }));
  app = store();
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

describe('placing a behavior on the map (#51)', () => {
  it('explains a right answer, then offers the next question and moves focus to it', async () => {
    await open();
    expect(find('.check-question').textContent).toBe('Question 1 of 2Do the entry-point thing.');
    await press(part('Entry point'));
    expect(feedback()).toBe('Correct: Entry pointentry-point is right because it fits.');
    expect(part('Entry point').classList).toContain('part-right');
    expect(part('Entry point').getAttribute('aria-label')).toBe('Entry point, correct');
    await press(button('Next'));
    expect(find('.check-question').textContent).toContain('Do the logic thing.');
    expect(document.activeElement).toBe(find('.check-question'));
    expect(container.querySelector('.part-right')).toBeNull();
  });

  it('explains every wrong answer without naming the right part', async () => {
    await open();
    await press(part('Response'));
    expect(feedback()).toBe('Not at ResponseThe response comes too late.');
    expect(part('Response').getAttribute('aria-label')).toBe('Response, not here');
    // The check says nothing about Data, so the map does.
    await press(part('Data'));
    expect(feedback()).toBe('Not at DataWhat Data does.');
    expect(container.querySelectorAll('.part-wrong')).toHaveLength(1);
  });

  it('still explains the other parts after the right answer', async () => {
    await open();
    await press(part('Entry point'));
    await press(part('Response'));
    expect(feedback()).toContain('The response comes too late.');
    expect(part('Entry point').classList).toContain('part-right');
    expect(button('Next')).toBeTruthy();
  });

  it('announces each answer, also the same one twice', async () => {
    await open();
    expect(find('.check-feedback').getAttribute('role')).toBe('status');
    await press(part('Response'));
    const first = find('.check-feedback').firstChild;
    await press(part('Response'));
    expect(find('.check-feedback').firstChild).not.toBe(first);
  });

  it('comes back to a skipped question, and starts again once all are answered', async () => {
    await open();
    await press(button('Skip this one'));
    await press(part('Logic'));
    await press(button('Next'));
    expect(find('.check-question').textContent).toContain('Question 1 of 2');
    await press(part('Entry point'));
    expect(button('Next')).toBeUndefined();
    await press(button('Start again'));
    expect(feedback()).toContain('Your turn');
    expect(app.getState().check.progress).toEqual({});
  });
});

describe('the map as an answer sheet (#51)', () => {
  it('hides progress, file labels and notes that could give the answer away', async () => {
    app.dispatch(rateCard({ cardId: 'x', rating: 'got' }));
    await open();
    expect(container.querySelectorAll('.schematic-parts button')).toHaveLength(6);
    expect(container.querySelector('.part-studied, .part-next, .wire-lit, .schematic-detail, .trace-pad-selected')).toBeNull();
    expect([...container.querySelectorAll('.part-note')].map((note) => note.textContent).join('')).toBe('');
    expect(part('Data').getAttribute('aria-label')).toBe('Data');
    expect(part('Data').hasAttribute('aria-pressed')).toBe(false);
  });

  it('does not ask about the parts in the order of the map', () => {
    expect(mixChecks([['request'], ['entry'], ['routing'], ['logic', 'logic 2'], ['data'], []])).toEqual(['request', 'routing', 'data', 'entry', 'logic', 'logic 2']);
  });
});

describe('matching files on the map (#51)', () => {
  it('asks for a file first', async () => {
    await openMatch();
    await press(part('Routing'));
    expect(feedback()).toContain('Pick a file first');
    expect(container.querySelector('.part-wrong')).toBeNull();
  });

  it('explains right and wrong matches, and shows matched files on their part', async () => {
    await openMatch();
    await press(file('Program.cs'));
    expect(file('Program.cs').getAttribute('aria-pressed')).toBe('true');
    await press(part('Routing'));
    expect(feedback()).toBe('Not at RoutingWhat Routing does. Program.cs does a different job.');
    await press(part('Entry point'));
    expect(feedback()).toBe('Correct: Entry pointProgram.cs starts it.');
    expect(file('Program.cs').textContent).toBe('Program.csMatched to Entry point');
    expect(part('Entry point').getAttribute('aria-label')).toBe('Entry point, correct, Program.cs');
    await press(file('main.swift')); await press(part('Entry point'));
    await press(file('routes.swift')); await press(part('Routing'));
    expect(feedback()).toBe('All matchedroutes.swift connects them.');
    expect(button('Start again')).toBeTruthy();
  });

  it('shows the explanation of a matched file again', async () => {
    await openMatch();
    await press(file('Program.cs')); await press(part('Entry point'));
    await press(file('main.swift'));
    expect(feedback()).toContain('Now pick its part');
    await press(file('Program.cs'));
    expect(feedback()).toContain('Program.cs starts it.');
    expect(file('Program.cs').getAttribute('aria-pressed')).toBe('false');
  });

  it('falls back to a list of jobs when they name no part', async () => {
    checks = { 'entry-point': [listMatch] };
    await openMatch();
    expect(container.querySelector('.schematic')).toBeNull();
    expect(find('#check-prompt').textContent).toBe('Match each file to the job it does.');
    const job = (text: string) => [...container.querySelectorAll<HTMLButtonElement>('.check-job')].find((item) => item.textContent?.startsWith(text))!;
    await press(file('routes.swift'));
    await press(job('Starts the app'));
    expect(feedback()).toContain('routes.swift does something else than this: “Starts the app”.');
    await press(job('Connects routes'));
    expect(feedback()).toBe('Correctroutes.swift connects them.');
    expect(job('Connects routes').textContent).toContain('routes.swift');
  });
});

describe('the Check screen around its checks (#51)', () => {
  it('keeps each kind where the learner left it', async () => {
    await open();
    await press(button('Skip this one'));
    await press(button('Match files'));
    expect(find('h1').textContent).toBe('Match each file to its job');
    await press(button('Place it'));
    expect(find('.check-question').textContent).toContain('Question 2 of 2');
  });

  it('says when there are no checks of a kind', async () => {
    checks = { logic: [placeIt('logic')] };
    await openMatch();
    expect(container.textContent).toContain('There are no checks of this kind yet.');
  });

  it('offers a retry when the map cannot load', async () => {
    failing.add('technologies');
    await open();
    expect(find('[role="alert"]').textContent).toContain('The checks could not be loaded.');
    failing.clear();
    await press(button('Retry'));
    expect(part('Logic')).toBeTruthy();
  });

  it('keeps the checks that did load, and retries the rest', async () => {
    failing.add('entry-point');
    await open();
    expect(find('.check-question').textContent).toContain('Question 1 of 1');
    expect(find('[role="alert"]').textContent).toContain('Some checks could not be loaded.');
    failing.clear();
    await press(button('Retry'));
    expect(find('.check-question').textContent).toContain('of 2');
  });

  it('stops the pop and shake for reduced motion', () => {
    expect(css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'))).toContain('animation:none');
  });
});
