import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiStatusNotice } from './ApiStatusNotice';
import { requiredApiVersion } from './apiVersion';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root; let container: HTMLDivElement; let reply: () => Response;
const health = (version: string) => () => new Response(JSON.stringify({ status: 'ok', version, commit: 'abc' }));
const offline = () => new Response('unavailable', { status: 502 });
const open = (first: () => Response) => {
  reply = first;
  return act(async () => { root.render(<><ApiStatusNotice /><main><h1>Project concepts</h1></main></>); });
};
const alert = () => container.querySelector('[role="alert"]');
const button = () => container.querySelector('button')!;

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => reply()));
  container = document.createElement('div'); document.body.append(container); root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove(); vi.unstubAllGlobals();
});

describe('the API status message (#61)', () => {
  it('shows nothing when the API matches, and asks only once', async () => {
    await open(health(`${requiredApiVersion}.0`));
    expect(container.querySelector('.api-status')).toBeNull();
    expect(fetch).toHaveBeenCalledOnce();
  });

  it('says the API is offline, and keeps saying so after a second failed check', async () => {
    await open(offline);
    expect(alert()?.textContent).toContain('The Dev Wiki API is offline.');
    await act(async () => { button().click(); });
    expect(alert()?.textContent).toContain('The Dev Wiki API is offline.');
    expect(container.querySelector('[role="status"]')?.textContent).toContain('still there');
  });

  it('goes away when the API is back, and moves focus to the page heading', async () => {
    await open(offline);
    reply = health(`${requiredApiVersion}.0`);
    button().focus();
    await act(async () => { button().click(); });
    expect(container.querySelector('.api-status')).toBeNull();
    expect(document.activeElement?.textContent).toBe('Project concepts');
  });

  it('names both versions when the API is too old', async () => {
    await open(health('0.9.0'));
    expect(alert()?.textContent).toContain('needs an update');
    expect(alert()?.textContent).toContain('0.9.0');
    expect(button().textContent).toBe('Check again');
  });

  it('offers a reload when the app is the older one', async () => {
    await open(health('99.0.0'));
    expect(alert()?.textContent).toContain('older than the Dev Wiki API');
    expect(button().textContent).toBe('Reload page');
  });
});
