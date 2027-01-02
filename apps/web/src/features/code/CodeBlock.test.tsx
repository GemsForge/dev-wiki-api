import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { colorCode } from './highlighter';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const tokenOf = (language: string, code: string, text: string) => colorCode(language, code).find((piece) => piece.text.trim() === text)?.token;

async function show(language: string, code: string) {
  // A fresh copy of the component, so each test loads the highlighter itself.
  const { CodeBlock } = await import('./CodeBlock');
  const container = document.createElement('div');
  const root = createRoot(container);
  await act(async () => { root.render(<CodeBlock code={code} language={language} label="Sample" />); });
  return { container, close: () => act(async () => root.unmount()) };
}

afterEach(() => { vi.doUnmock('./highlighter'); vi.resetModules(); });

describe('code colors (#194)', () => {
  it.each([
    ['csharp', 'var app = builder.Build(); // start', 'var', 'keyword'],
    ['csharp', 'var app = builder.Build(); // start', '// start', 'comment'],
    ['swift', 'let id = 7', '7', 'number'],
    ['typescript', "const unit = 'habit';", "'habit'", 'string'],
    ['tsx', 'const a = <HabitRow id={1} />;', 'HabitRow', 'keyword'],
    ['sql', 'SELECT id FROM habits', 'SELECT', 'keyword'],
    ['bash', 'echo "ready"', '"ready"', 'string'],
  ])('knows what a piece of %s is', (language, code, text, token) => {
    expect(tokenOf(language, code, text)).toBe(token);
  });

  it('never changes the code, also in a language it doesn\'t know', () => {
    const code = 'app.MapGet("/a/{id:int}", (int id) =>\n\n    Results.Ok(new { id })); // <b>&amp;</b> `x`\n';
    for (const language of ['csharp', 'swift', 'tsx', 'sql', 'bash', 'plain', 'cobol']) expect(colorCode(language, code).map((piece) => piece.text).join('')).toBe(code);
    expect(colorCode('cobol', code)).toEqual([{ text: code, token: null }]);
  });

  it('colors a block once the highlighter arrives, and keeps its name and Tab stop', async () => {
    const { container, close } = await show('csharp', 'return 1;');
    await act(async () => { await import('./highlighter'); });
    expect(container.querySelector('.code-keyword')?.textContent).toBe('return');
    const block = container.querySelector<HTMLElement>('pre.code-sample')!;
    expect(block.textContent).toBe('return 1;');
    expect(block.tabIndex).toBe(0);
    expect(block.getAttribute('aria-label')).toBe('Sample');
    await close();
  });

  it('shows plain code when the highlighter can\'t be loaded', async () => {
    vi.resetModules();
    const load = vi.fn(() => { throw new Error('offline'); });
    vi.doMock('./highlighter', load);
    const { container, close } = await show('csharp', 'return 1;');
    await vi.waitFor(() => expect(load).toHaveBeenCalled());
    await act(async () => {});
    expect(container.querySelector('pre')!.textContent).toBe('return 1;');
    expect(container.querySelector('span')).toBeNull();
    await close();
  });
});
