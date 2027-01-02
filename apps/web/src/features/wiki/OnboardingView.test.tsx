import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { fetchStackGraph, stackGraphReducer } from '../stack/stackGraphSlice';
import { contentReducer, fetchConcepts } from './contentSlice';
import { OnboardingView } from './OnboardingView';
import { setStack, wikiReducer } from './wikiSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.unstubAllGlobals());

function setup(preloadConcepts = true) {
  const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer, stackGraph: stackGraphReducer } });
  store.dispatch(fetchStackGraph.fulfilled(testStackGraph, 'graph-loaded', undefined));
  if (preloadConcepts) store.dispatch(fetchConcepts.fulfilled([], 'concepts-loaded', undefined));
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  return { store, container, root };
}

async function render(store: ReturnType<typeof setup>['store'], root: ReturnType<typeof createRoot>) {
  await act(async () => { root.render(<Provider store={store}><OnboardingView /></Provider>); });
}

describe('onboarding project context', () => {
  it('offers the required project and stack choices as keyboard-focusable pressed buttons', async () => {
    const { store, container, root } = setup();
    await render(store, root);

    for (const name of ['Web app', 'API', 'Mobile app', 'C#', '.NET', 'Node.js', 'React', 'TypeScript', 'Next.js', 'Redux', 'Dapper', 'SQLite', 'PostgreSQL', 'React Native']) {
      const button = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.trim().replace(/^✓\s*/, '') === name);
      expect(button, name).toBeTruthy();
      expect(button?.tagName).toBe('BUTTON');
      expect(button?.tabIndex).toBe(0);
      expect(button?.getAttribute('aria-pressed')).not.toBeNull();
    }

    const type = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.trim() === 'Mobile app')!;
    const react = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.trim() === 'React')!;
    await act(async () => { type.click(); react.click(); });
    expect(store.getState().wiki.projectType).toBe('mobile');
    expect(store.getState().wiki.stack).toContain('React');
    expect(container.querySelector('fieldset[aria-describedby="project-type-description"] #project-type-description')).toBeTruthy();
    expect(container.querySelector('#stack-options-help')).toBeTruthy();

    await act(async () => root.unmount()); container.remove();
  });

  it('offers "Only show my stack", off until the learner turns it on (#48)', async () => {
    const { store, container, root } = setup();
    await render(store, root);
    const setting = container.querySelector<HTMLInputElement>('.own-stack-setting input')!;
    expect(setting.closest('label')?.textContent).toBe('Only show my stack');
    expect(setting.checked).toBe(false);
    await act(async () => { setting.click(); });
    expect(store.getState().wiki.onlyMyStack).toBe(true);
    await act(async () => root.unmount()); container.remove();
  });

  it('announces an empty stack and prevents submitting it', async () => {
    const { store, container, root } = setup();
    store.dispatch(setStack([]));
    await render(store, root);

    expect(container.querySelector('[role="status"]')?.textContent).toContain('Choose at least one');
    expect(container.querySelector('fieldset[aria-describedby="stack-options-help stack-selection-status"]')).toBeTruthy();
    const submit = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('Build my wiki'));
    expect(submit?.disabled).toBe(true);

    await act(async () => root.unmount()); container.remove();
  });

  it('keeps the selected context in Redux when a guide loads and opens the map', async () => {
    const topic = {
      slug: 'program-entry-point', stackKey: 'csharp-dotnet', title: 'What belongs in Program.cs?', summary: 'API startup', readTimeMinutes: 5,
      sections: [], quiz: { prompt: '', context: '', options: [], correctOptionId: 'a', explanation: '' },
      exercise: { title: '', prompt: '', starterCode: '', reflection: '', hint: '' },
    };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => topic }));
    const { store, container, root } = setup();
    await render(store, root);
    const mobile = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.trim() === 'Mobile app')!;
    const react = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.trim().replace(/^✓\s*/, '') === 'React')!;
    await act(async () => { mobile.click(); react.click(); });
    const submit = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('Build my wiki'))!;
    await act(async () => {
      submit.click();
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    expect(store.getState().wiki.screen).toBe('map');
    expect(store.getState().wiki.projectType).toBe('mobile');
    expect(store.getState().wiki.stack).toContain('React');

    await act(async () => root.unmount()); container.remove();
  });

  it('announces the loading state while preparing the selected guide', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { store, container, root } = setup();
    await render(store, root);
    const submit = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('Build my wiki'))!;
    submit.focus();
    await act(async () => { submit.click(); });

    expect(Array.from(container.querySelectorAll('[role="status"]')).some((item) => item.textContent?.includes('Preparing your wiki'))).toBe(true);
    expect(submit.disabled).toBe(false);
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(submit);

    await act(async () => root.unmount()); container.remove();
  });

  it('keeps an API error on setup, announces it, and offers retry', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const { store, container, root } = setup();
    await render(store, root);
    const submit = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('Build my wiki'))!;
    await act(async () => {
      submit.click();
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    expect(store.getState().wiki.screen).toBe('setup');
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('learning service could not load this topic');
    expect(alert?.querySelector('button')?.textContent).toBe('Try again');
    expect(alert?.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(alert);
    expect(document.activeElement).not.toBe(document.body);

    await act(async () => root.unmount()); container.remove();
  });

  it('retries both topic and concept requests after a cold failure and opens the map when both succeed', async () => {
    const topic = {
      slug: 'program-entry-point', stackKey: 'csharp-dotnet', title: 'What belongs in Program.cs?', summary: 'API startup', readTimeMinutes: 5,
      sections: [], quiz: { prompt: '', context: '', options: [], correctOptionId: 'a', explanation: '' },
      exercise: { title: '', prompt: '', starterCode: '', reflection: '', hint: '' },
    };
    let requestNumber = 0;
    const fetchMock = vi.fn((url: string) => {
      requestNumber += 1;
      if (requestNumber <= 2) return Promise.reject(new TypeError('Network unavailable'));
      return Promise.resolve({ ok: true, status: 200, json: async () => url.endsWith('/concepts') ? [] : topic });
    });
    vi.stubGlobal('fetch', fetchMock);
    const { store, container, root } = setup(false);
    await render(store, root);
    const submit = Array.from(container.querySelectorAll('button')).find((item) => item.textContent?.includes('Build my wiki'))!;
    await act(async () => { submit.focus(); submit.click(); await new Promise((resolve) => window.setTimeout(resolve, 0)); });
    expect(store.getState().wiki.screen).toBe('setup');
    expect(store.getState().content.status).toBe('failed');
    expect(store.getState().content.conceptsStatus).toBe('failed');
    expect(document.activeElement).toBe(container.querySelector('[role="alert"]'));

    const retry = container.querySelector<HTMLButtonElement>('[role="alert"] button')!;
    await act(async () => { retry.click(); await new Promise((resolve) => window.setTimeout(resolve, 0)); });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(store.getState().content.status).toBe('succeeded');
    expect(store.getState().content.conceptsStatus).toBe('succeeded');
    expect(store.getState().wiki.screen).toBe('map');
    expect(document.activeElement).not.toBe(document.body);

    await act(async () => root.unmount()); container.remove();
  });

  it('completes the chosen stack between the stack choices and the build button', async () => {
    const { store, container, root } = setup();
    store.dispatch(setStack(['Next.js']));
    await render(store, root);

    const panel = container.querySelector('.stack-completion')!;
    expect(panel.previousElementSibling?.matches('fieldset')).toBe(true);
    expect(panel.nextElementSibling?.classList.contains('setup-footer')).toBe(true);
    expect(panel.textContent).toContain('React / TypeScriptImplied');
    expect(container.querySelector('.visually-hidden')).toBeNull();

    await act(async () => root.unmount()); container.remove();
  });

  it('announces a stack change once, with the action and the new count together', async () => {
    const { store, container, root } = setup();
    await render(store, root);

    const add = container.querySelector<HTMLButtonElement>('button[aria-label="Use SQLite instead of Dapper"]')!;
    await act(async () => { add.click(); });

    const statuses = Array.from(container.querySelectorAll('[role="status"]'));
    expect(statuses).toHaveLength(1);
    expect(statuses[0].textContent).toBe('SQLite added instead of Dapper. 3 technologies selected.');
    expect(container.querySelector('.setup-footer > span .sr-only')?.textContent).toBe('SQLite added instead of Dapper. ');

    const chip = Array.from(container.querySelectorAll<HTMLButtonElement>('.stack-chip')).find((item) => item.textContent?.trim() === 'Redux')!;
    await act(async () => { chip.click(); });
    expect(statuses[0].textContent).toBe('4 technologies selected.');

    await act(async () => root.unmount()); container.remove();
  });

  it('keeps the heading outside the hero disclosure and reports the selection count', async () => {
    const { store, container, root } = setup();
    store.dispatch(setStack(['React']));
    await render(store, root);
    expect(container.querySelector('.setup-footer > span')?.textContent).toBe(`${store.getState().wiki.stack.length} technologies selected.`);
    const disclosure = container.querySelector<HTMLButtonElement>('.intro-disclosure')!;
    expect(disclosure.getAttribute('aria-expanded')).toBe('false');
    await act(async () => { disclosure.click(); });
    expect(disclosure.getAttribute('aria-expanded')).toBe('true');
    expect(container.querySelector('#onboarding-intro-content h1')).toBeNull();
    expect(container.querySelector('.onboarding-intro > h1')?.textContent).toContain('So, you want');
    expect(container.querySelector('#onboarding-intro-content .intro-copy')).toBeTruthy();
    expect(container.querySelector('main[aria-label="Set up your developer wiki"]')).toBeTruthy();
    await act(async () => root.unmount()); container.remove();
  });
});
