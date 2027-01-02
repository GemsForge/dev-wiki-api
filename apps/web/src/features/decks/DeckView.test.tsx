import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mapReducer } from '../map/mapSlice';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { contentReducer } from '../wiki/contentSlice';
import type { CardRarity } from '../wiki/types';
import { openDeck, setOnlyMyStack, setStack, wikiReducer } from '../wiki/wikiSlice';
import { progressReducer } from '../progress/progressSlice';
import { schedule, type CardRating } from '../progress/reviewSchedule';
import { nextCardIndex } from './nextCard';
import { DeckView } from './DeckView';
import css from './decks.css?raw';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const card = (number: number, rarity: CardRarity) => ({
  id: `logic-${number}`, number, rarity, question: `Question ${number}?`, answer: `Answer ${number}.`, flowSteps: ['First', 'Then'],
  whereYoullFindIt: [{ stackKey: 'csharp-dotnet', location: '`Add…` calls', fileName: 'Program.cs' }, { stackKey: 'swift', location: 'In `main()`', fileName: 'main.swift' }],
});
const logic = {
  schemaVersion: 1, id: 'logic', title: 'Logic', summary: '', category: 'sample', order: 4, readTimeMinutes: 1, sections: [], examples: [], relatedConcepts: [],
  deck: { schemaVersion: 1, conceptId: 'logic', cards: [card(1, 'common'), card(2, 'rare'), card(3, 'epic')] },
};

