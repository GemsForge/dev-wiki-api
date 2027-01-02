import { configureStore } from '@reduxjs/toolkit';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { describe, expect, it, vi } from 'vitest';
import { stackGraphReducer } from '../stack/stackGraphSlice';
import { contentReducer, fetchTopic } from '../wiki/contentSlice';
import type { WikiTopic } from '../wiki/types';
import { openTopic, setMode, setOnlyMyStack, updateReflection, wikiReducer } from '../wiki/wikiSlice';
import { LearningHubView } from './LearningHubView';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const startupTopic: WikiTopic = {
  slug: 'project-startup-shortcuts', stackKey: 'shell', title: 'Start projects from the terminal', summary: 'Use `journal` with `$HOME`.', readTimeMinutes: 5,
  sections: [{ heading: 'Functions', body: 'Use `type journal` to inspect.', code: 'journal() { echo ready; }' }, { heading: 'Signals', body: 'Press Ctrl-C.', code: 'SIGINT', copyable: false }],
  quiz: { prompt: 'First question?', context: '`echo ready`', options: [{ id: 'a', text: 'Correct `choice`' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'That is the `function`.' },
  quizQuestions: [
    { prompt: 'First question?', context: '`echo ready`', options: [{ id: 'a', text: 'Correct' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'First explanation.' },
    { prompt: 'Second question?', context: '', options: [{ id: 'a', text: 'Other' }, { id: 'b', text: 'Correct' }], correctOptionId: 'b', explanation: 'Second explanation.' },
    { prompt: 'Third question?', context: '', options: [{ id: 'a', text: 'Correct' }, { id: 'b', text: 'Other' }], correctOptionId: 'a', explanation: 'Third explanation.' },
  ],
  exercise: { title: 'Practice launcher', prompt: 'Create `guideapi`.', starterCode: 'guideapi() { echo ready; }', reflection: 'What happens to your project processes when the terminal closes?', hint: 'Try `type guideapi`.', answerKeyItems: ['type <name> shows your function', 'pwd is unchanged afterwards'] },
  context: { fileName: '~/.zshrc', label: 'Shell · local development', heading: 'Start projects from the terminal', topLabel: 'LOCAL DEVELOPMENT', lessonHeading: 'Overview' },
};

const programEntryTopic: WikiTopic = {
  slug: 'program-entry-point', stackKey: 'csharp-dotnet', title: 'What belongs in Program.cs?', summary: 'Program.cs configures services and connects middleware and endpoints.', readTimeMinutes: 5,
  sections: [{ heading: 'The app’s starting point', body: 'Program.cs runs once when the service starts.', code: 'var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\napp.MapGet("/health", () => Results.Ok(new { status = "ok" }));\napp.Run();' }],
  quiz: { prompt: 'Where should application services be registered in a minimal ASP.NET Core app?', context: 'var builder = WebApplication.CreateBuilder(args);\nbuilder.Services.AddScoped<IHabitRepository, SqliteHabitRepository>();\nvar app = builder.Build();', options: [{ id: 'a', text: 'On builder.Services before Build', explanation: 'Build creates the app with the registered dependencies.' }, { id: 'b', text: 'On the app after Build', explanation: 'The app has already been built; register services on the builder before Build.' }, { id: 'c', text: 'Inside each request handler', explanation: 'Handlers use dependencies, but repeating registration there is too late and duplicates setup.' }], correctOptionId: 'a', explanation: 'Register dependencies on the builder before Build so the app can create them when a request needs them.' },
  quizQuestions: [
    { prompt: 'Where should application services be registered in a minimal ASP.NET Core app?', context: 'var builder = WebApplication.CreateBuilder(args);\nbuilder.Services.AddScoped<IHabitRepository, SqliteHabitRepository>();\nvar app = builder.Build();', options: [{ id: 'a', text: 'On builder.Services before Build', explanation: 'Build creates the app with the registered dependencies.' }, { id: 'b', text: 'On the app after Build', explanation: 'The app has already been built; register services on the builder before Build.' }, { id: 'c', text: 'Inside each request handler', explanation: 'Handlers use dependencies, but repeating registration there is too late and duplicates setup.' }], correctOptionId: 'a', explanation: 'Register dependencies on the builder before Build so the app can create them when a request needs them.' },
    { prompt: 'Why is UseExceptionHandler registered before UseHttpsRedirection?', context: 'var app = builder.Build();\napp.UseExceptionHandler();\napp.UseHttpsRedirection();', options: [{ id: 'a', text: 'HTTPS redirection must wrap the exception handler', explanation: 'Incoming requests pass through middleware in registration order, so this puts the handler outside the redirect.' }, { id: 'b', text: 'The exception handler should wrap later middleware', explanation: 'Earlier middleware can catch errors raised farther along the request pipeline.' }, { id: 'c', text: 'Middleware order only changes app startup', explanation: 'Registration order controls how requests travel through the pipeline.' }], correctOptionId: 'b', explanation: 'Register the exception handler first so it can catch failures from later middleware and endpoints.' },
    { prompt: 'What supplies the id argument in this MapGet handler?', context: 'app.MapGet("/habits/{id:int}", (int id) => Results.Ok(new { id }));', options: [{ id: 'a', text: 'A query-string value with the same name', explanation: 'Query values are separate from this route template; the handler argument matches the route segment.' }, { id: 'b', text: 'A value read from the JSON request body', explanation: 'This GET route has no body binding; the id comes from the path template.' }, { id: 'c', text: 'The matching {id:int} route segment', explanation: 'ASP.NET Core binds id from the matching integer route segment.' }], correctOptionId: 'c', explanation: 'The {id:int} segment in the route template binds to the handler id argument.' },
  ],
  exercise: { title: 'Add a health endpoint', prompt: 'Add a GET /health endpoint that returns a simple status response.', starterCode: 'var app = builder.Build();\n\n// Add the health endpoint here\n\napp.Run();', reflection: 'Why does the health route go after Build and before Run?', hint: 'Routes are mapped on app between Build and Run. Consider when app exists and when it starts accepting requests.', answerKeyItems: ['Map the route after Build and before Run.', 'Return Results.Ok with a status value.', 'Keep service logic out of Program.cs.', 'Explain why the order matters.'] },
  context: { fileName: 'Program.cs', label: 'ASP.NET Core · C#', heading: 'Start with the entry point', topLabel: 'C# / .NET API BASICS', language: 'C#', practiceFileName: 'Program.cs', lessonHeading: 'What belongs in Program.cs?' },
};

function setup(mode: 'read' | 'quiz' | 'practice' = 'read', topic: WikiTopic = startupTopic) {
  const store = configureStore({ reducer: { content: contentReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
  store.dispatch(openTopic(topic.slug));
  store.dispatch(fetchTopic.pending('request', topic.slug));
  store.dispatch(fetchTopic.fulfilled(topic, 'request', topic.slug));
  if (mode !== 'read') store.dispatch(setMode(mode));
  const container = document.createElement('div'); document.body.append(container);
  const root = createRoot(container);
  return { store, container, root };
}

describe('learning hub walkthrough', () => {
  it.each([
    ['read', programEntryTopic, true], ['quiz', programEntryTopic, true], ['practice', programEntryTopic, true],
    // The shell guide's questions are sentences, not code.
    ['read', startupTopic, true], ['quiz', startupTopic, false], ['practice', startupTopic, true],
  ] as const)('colors the code of the %s step, and only code (#194)', async (mode, topic, colored) => {
    const { store, container, root } = setup(mode, topic);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { await import('../code/highlighter'); });
    const blocks = [...container.querySelectorAll('.code-sample')];
    expect(blocks[0].querySelector('[class^="code-"]') !== null).toBe(colored);
    // A section that can't be copied is a note about signals.
    if (mode === 'read' && topic === startupTopic) expect(blocks[1].innerHTML).toBe('<code>SIGINT</code>');
    await act(async () => root.unmount()); container.remove();
  });

  it('connects the Program.cs quiz to the startup example and explains a correct answer', async () => {
    const store = configureStore({ reducer: { content: contentReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
    store.dispatch(openTopic(programEntryTopic.slug));
    store.dispatch(fetchTopic.pending('program', programEntryTopic.slug));
    store.dispatch(fetchTopic.fulfilled(programEntryTopic, 'program', programEntryTopic.slug));
    store.dispatch(setMode('quiz'));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    expect(container.querySelector('.learning-aside .context-file b')?.textContent).toBe('Program.cs');
    expect(container.querySelector('[role="radiogroup"]')).toBeNull();
    expect(container.querySelector('[role="group"][aria-label="Answer choices"]')).toBeTruthy();
    expect(container.querySelectorAll<HTMLButtonElement>('.answer-list button')[0].tabIndex).toBe(0);
    expect(container.querySelectorAll<HTMLButtonElement>('.answer-list button')[0].getAttribute('aria-pressed')).toBe('false');
    expect(container.querySelector('.quiz-context')?.textContent).toContain('Based on this ASP.NET Core · C# startup example');
    await act(async () => { container.querySelectorAll<HTMLButtonElement>('.answer-list button')[0].click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(container.querySelector('.feedback')?.textContent).toContain('That’s right.');
    expect(container.querySelector('.feedback')?.textContent).toContain('Build creates the app with the registered dependencies.');
    await act(async () => root.unmount()); container.remove();
  });

  it('explains an incorrect Program.cs quiz answer and provides the guided practice steps', async () => {
    const { store, container, root } = setup('quiz', programEntryTopic);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelectorAll<HTMLButtonElement>('.answer-list button')[1].click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(container.querySelector('.feedback')?.textContent).toContain('Not quite yet.');
    expect(container.querySelector('.feedback')?.textContent).toContain('The app has already been built; register services on the builder before Build.');
    expect(container.querySelector('.feedback')?.textContent).toContain('Correct answer: On builder.Services before Build.');
    expect(container.querySelector('.feedback')?.textContent).toContain('Build creates the app with the registered dependencies.');

    await act(async () => { store.dispatch(setMode('practice')); });
    expect(container.querySelector('.task-prompt')?.textContent).toContain('Add a GET /health endpoint');
    expect(container.querySelector('.editor-sample')?.textContent).toContain('// Add the health endpoint here');
    await act(async () => { Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Show me a hint'))?.click(); });
    expect(container.querySelector('.hint-box')?.textContent).toContain('Routes are mapped on app between Build and Run');
    expect(container.querySelector('.hint-box')?.textContent).not.toContain('app.MapGet');
    const reflection = container.querySelector<HTMLTextAreaElement>('#topic-reflection')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set?.call(reflection, 'Because app must exist before routes are mapped.');
      reflection.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(store.getState().wiki.reflectionText).toBe('Because app must exist before routes are mapped.');
    await act(async () => { container.querySelector<HTMLButtonElement>('.practice-actions .primary-button')?.click(); });
    expect(container.querySelector('.practice-panel .feedback')?.textContent).toContain('Reflection saved.');
    expect(container.querySelectorAll('.practice-panel .feedback ul li')).toHaveLength(4);
    expect(document.activeElement?.textContent).toContain('Reflection saved.');

    await act(async () => { store.dispatch(openTopic('project-startup-shortcuts')); store.dispatch(openTopic(programEntryTopic.slug)); });
    expect(container.querySelector<HTMLTextAreaElement>('#topic-reflection')?.value).toBe('Because app must exist before routes are mapped.');
    await act(async () => root.unmount()); container.remove();
  });

  it.each(['', '   '])('announces an empty or whitespace-only reflection save attempt and focuses the textarea without saving', async (answer) => {
    const { store, container, root } = setup('practice');
    store.dispatch(updateReflection(answer));
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const textarea = container.querySelector<HTMLTextAreaElement>('#topic-reflection')!;
    const saveButton = Array.from(container.querySelectorAll<HTMLButtonElement>('button')).find((button) => button.textContent?.includes('Save reflection'))!;
    expect(saveButton.disabled).toBe(false);

    await act(async () => { saveButton.click(); });

    expect(container.querySelector('[role="alert"]')?.textContent).toBe('Write a short answer before saving.');
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(textarea.getAttribute('aria-describedby')).toContain('reflection-error');
    expect(document.activeElement).toBe(textarea);
    expect(store.getState().wiki.reflectionComplete).toBe(false);
    expect(container.textContent).not.toContain('Reflection saved.');
    await act(async () => root.unmount()); container.remove();
  });

  it('completes all three Program.cs questions with correct answers in different positions', async () => {
    const { store, container, root } = setup('quiz', programEntryTopic);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    for (const [questionIndex, correctOptionIndex] of [0, 1, 2].entries()) {
      expect(container.querySelector('.quiz-meta')?.textContent).toContain(`QUESTION ${questionIndex + 1} OF 3`);
      await act(async () => { container.querySelectorAll<HTMLButtonElement>('.answer-list button')[correctOptionIndex].click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
      expect(container.querySelector('.feedback')?.textContent).toContain('That’s right.');
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    }
    expect(container.textContent).toContain('You answered 3 of 3 correctly.');
    await act(async () => root.unmount()); container.remove();
  });

  it('uses keyboard-activatable pressed toggle buttons instead of a tab-heavy radio group', async () => {
    const { store, container, root } = setup('quiz', programEntryTopic);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const group = container.querySelector('[role="group"][aria-label="Answer choices"]');
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>('.answer-list button'));
    expect(group).toBeTruthy();
    expect(container.querySelector('[role="radio"]')).toBeNull();
    expect(buttons).toHaveLength(3);
    expect(buttons.every((button) => button.tagName === 'BUTTON' && button.tabIndex === 0 && button.hasAttribute('aria-pressed'))).toBe(true);

    buttons[0].focus();
    await act(async () => { buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); });
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    buttons[1].focus();
    await act(async () => { buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })); });
    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    await act(async () => root.unmount()); container.remove();
  });

  it('moves focus to feedback after checking and to the next question heading', async () => {
    const { store, container, root } = setup('quiz')
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.answer-list button[aria-pressed="false"]')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(document.activeElement?.textContent).toContain('That’s right.');
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(document.activeElement?.textContent).toContain('Second question?');
    await act(async () => root.unmount()); container.remove();
  });

  it('shows a quiz summary and continues to practice', async () => {
    const { store, container, root } = setup('quiz');
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    for (let i = 0; i < 3; i++) {
      await act(async () => { container.querySelector<HTMLButtonElement>('.answer-list button[aria-pressed="false"]')?.click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
      await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    }
    expect(container.textContent).toContain('You answered 2 of 3 correctly.');
    await act(async () => { container.querySelector<HTMLButtonElement>('button') && Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes('Continue to practice'))?.click(); });
    expect(store.getState().wiki.activeMode).toBe('practice');
    expect(document.activeElement?.textContent).toContain('Practice launcher');
    await act(async () => root.unmount()); container.remove();
  });

  it('renders inline code without visible backticks and omits the current lesson from Other lessons', async () => {
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    expect(container.textContent).not.toContain('`');
    expect(container.querySelector('.learning-title code')?.textContent).toBe('journal');
    expect(container.textContent?.match(/Use journal with \$HOME\./g)).toHaveLength(1);
    const sampleCode = container.querySelector('.lesson-code pre code') as HTMLElement;
    expect(sampleCode.className).toBe('');
    expect(sampleCode.getAttribute('style')).toBeNull();
    expect(container.querySelector('.other-lessons')?.textContent).not.toContain('Start projects from the terminal');
    expect(container.querySelectorAll('.other-lessons button')).toHaveLength(2);
    await act(async () => { store.dispatch(setMode('quiz')); });
    expect(container.textContent).not.toContain('`');
    await act(async () => { store.dispatch(setMode('practice')); });
    expect(container.textContent).not.toContain('`');
    expect(container.querySelectorAll('.practice-panel .feedback ul li')).toHaveLength(0);
    const reflection = container.querySelector<HTMLTextAreaElement>('#topic-reflection')!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set?.call(reflection, 'My reflection.');
      reflection.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await act(async () => { container.querySelector<HTMLButtonElement>('.practice-panel .primary-button')?.click(); });
    expect(container.querySelectorAll('.practice-panel .feedback ul li')).toHaveLength(2);
    await act(async () => root.unmount()); container.remove();
  });

  it('leaves out lessons for other stacks when only the learner\'s stack is shown (#48)', async () => {
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const lessons = () => [...container.querySelectorAll('.other-lessons button')].map((item) => item.textContent);
    expect(lessons()).toEqual(['What belongs in Program.cs?', 'Starting a Swift API']);
    await act(async () => { store.dispatch(setOnlyMyStack(true)); });
    expect(lessons()).toEqual(['What belongs in Program.cs?']);
    await act(async () => root.unmount()); container.remove();
  });

  it('offers quiz summary and practice for a single-question topic', async () => {
    const topic = { ...startupTopic, quizQuestions: undefined };
    const store = configureStore({ reducer: { content: contentReducer, stackGraph: stackGraphReducer, wiki: wikiReducer } });
    store.dispatch(openTopic(topic.slug));
    store.dispatch(fetchTopic.pending('single', topic.slug));
    store.dispatch(fetchTopic.fulfilled(topic, 'single', topic.slug));
    store.dispatch(setMode('quiz'));
    const container = document.createElement('div'); document.body.append(container); const root = createRoot(container);
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.answer-list button[aria-pressed="false"]')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    await act(async () => { container.querySelector<HTMLButtonElement>('.quiz-panel .primary-button')?.click(); });
    expect(container.textContent).toContain('You answered 1 of 1 correctly.');
    expect(Array.from(container.querySelectorAll('button')).some((button) => button.textContent?.includes('Continue to practice'))).toBe(true);
    await act(async () => root.unmount()); container.remove();
  });

  it('shows visible and announced copy confirmation with a section-specific name', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.useFakeTimers();
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const copy = container.querySelector<HTMLButtonElement>('[aria-label="Copy code: Functions"]')!;
    await act(async () => { copy.click(); });
    expect(copy.textContent).toBe('Copied');
    expect(container.querySelector('[role="status"]')?.textContent).toBe('Code copied');
    expect(container.querySelector('[aria-label="Copy code: Signals"]')).toBeNull();
    expect(writeText).toHaveBeenCalledWith('journal() { echo ready; }');
    await act(async () => { vi.advanceTimersByTime(2100); });
    expect(copy.textContent).toBe('Copy code');
    vi.useRealTimers();
    await act(async () => root.unmount()); container.remove();
  });

  it('shows a recoverable failure announcement when the clipboard rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    vi.useFakeTimers();
    const { store, container, root } = setup();
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    const copy = container.querySelector<HTMLButtonElement>('[aria-label="Copy code: Functions"]')!;
    await act(async () => { copy.click(); });
    expect(copy.textContent).toBe('Copy failed');
    expect(container.querySelector('[role="status"]')?.textContent).toBe("Couldn't copy. Select the code and copy it manually.");
    await act(async () => { vi.advanceTimersByTime(2100); });
    expect(copy.textContent).toBe('Copy code');
    vi.useRealTimers();
    await act(async () => root.unmount()); container.remove();
  });

  it('keeps the question region keyboard reachable and topic progress in Redux', async () => {
    const { store, container, root } = setup('quiz');
    await act(async () => { root.render(<Provider store={store}><LearningHubView /></Provider>); });
    expect(container.querySelector('pre[role="region"][tabindex="0"]')).toBeTruthy();
    await act(async () => root.unmount()); container.remove();
    const { wikiReducer: reducer } = await import('../wiki/wikiSlice');
    const initial = reducer(undefined, { type: 'init' });
    const progressed = reducer({ ...initial, activeTopic: 'project-startup-shortcuts', activeMode: 'quiz', selectedOption: 'b', quizSubmitted: true }, { type: 'wiki/setMode', payload: 'read' });
    const other = reducer(progressed, { type: 'wiki/openTopic', payload: 'program-entry-point' });
    const restored = reducer(other, { type: 'wiki/openTopic', payload: 'project-startup-shortcuts' });
    expect(restored.selectedOption).toBe('b');
    expect(restored.quizSubmitted).toBe(true);
    expect(restored.activeMode).toBe('read');
  });
});
