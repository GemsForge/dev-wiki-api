import { act } from 'react';
import { configureStore } from '@reduxjs/toolkit';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guestProgressKey, readGuestProgress } from '../progress/guestProgress';
import { progressReducer } from '../progress/progressSlice';
import { openAccount, setScreen, wikiReducer } from '../wiki/wikiSlice';
import { AccountView } from './AccountView';
import { sendChange } from './accountApi';
import { accountReducer, fetchSession } from './accountSlice';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const store = () => configureStore({ reducer: { account: accountReducer, progress: progressReducer, wiki: wikiReducer } });
let app: ReturnType<typeof store>; let root: Root; let container: HTMLDivElement;
let signedInAs: string | null; let accountsReachable: boolean; let token: number;
let answer: { status: number; body?: unknown };
let posts: { url: string; init: RequestInit }[];

const button = (name: string) => [...container.querySelectorAll('button')].find((item) => item.textContent === name)!;
const field = (name: string) => container.querySelector<HTMLInputElement>(`#account-${name}`)!;
const press = async (name: string) => { await act(async () => { button(name).click(); }); };
const type = async (name: string, value: string) => {
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(field(name), value);
    field(name).dispatchEvent(new Event('input', { bubbles: true }));
  });
};

beforeEach(async () => {
  signedInAs = null; accountsReachable = true; token = 0; answer = { status: 204 }; posts = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    if (init.method === 'POST') {
      posts.push({ url, init });
      if (answer.status === 204) signedInAs = url.endsWith('/logout') ? null : url.endsWith('/progress') ? signedInAs : JSON.parse(init.body as string).email;
      return new Response(answer.body ? JSON.stringify(answer.body) : null, { status: answer.status });
    }
    token += 1;
    return accountsReachable ? Response.json({ signedIn: !!signedInAs, email: signedInAs, csrfToken: `token-${token}` }) : new Response(null, { status: 404 });
  }));
  app = store();
  app.dispatch(setScreen('deck')); app.dispatch(openAccount());
  await app.dispatch(fetchSession());
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
  await act(async () => { root.render(<Provider store={app}><AccountView /></Provider>); });
});

afterEach(async () => { await act(async () => root.unmount()); container.remove(); localStorage.clear(); vi.unstubAllGlobals(); });

describe('the account screen (#56)', () => {
  it('signs in with a fresh token, then goes back to the screen it was opened from', async () => {
    await type('email', ' learner@example.test ');
    await type('password', 'four unrelated words');
    await press('Sign in');

    expect(posts).toHaveLength(1);
    expect(posts[0].url).toMatch(/\/v1\/account\/login$/);
    expect(posts[0].init.credentials).toBe('include');
    expect(new Headers(posts[0].init.headers).get('X-DevWiki-CSRF')).toBe('token-2');
    expect(JSON.parse(posts[0].init.body as string)).toEqual({ email: 'learner@example.test', password: 'four unrelated words' });
    expect(app.getState().account).toEqual({ status: 'signedIn', email: 'learner@example.test' });
    expect(app.getState().wiki.screen).toBe('deck');
    expect(JSON.stringify(app.getState())).not.toContain('unrelated');
  });

  it('keeps the email when switching to sign-up, and checks both fields before sending', async () => {
    await type('email', 'learner@');
    await press('Create an account');
    expect(container.querySelector('h1')?.textContent).toBe('Create an account');
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(field('email').value).toBe('learner@');
    await type('password', 'too short');
    await press('Create account');

    expect(posts).toHaveLength(0);
    expect(document.activeElement).toBe(field('email'));
    for (const name of ['email', 'password']) {
      expect(field(name).getAttribute('aria-invalid')).toBe('true');
      expect(field(name).getAttribute('aria-describedby')).toContain(`account-${name}-error`);
    }

    await type('email', 'learner@example.test');
    await type('password', 'four unrelated words');
    await press('Create account');
    expect(posts[0].url).toMatch(/\/register$/);
    expect(app.getState().account.status).toBe('signedIn');
  });

  it('shows the API’s reason next to its field, or above the button', async () => {
    answer = { status: 401, body: { message: 'They don’t match.' } };
    await type('email', 'learner@example.test'); await type('password', 'wrong');
    await press('Sign in');
    expect(container.querySelector('.account-form > [role="alert"]')?.textContent).toBe('They don’t match.');

    await press('Create an account');
    answer = { status: 409, body: { message: 'Already used.', field: 'email' } };
    await type('password', 'four unrelated words');
    await press('Create account');
    expect(container.querySelector('#account-email-error')?.textContent).toBe('Already used.');
    expect(document.activeElement).toBe(field('email'));
  });

  it('explains an answer that is not from the accounts API', async () => {
    answer = { status: 502 };
    await type('email', 'learner@example.test'); await type('password', 'any');
    await press('Sign in');
    expect(container.querySelector('.account-form > [role="alert"]')?.textContent).toContain('couldn’t reach');
  });

  it('signs out', async () => {
    signedInAs = 'learner@example.test';
    await act(async () => { await app.dispatch(fetchSession()); });
    expect(container.querySelector('.page-lede')?.textContent).toContain('learner@example.test');
    await press('Sign out');
    expect(posts[0].url).toMatch(/\/logout$/);
    expect(app.getState().account).toEqual({ status: 'guest', email: null });
    expect(container.querySelector('.account-status')?.textContent).toBe('You’re signed out.');
  });

  it('says so when the API has no accounts, and can try again', async () => {
    accountsReachable = false;
    await act(async () => { await app.dispatch(fetchSession()); });
    expect(field('email')).toBeNull();
    accountsReachable = true;
    await press('Try again');
    expect(field('email')).toBeTruthy();
  });

  it('sends a learner’s change only while that learner is signed in', async () => {
    signedInAs = 'learner@example.test';
    await sendChange('/v1/progress', { cards: [] }, 'learner@example.test');
    expect(posts).toHaveLength(1);
    signedInAs = 'someone-else@example.test';
    await expect(sendChange('/v1/progress', { cards: [] }, 'learner@example.test')).rejects.toThrow();
    expect(posts).toHaveLength(1);
  });
});

