import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../App';
import { accountReducer, fetchSession } from '../account/accountSlice';
import { checkReducer } from '../check/checkSlice';
import { mapReducer } from '../map/mapSlice';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { themeReducer } from '../theme/themeSlice';
import { contentReducer } from '../wiki/contentSlice';
import { openDeck, setScreen, wikiReducer } from '../wiki/wikiSlice';
import { guestProgressKey, readGuestProgress } from './guestProgress';
import { loadAccountProgress, progressReducer, rateCard } from './progressSlice';
import { mergeProgress, parseProgress, schedule, type CardProgress, type CardProgressMap, type CardRating } from './reviewSchedule';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const learner = 'learner@example.test';
const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000);
const rated = (cardId: string, rating: CardRating, days: number): CardProgress => schedule(cardId, rating, undefined, daysAgo(days));
const keep = (...cards: CardProgress[]) => localStorage.setItem(guestProgressKey, JSON.stringify({ cards }));

const store = () => configureStore({ reducer: { account: accountReducer, check: checkReducer, content: contentReducer, map: mapReducer, progress: progressReducer, stackGraph: stackGraphReducer, theme: themeReducer, wiki: wikiReducer } });
let root: Root; let container: HTMLDivElement; let app: ReturnType<typeof store>;
/** A small stand-in for the API: who is signed in, what each account stored, and what fails. */
let api: { email: string | null; accounts: Record<string, CardProgressMap>; failing: 'GET' | 'POST' | null; posts: CardProgress[][] };

const conceptBody = (id: string) => ({
  id, title: id, sections: [], examples: [], relatedConcepts: [],
  deck: { schemaVersion: 1, conceptId: id, cards: [1, 2].map((number) => ({ id: `${id}-${number}`, number, rarity: 'common', question: `${id} question ${number}?`, answer: 'Sample.', flowSteps: ['a', 'b'], whereYoullFindIt: [] })) },
});

async function respond(url: string, init?: RequestInit) {
  const path = url.split('/v1/')[1];
  const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
  if (path === 'account/session') return ok({ signedIn: api.email !== null, email: api.email, csrfToken: 'token' });
  if (path === 'progress') {
    const method = init?.method ?? 'GET';
    if (api.failing === method) return { ok: false, status: 500, json: async () => ({}) };
    if (!api.email) return { ok: false, status: 401, json: async () => ({}) };
    if (method === 'POST') {
      const body = JSON.parse(String(init!.body));
      api.posts.push(body.cards);
      api.accounts[api.email] = mergeProgress(api.accounts[api.email] ?? {}, parseProgress(body));
    }
    return ok({ cards: Object.values(api.accounts[api.email] ?? {}) });
  }
  if (path.startsWith('maps/')) return ok(testStackGraph.map);
  if (path === 'technologies') return ok(testStackGraph.technologies);
  return ok(path.startsWith('concepts/') ? conceptBody(path.slice(9)) : []);
}

const find = <T extends HTMLElement>(selector: string) => container.querySelector<T>(selector)!;
const button = (name: string) => [...container.querySelectorAll('button')].find((item) => item.textContent === name)!;
const press = async (item: HTMLElement) => { await act(async () => { item.click(); }); };
const rate = async (cardId: string, rating: CardRating) => { await act(async () => { app.dispatch(rateCard({ cardId, rating })); }); };
const ratings = () => Object.fromEntries(Object.values(app.getState().progress.cards).map((card) => [card.cardId, card.rating]));
const dueLink = () => find('.review-link')?.getAttribute('aria-label') ?? null;
const sessionChanged = async () => { await act(async () => { await app.dispatch(fetchSession()); }); };

async function load() {
  app = store();
  app.dispatch(setScreen('map'));
  root = createRoot(container);
  await act(async () => { root.render(<Provider store={app}><App /></Provider>); });
}
async function reload() {
  await act(async () => root.unmount());
  await load();
}

