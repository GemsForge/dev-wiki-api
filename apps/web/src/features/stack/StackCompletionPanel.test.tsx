import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { setStack, wikiReducer } from '../wiki/wikiSlice';
import { StackCompletionPanel } from './StackCompletionPanel';
import { testStackGraph } from './stackGraph.fixture';
import { fetchStackGraph, stackGraphReducer } from './stackGraphSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => vi.unstubAllGlobals());

async function renderPanel(selection: string[], loadGraph = true) {
  const store = configureStore({ reducer: { wiki: wikiReducer, stackGraph: stackGraphReducer } });
  store.dispatch(setStack(selection));
  if (loadGraph) store.dispatch(fetchStackGraph.fulfilled(testStackGraph, 'graph-loaded', undefined));
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  await act(async () => { root.render(<Provider store={store}><StackCompletionPanel /></Provider>); });
  const button = (name: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const cleanup = async () => { await act(async () => root.unmount()); container.remove(); };
  return { store, container, button, cleanup };
}

const itemText = (container: HTMLElement, label: string) =>
  Array.from(container.querySelectorAll('.completion-item')).find((item) => item.querySelector('.completion-name')?.textContent === label)?.textContent;

describe('stack completion panel', () => {
  it('labels every technology with its source in text, not color alone', async () => {
    const { container, cleanup } = await renderPanel(['Dapper']);

    expect(itemText(container, 'Dapper')).toContain('Chosen');
    expect(itemText(container, 'C# / .NET')).toContain('Implied');
    expect(itemText(container, 'C# / .NET')).toContain('Comes with Dapper. Dapper is a .NET library.');
    expect(itemText(container, 'React / TypeScript')).toContain('Suggested');
    await cleanup();
  });

  it('adds a suggestion to the stack, announces it, and keeps focus in the panel', async () => {
    const { store, container, button, cleanup } = await renderPanel(['C#', '.NET']);

    const add = button('Add Dapper');
    expect(add.textContent).toBe('Add');
    add.focus();
    await act(async () => { add.click(); });

    expect(store.getState().wiki.stack).toContain('Dapper');
    expect(itemText(container, 'Dapper')).toContain('Chosen');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Dapper added to your stack.');
    expect(document.activeElement).toBe(container.querySelector('#stack-completion-title'));
    await cleanup();
  });

  it('ignores a suggestion without changing the chosen stack', async () => {
    const { store, container, button, cleanup } = await renderPanel(['C#', '.NET']);

    await act(async () => { button('Ignore Dapper').click(); });

    expect(store.getState().wiki.stack).toEqual(['C#', '.NET']);
    expect(store.getState().wiki.dismissedSuggestions).toEqual(['dapper']);
    expect(itemText(container, 'Dapper')).toBeUndefined();
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Dapper ignored.');
    await cleanup();
  });

  it('changes a suggestion to an alternative for the same part', async () => {
    const { store, container, button, cleanup } = await renderPanel(['C#', '.NET']);

    await act(async () => { button('Use PostgreSQL instead of Dapper').click(); });

    expect(store.getState().wiki.stack).toContain('PostgreSQL');
    expect(store.getState().wiki.stack).not.toContain('Dapper');
    expect(itemText(container, 'PostgreSQL')).toContain('Chosen');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('PostgreSQL added instead of Dapper.');
    await cleanup();
  });

  it('says when a part has no technology and lets the learner pick a common choice', async () => {
    const { store, container, button, cleanup } = await renderPanel(['React', 'TypeScript']);

    const logic = Array.from(container.querySelectorAll('.part-coverage li')).find((item) => item.querySelector('.part-name')?.textContent === 'Logic')!;
    expect(logic.textContent).toContain('No technology yet. Common choices:');
    expect(Array.from(logic.querySelectorAll('button')).map((item) => item.textContent)).toEqual(['C# / .NET', 'Swift', 'Node.js / Express']);
    await act(async () => { button('Add Swift for Logic').click(); });

    expect(store.getState().wiki.stack).toContain('Swift');
    expect(logic.isConnected ? logic.textContent : '').toContain('Swift (chosen)');
    await cleanup();
  });

  it('uses real buttons for every action so they work from the keyboard', async () => {
    const { container, cleanup } = await renderPanel(['C#', '.NET']);

    const actions = Array.from(container.querySelectorAll('.completion-action'));
    expect(actions.length).toBeGreaterThan(0);
    for (const action of actions) {
      expect(action.tagName).toBe('BUTTON');
      expect((action as HTMLButtonElement).tabIndex).toBe(0);
      expect(action.getAttribute('aria-label')).toMatch(new RegExp(`^(Add|Ignore|Use) `));
    }
    expect(container.querySelector('section[aria-labelledby="stack-completion-title"]')).toBeTruthy();
    await cleanup();
  });

  it('keeps list semantics that Safari drops for unstyled lists', async () => {
    const { container, cleanup } = await renderPanel(['C#', '.NET']);

    const lists = Array.from(container.querySelectorAll('.stack-completion ul'));
    expect(lists).toHaveLength(2);
    expect(lists.every((list) => list.getAttribute('role') === 'list')).toBe(true);
    expect(lists[0].getAttribute('aria-label')).toBe('Technologies in your stack');
    expect(lists[1].getAttribute('aria-labelledby')).toBe('part-coverage-title');
    await cleanup();
  });

  it('says it is checking the stack while the graph loads', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
    const { container, cleanup } = await renderPanel(['C#'], false);

    expect(container.textContent).toContain('Checking what your stack needs…');
    await cleanup();
  });

  it('hands its messages to the page instead of announcing them itself', async () => {
    const onAnnounce = vi.fn();
    const store = configureStore({ reducer: { wiki: wikiReducer, stackGraph: stackGraphReducer } });
    store.dispatch(fetchStackGraph.fulfilled(testStackGraph, 'graph-loaded', undefined));
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><StackCompletionPanel onAnnounce={onAnnounce} /></Provider>); });

    await act(async () => { container.querySelector<HTMLButtonElement>('button[aria-label="Ignore Dapper"]')!.click(); });

    expect(onAnnounce).toHaveBeenCalledWith('Dapper ignored.');
    expect(container.querySelector('[role="status"]')).toBeNull();
    await act(async () => root.unmount()); container.remove();
  });

  it('loads the graph itself and explains when suggestions are unavailable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    const { container, cleanup } = await renderPanel(['C#'], false);
    await act(async () => { await new Promise((resolve) => window.setTimeout(resolve, 0)); });

    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/v1/technologies'));
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/v1/maps/web-api'));
    expect(container.textContent).toContain('Stack suggestions are unavailable right now. You can still build your wiki.');
    await cleanup();
  });
});