describe('moving guest progress into an account (#58)', () => {
  const card = { cardId: 'request-1', rating: 'got', step: 1, ratedAt: '2027-01-02T09:00:00.000Z', dueAt: '2027-01-05T00:00:00.000Z' };
  const offer = () => container.querySelector('.move-progress');
  const signUp = async () => {
    await press('Create an account');
    await type('email', 'learner@example.test'); await type('password', 'four unrelated words');
    await press('Create account');
  };

  beforeEach(() => localStorage.setItem(guestProgressKey, JSON.stringify({ cards: [card] })));

  it('offers it after sign-up, and sends nothing until the learner says yes', async () => {
    await signUp();
    expect(app.getState().wiki.screen).toBe('account');
    expect(offer()?.textContent).toContain('1 card was rated');
    expect(document.activeElement).toBe(container.querySelector('h1'));
    expect(posts).toHaveLength(1);

    await press('Move my progress');
    expect(posts[1].url).toMatch(/\/v1\/progress$/);
    expect(JSON.parse(posts[1].init.body as string)).toEqual({ cards: [card] });
    expect(readGuestProgress()).toEqual({});
    expect(offer()).toBeNull();
    expect(container.querySelector('.account-status')?.textContent).toBe('Your progress is in your account now.');
    expect(document.activeElement).toBe(container.querySelector('h1'));
  });

  it('keeps the browser copy after "Not now", and offers it again on the account screen', async () => {
    await signUp();
    await press('Not now, back to studying');
    expect(app.getState().wiki.screen).toBe('deck');
    expect(Object.keys(readGuestProgress())).toEqual(['request-1']);
    expect(posts).toHaveLength(1);
    await act(async () => { app.dispatch(openAccount()); });
    expect(offer()).toBeTruthy();
  });

  it('keeps the browser copy when the move fails, and can try again', async () => {
    await signUp();
    answer = { status: 500 };
    await press('Move my progress');
    expect(offer()?.querySelector('[role="alert"]')?.textContent).toContain('still in this browser');
    expect(Object.keys(readGuestProgress())).toEqual(['request-1']);
    answer = { status: 204 };
    await press('Move my progress');
    expect(readGuestProgress()).toEqual({});
  });

  it('sends nothing when another tab has signed in as someone else', async () => {
    await signUp();
    signedInAs = 'someone-else@example.test';
    await press('Move my progress');
    expect(posts).toHaveLength(1);
    expect(Object.keys(readGuestProgress())).toEqual(['request-1']);
  });
});