beforeEach(() => {
  api = { email: null, accounts: {}, failing: null, posts: [] };
  vi.stubGlobal('fetch', vi.fn(respond));
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.stubGlobal('scrollTo', vi.fn());
  container = document.createElement('div'); document.body.append(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); localStorage.clear(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('saved progress (#52)', () => {
  it('keeps a guest\'s ratings in the browser for the next visit, and never sends them', async () => {
    await load();
    await rate('request-1', 'got');
    await reload();
    expect(ratings()).toEqual({ 'request-1': 'got' });
    expect(api.posts).toEqual([]);
    expect(find('.part-box').getAttribute('aria-label')).toContain('1 of 2 cards known');
    expect(find('.progress-ring').style.getPropertyValue('--share')).toBe('0.5');
  });

  it('keeps a learner\'s ratings in their account, and nothing in the browser', async () => {
    api.email = learner;
    await load();
    await rate('request-1', 'almost');
    expect(api.posts.map((cards) => cards.map((card) => card.cardId))).toEqual([['request-1']]);
    expect(localStorage.getItem(guestProgressKey)).toBeNull();
    await reload();
    expect(ratings()).toEqual({ 'request-1': 'almost' });
  });

  it('switches between guest and account progress without mixing them', async () => {
    keep(rated('request-1', 'got', 1));
    api.accounts[learner] = { 'data-1': rated('data-1', 'learning', 1) };
    await load();
    expect(ratings()).toEqual({ 'request-1': 'got' });
    api.email = learner;
    await sessionChanged();
    expect(ratings()).toEqual({ 'data-1': 'learning' });
    api.email = null;
    await sessionChanged();
    expect(ratings()).toEqual({ 'request-1': 'got' });
    expect(Object.keys(readGuestProgress())).toEqual(['request-1']);
    expect(Object.keys(api.accounts[learner])).toEqual(['data-1']);
  });

  it('never saves a rating to someone else who signed in from another tab', async () => {
    api.email = learner;
    await load();
    api.email = 'other@example.test';
    api.accounts[api.email] = { 'data-1': rated('data-1', 'got', 1) };
    await rate('request-1', 'got');
    expect(api.posts).toEqual([]);
    expect(app.getState().progress.owner).toBe('other@example.test');
    expect(ratings()).toEqual({ 'data-1': 'got' });
  });

  it('says so when another tab signed the learner out', async () => {
    api.email = learner;
    await load();
    api.email = null;
    await rate('request-1', 'got');
    expect(find('.progress-notice').textContent).toContain('You were signed out');
    expect(ratings()).toEqual({});
    await rate('data-1', 'got');
    expect(find('.progress-notice').textContent).toBe('');
    expect(Object.keys(readGuestProgress())).toEqual(['data-1']);
  });

  it('keeps ratings that could not be saved, and saves them all on a retry', async () => {
    api.email = learner; api.failing = 'POST';
    await load();
    await rate('request-1', 'got');
    await rate('request-2', 'got');
    expect(find('.progress-notice').textContent).toContain('aren’t saved yet');
    expect(ratings()).toEqual({ 'request-1': 'got', 'request-2': 'got' });
    api.failing = null;
    await press(button('Try again'));
    expect(Object.keys(api.accounts[learner])).toEqual(['request-1', 'request-2']);
    expect(find('.progress-notice').textContent).toBe('');
    expect(app.getState().progress.unsaved).toEqual({});
  });

  it('keeps a rating that was saved while older progress was still loading', async () => {
    api.email = learner;
    await load();
    const pending = loadAccountProgress.pending('late', learner);
    await act(async () => { app.dispatch(pending); });
    await rate('request-1', 'got');
    await act(async () => { app.dispatch(loadAccountProgress.fulfilled({}, 'late', learner)); });
    expect(ratings()).toEqual({ 'request-1': 'got' });
  });

  it('offers a retry when saved progress cannot load', async () => {
    api.email = learner; api.failing = 'GET';
    api.accounts[learner] = { 'data-1': rated('data-1', 'got', 1) };
    await load();
    expect(find('.progress-notice').textContent).toContain('couldn’t be loaded');
    api.failing = null;
    await press(button('Try again'));
    expect(ratings()).toEqual({ 'data-1': 'got' });
    expect(find('.progress-notice').textContent).toBe('');
  });

  it('says so when the browser refuses to store a guest\'s progress', async () => {
    await load();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    await rate('request-1', 'got');
    expect(find('.progress-notice').textContent).toContain('isn’t letting Dev Wiki save');
    expect(ratings()).toEqual({ 'request-1': 'got' });
  });
});

describe('the review queue (#52)', () => {
  it('counts due cards in the header, leaving out cards that no deck has any more', async () => {
    keep(rated('request-1', 'got', 1), rated('removed-1', 'learning', 1));
    await load();
    expect(dueLink()).toBeNull();
    await rate('data-1', 'learning');
    expect(dueLink()).toBe('1 due for review');
  });

  it('asks the longest due card first, across decks, and ends when nothing is due', async () => {
    keep(rated('data-1', 'learning', 1), rated('request-2', 'got', 9));
    await load();
    await press(find('.review-link'));
    expect(document.title).toBe('Review — Dev Wiki');
    expect(container.querySelectorAll('.primary-nav [aria-current="page"]')).toHaveLength(1);
    expect(find('.card-front').textContent).toContain('request question 2?');
    await press(find('.card-front'));
    await press(button('Got it'));
    expect(find('[role="status"]:not(.progress-notice)').textContent).toBe('Request card 2: Got it. It comes back in 7 days.');
    expect(find('.card-front').textContent).toContain('data question 1?');
    expect(document.activeElement).toBe(find('.card-front'));
    await press(find('.card-front'));
    await press(button('Almost'));
    expect(container.textContent).toContain('That’s every card for now. Your next card comes back tomorrow.');
    expect(document.activeElement).toBe(find('h1'));
    expect(dueLink()).toBeNull();
  });

  it('puts a card that is still being learned at the end of the queue', async () => {
    keep(rated('request-1', 'learning', 2), rated('data-1', 'learning', 1));
    await load();
    await press(find('.review-link'));
    await press(find('.card-front'));
    await press(button('Still learning'));
    expect(find('.card-front').textContent).toContain('data question 1?');
    expect([...container.querySelectorAll('.review-queue b')].map((item) => item.textContent)).toEqual(['data question 1?', 'request question 1?']);
    expect(dueLink()).toBe('2 due for review');
  });

  it('marks a known card that is due again in its deck', async () => {
    keep(rated('request-1', 'got', 9));
    await load();
    await act(async () => { app.dispatch(openDeck('request')); });
    expect(find('.deck-set').textContent).toContain('got it, due for review');
  });
});
