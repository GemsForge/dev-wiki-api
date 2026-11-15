import { describe, expect, it } from 'vitest';
import { translateStackSelection } from './stackTranslation';

describe('stack configuration translation', () => {
  it('replaces the source implementation while preserving other selected tools', () => {
    expect(translateStackSelection(['C#', '.NET', 'SQLite', 'Dapper'], ['csharp-dotnet'], 'swift'))
      .toEqual(['SQLite', 'Dapper', 'Swift']);
  });

  it('does not change a selection when the target mapping is unsupported', () => {
    expect(translateStackSelection(['C#', '.NET', 'SQLite'], ['csharp-dotnet'], 'unknown-stack'))
      .toBeNull();
  });
});
