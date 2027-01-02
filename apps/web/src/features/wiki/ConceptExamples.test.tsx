import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testStackGraph } from '../stack/stackGraph.fixture';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { ConceptExamples } from './ConceptExamples';
import { contentReducer } from './contentSlice';
import type { WikiConcept } from './types';
import { setOnlyMyStack, setStack, wikiReducer } from './wikiSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const example = (key: string, code: string) => ({ id: `${key}-example`, stackKeys: [key], language: key, scenario: 'Same scenario.', caption: 'Starts with `Run`.', code });
const concept: WikiConcept = {
  schemaVersion: 1, id: 'entry-point', title: 'Entry point', summary: '', category: 'sample', order: 1, readTimeMinutes: 1, sections: [], relatedConcepts: [],
  examples: [example('csharp-dotnet', 'csharp code'), example('swift', 'swift code')],
  goDeeper: { tradeOffs: [], stackDifferences: [{ stackKey: 'swift', note: 'Swift calls `execute`.' }, { stackKey: 'react-typescript', note: 'React mounts a component.' }] },
};
const stacks = [['csharp-dotnet', 'C# / .NET'], ['swift', 'Swift'], ['react-typescript', 'React / TypeScript'], ['redux', 'Redux']].map(([key, label]) => ({ key, label, category: 'x' }));

const store = () => configureStore({ reducer: { content: contentReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
let app: ReturnType<typeof store>; let root: Root; let container: HTMLDivElement;
const button = (name: string) => [...container.querySelectorAll('button')].find((item) => item.textContent === name)!;
const press = async (item: HTMLElement) => { await act(async () => { item.click(); }); };
const panel = () => container.querySelector('.peek-panel');
const peekNames = () => [...container.querySelectorAll('.peek-stacks button')].map((item) => item.textContent);

async function open(stack: string[], shown = concept) {
  app.dispatch(setStack(stack));
  await act(async () => { root.render(<Provider store={app}><ConceptExamples concept={shown} /></Provider>); });
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, json: async () => url.endsWith('/stacks') ? stacks : url.endsWith('/technologies') ? testStackGraph.technologies : testStackGraph.map })));
  app = store();
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});
afterEach(async () => { await act(async () => root.unmount()); container.remove(); vi.unstubAllGlobals(); });

describe('Peek at another stack (#48)', () => {
  it('opens the concept in another stack beside the learner\'s own, and closes back to it', async () => {
    await open(['C#', '.NET']);
    expect(container.textContent).toContain('csharp code');
    expect(container.textContent).not.toContain('swift code');
    await press(button('Swift'));
    expect(container.textContent).toContain('csharp code');
    expect(panel()!.textContent).toContain('swift code');
    expect(panel()!.textContent).toContain('Your stack stays C# · .NET.');
    expect(document.activeElement).toBe(container.querySelector('#peek-title'));
    expect(button('Swift').getAttribute('aria-pressed')).toBe('true');
    await press(button('Close peek'));
    expect(panel()).toBeNull();
    expect(container.textContent).not.toContain('swift code');
    expect(document.activeElement).toBe(button('Swift'));
    expect(app.getState().wiki.stack).toEqual(['C#', '.NET']);
  });

  it('shows code names in a caption as code, and lets the keyboard reach the code to scroll it (#187)', async () => {
    await open(['C#']);
    expect(container.querySelector('.example-caption code')!.textContent).toBe('Run');
    expect(container.querySelector('.example-caption')!.textContent).toBe('Starts with Run. CSHARP-DOTNET');
    const code = container.querySelector<HTMLElement>('.code-sample')!;
    expect(code.getAttribute('aria-label')).toBe('C# / .NET code example');
    expect(code.tabIndex).toBe(0);
  });

  it('offers only other stacks, counting what the learner\'s tools bring with them as their own', async () => {
    await open(['Dapper']);
    expect(container.querySelector('.stack-example')!.textContent).toContain('csharp code');
    expect(peekNames()).toEqual(['Swift', 'React / TypeScript', 'Redux']);
  });

  it('says so when a stack has no example, and still shows what changes there', async () => {
    await open(['C#']);
    await press(button('React / TypeScript'));
    expect(panel()!.textContent).toContain('React mounts a component.');
    expect(panel()!.textContent).toContain('No React / TypeScript example yet.');
    await press(button('Redux'));
    expect(panel()!.textContent).toContain('No Redux example yet.');
  });

  it('says so when the learner\'s own stack has no example', async () => {
    await open(['React', 'TypeScript']);
    const own = container.querySelector('.stack-example')!.textContent;
    expect(own).toContain('No React / TypeScript example yet.');
    expect(own).toContain('React mounts a component.');
    expect(own).not.toContain('csharp code');
  });

  it('hides Peek when only the learner\'s stack is shown, and keeps inferred parts', async () => {
    app.dispatch(setOnlyMyStack(true));
    await open(['Dapper']);
    expect(container.querySelector('.peek-row')).toBeNull();
    expect(container.textContent).toContain('csharp code');
    expect(container.textContent).not.toContain('swift code');
  });

  it('lets a learner without a stack read every example, whatever the setting', async () => {
    app.dispatch(setOnlyMyStack(true));
    await open([]);
    const picker = container.querySelector<HTMLSelectElement>('select')!;
    expect([...picker.options].map((option) => option.textContent)).toEqual(['C# / .NET', 'Swift']);
    expect(container.querySelector('.peek-row')).toBeTruthy();
  });
});
