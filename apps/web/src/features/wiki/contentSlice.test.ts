import { describe, expect, it } from 'vitest';
import { contentReducer, fetchConcept, fetchConcepts, fetchTopic } from './contentSlice';

const entryPoint = {
  schemaVersion: 1,
  id: 'entry-point',
  title: 'Entry point',
  summary: 'Where the application starts.',
  category: 'project-structure',
  order: 1,
  readTimeMinutes: 5,
  sections: [{ heading: 'Configure', explanation: 'Wire the habit tracker API.' }],
  examples: [{ id: 'csharp-api', stackKeys: ['csharp-dotnet'], language: 'csharp', scenario: 'A habit tracker', caption: 'Map a route.', code: 'app.Run();' }],
  relatedConcepts: ['endpoints'],
};

const programTopic = {
  slug: 'program-entry-point',
  stackKey: 'csharp-dotnet',
  title: 'Starting an ASP.NET Core API',
  summary: 'C# startup',
  readTimeMinutes: 5,
  sections: [],
  quiz: { prompt: '', context: '', options: [], correctOptionId: 'a', explanation: '' },
  exercise: { title: '', prompt: '', starterCode: '', reflection: '', hint: '' },
};

describe('concept content state', () => {
  it('stores the stack-neutral concept catalog', () => {
    const initial = contentReducer(undefined, { type: 'init' });
    const loaded = contentReducer(initial, fetchConcepts.fulfilled([
      { id: 'entry-point', title: 'Entry point', summary: 'Where the app starts.', category: 'project-structure', order: 1, stackKeys: ['csharp-dotnet', 'swift'], hasExamples: true },
    ], '', undefined));

    expect(loaded.conceptsStatus).toBe('succeeded');
    expect(loaded.concepts[0].stackKeys).toEqual(['csharp-dotnet', 'swift']);
  });

  it('stores a versioned concept with examples', () => {
    const initial = contentReducer(undefined, { type: 'init' });
    const pending = contentReducer(initial, fetchConcept.pending('entry-request', 'entry-point'));
    const loaded = contentReducer(pending, fetchConcept.fulfilled(entryPoint, 'entry-request', 'entry-point'));

    expect(loaded.conceptStatus).toBe('succeeded');
    expect(loaded.concept?.schemaVersion).toBe(1);
    expect(loaded.concept?.examples[0].scenario).toBe('A habit tracker');
  });

  it('keeps the latest concept when an older request completes last', () => {
    const initial = contentReducer(undefined, { type: 'init' });
    const first = contentReducer(initial, fetchConcept.pending('entry-request', 'entry-point'));
    const second = contentReducer(first, fetchConcept.pending('endpoints-request', 'endpoints'));
    const endpoints = { ...entryPoint, id: 'endpoints', title: 'Endpoints' };
    const loaded = contentReducer(second, fetchConcept.fulfilled(endpoints, 'endpoints-request', 'endpoints'));
    const stale = contentReducer(loaded, fetchConcept.fulfilled(entryPoint, 'entry-request', 'entry-point'));

    expect(stale.concept?.id).toBe('endpoints');
    expect(stale.conceptStatus).toBe('succeeded');
  });

  it('keeps the latest lesson when an older stack request completes last', () => {
    const initial = contentReducer(undefined, { type: 'init' });
    const first = contentReducer(initial, fetchTopic.pending('csharp-request', 'program-entry-point'));
    const second = contentReducer(first, fetchTopic.pending('swift-request', 'swift-api-entry-point'));
    const swiftTopic = { ...programTopic, slug: 'swift-api-entry-point', stackKey: 'swift', title: 'Starting a Swift API' };
    const loaded = contentReducer(second, fetchTopic.fulfilled(swiftTopic, 'swift-request', 'swift-api-entry-point'));
    const stale = contentReducer(loaded, fetchTopic.fulfilled(programTopic, 'csharp-request', 'program-entry-point'));

    expect(stale.topic?.slug).toBe('swift-api-entry-point');
    expect(stale.status).toBe('succeeded');
  });
});
