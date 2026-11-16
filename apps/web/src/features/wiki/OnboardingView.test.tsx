import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { contentReducer } from './contentSlice';
import { OnboardingView } from './OnboardingView';
import { wikiReducer, toggleStack } from './wikiSlice';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('onboarding viewport and accessibility controls', () => {
  it('keeps the heading outside the hero disclosure and reports the selection count', async () => {
    const store = configureStore({ reducer: { content: contentReducer, wiki: wikiReducer } });
    store.dispatch(toggleStack('React'));
    const container = document.createElement('div'); document.body.append(container);
    const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><OnboardingView /></Provider>); });
    expect(container.querySelector('.setup-footer > span')?.textContent).toBe(`${store.getState().wiki.stack.length} technologies selected`);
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