const store = () => configureStore({ reducer: { content: contentReducer, map: mapReducer, progress: progressReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
let app: ReturnType<typeof store>; let root: Root; let container: HTMLDivElement; let concept: unknown; let conceptOk: boolean;

const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const button = (name: string) => [...container.querySelectorAll('button')].find((item) => item.textContent === name)!;
const press = async (item: HTMLElement) => { await act(async () => { item.click(); }); };
const space = async (target: Element) => { const event = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }); await act(async () => { target.dispatchEvent(event); }); return event; };
const ratingButtons = () => [...container.querySelectorAll('.deck-rating button')].map((item) => item.textContent);

async function open() {
  app.dispatch(openDeck('logic'));
  await act(async () => { root.render(<Provider store={app}><DeckView /></Provider>); });
}

beforeEach(() => {
  concept = logic; conceptOk = true;
  vi.stubGlobal('fetch', vi.fn(async (url: string) => url.endsWith('/stacks')
    ? { ok: true, json: async () => [{ key: 'csharp-dotnet', label: 'C# / .NET', category: 'x' }, { key: 'swift', label: 'Swift', category: 'x' }] }
    : url.endsWith('/technologies') ? { ok: true, json: async () => testStackGraph.technologies }
      : url.includes('/maps/') ? { ok: true, json: async () => testStackGraph.map }
        : url.endsWith('/concepts') ? { ok: true, json: async () => [] }
          : { ok: conceptOk, status: conceptOk ? 200 : 500, json: async () => concept }));
  app = store();
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

describe('the Decks screen (#50)', () => {
  it('shows a framed card with its part, number and rarity', async () => {
    await open();
    expect(find('.card-front').textContent).toContain('Logic#01Question 1?');
    expect(find('.card-front .card-rarity').textContent).toBe('common');
    expect(find('.flip-card').classList).toContain('rarity-common');
    expect(container.textContent).toContain('Card 1 of 3');
  });

  it('flips by click and back, keeping the hidden side out of reach', async () => {
    await open();
    const [front, back] = [find('.card-front'), find('.card-back')];
    expect([front.hasAttribute('inert'), back.hasAttribute('inert')]).toEqual([false, true]);
    await press(front);
    expect([front.hasAttribute('inert'), back.hasAttribute('inert')]).toEqual([true, false]);
    expect(document.activeElement).toBe(find('.card-answer'));
    await press(button('Flip back'));
    expect([front.hasAttribute('inert'), back.hasAttribute('inert')]).toEqual([false, true]);
    expect(document.activeElement).toBe(front);
  });

  it('flips with Space from the heading or the answer, and leaves Space on buttons alone', async () => {
    await open();
    expect((await space(find('h1'))).defaultPrevented).toBe(true);
    expect(find('.flip-card').classList).toContain('flipped');
    expect((await space(button('Got it'))).defaultPrevented).toBe(false);
    expect(find('.flip-card').classList).toContain('flipped');
    await space(find('.card-answer'));
    expect(find('.flip-card').classList).not.toContain('flipped');
  });

  it('offers the three ratings only once the card is flipped', async () => {
    await open();
    expect(ratingButtons()).toEqual([]);
    await press(find('.card-front'));
    expect(ratingButtons()).toEqual(['Still learning', 'Almost', 'Got it']);
  });

  it('records a rating, then moves focus to the next card, question side up', async () => {
    await open();
    await press(find('.card-front'));
    await press(button('Got it'));
    expect(app.getState().progress.cards['logic-1']).toMatchObject({ rating: 'got', step: 1 });
    expect(find('.card-front').textContent).toContain('Question 2?');
    expect(find('.flip-card').classList).not.toContain('flipped');
    expect(document.activeElement).toBe(find('.card-front'));
    expect(find('[role="status"]').textContent).toBe('Card 1: Got it. It comes back in 3 days.');
    expect(find('.deck-set').textContent).toContain('common, got it');
    expect(find('.deck-count').textContent).toContain('1 of 3');
  });

  it('brings back cards that were not "Got it", and says when the set is done', async () => {
    await open();
    for (const rating of ['Almost', 'Got it', 'Got it']) { await press(find('.card-front')); await press(button(rating)); }
    expect(find('.card-front').textContent).toContain('Question 1?');
    await press(find('.card-front')); await press(button('Got it'));
    expect(find('[role="status"]').textContent).toBe('You got every card in the Logic set. This one comes back in 3 days.');
  });

  it('marks the learner\'s own stack in words', async () => {
    await open();
    expect(find('.own-stack').textContent).toContain('C# / .NETYour stack');
    await act(async () => { app.dispatch(setStack(['Swift'])); });
    expect([...container.querySelectorAll('.own-stack')].map((item) => item.textContent)).toEqual([expect.stringContaining('SwiftYour stack')]);
  });

  it('leaves out other stacks when only the learner\'s stack is shown (#48)', async () => {
    app.dispatch(setOnlyMyStack(true));
    await open();
    expect([...container.querySelectorAll('.card-places li')].map((item) => item.textContent)).toEqual([expect.stringContaining('C# / .NET')]);
    await act(async () => { app.dispatch(setStack(['Redux'])); });
    expect(find('.card-places').textContent).toContain('No Redux example yet.');
  });

  it('opens a card from the set', async () => {
    await open();
    await press(container.querySelectorAll<HTMLButtonElement>('.deck-set-card')[2]);
    expect(find('.card-front').textContent).toContain('Question 3?');
    expect(container.querySelectorAll('.deck-set-card')[2].getAttribute('aria-current')).toBe('true');
  });

  it('shows where the deck sits, and lights the wiring when its set is done', async () => {
    await open();
    const strip = () => [...container.querySelectorAll<HTMLButtonElement>('.part-strip button')];
    expect(strip().map((item) => item.textContent)).toEqual(['Request', 'Entry point', 'Routing', 'Logic', 'Data', 'Response']);
    expect(strip().filter((item) => item.getAttribute('aria-current')).map((item) => item.textContent)).toEqual(['Logic']);
    expect(container.querySelectorAll('.strip-wire-lit')).toHaveLength(0);
    for (let count = 0; count < 3; count += 1) { await press(find('.card-front')); await press(button('Got it')); }
    expect(strip()[3].getAttribute('aria-label')).toBe('Logic: studied');
    expect(container.querySelectorAll('.strip-wire-lit').length).toBeGreaterThan(0);
    await press(button('Data'));
    expect(app.getState().wiki.activeTopic).toBe('data');
  });

  it('goes back to this part on the map', async () => {
    await open();
    await press(button('See it on the map'));
    expect(app.getState().wiki.screen).toBe('map');
    expect(app.getState().map.selectedPartId).toBe('logic');
  });

  it('explains an empty deck', async () => {
    concept = { ...logic, deck: { ...logic.deck, cards: [] } };
    await open();
    expect(container.textContent).toContain('This part has no cards yet.');
  });

  it('offers a retry when the cards cannot load', async () => {
    conceptOk = false;
    await open();
    expect(find('[role="alert"]').textContent).toContain('Could not load these cards.');
    conceptOk = true;
    await press(button('Try again'));
    expect(find('.card-front')).toBeTruthy();
  });

  it('replaces the turn with a fade for reduced motion', () => {
    const reduced = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reduced).toMatch(/\.flipped \.flip-card-turn,\.card-back \{ transform:none; \}/);
    expect(reduced).toMatch(/animation:card-fade/);
  });
});

describe('nextCardIndex', () => {
  it('goes round the deck past cards already known', () => {
    const cards = logic.deck.cards;
    const rated = (ratings: Record<string, CardRating>) => Object.fromEntries(Object.entries(ratings).map(([id, rating]) => [id, schedule(id, rating, undefined, new Date())]));
    expect(nextCardIndex(cards, {})).toBe(0);
    expect(nextCardIndex(cards, rated({ 'logic-1': 'got', 'logic-3': 'almost' }), 1)).toBe(2);
    expect(nextCardIndex(cards, rated({ 'logic-1': 'got', 'logic-2': 'learning', 'logic-3': 'got' }), 1)).toBe(1);
    expect(nextCardIndex(cards, rated({ 'logic-1': 'got', 'logic-2': 'got', 'logic-3': 'got' }), 1)).toBeNull();
  });
});
