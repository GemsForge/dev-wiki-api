import { describe, expect, it } from 'vitest';
import { noExampleYet, stackName } from './stackTranslation';

describe('naming stacks', () => {
  it('uses the names the learner picks from', () => {
    expect(stackName('csharp-dotnet')).toBe('C# / .NET');
    expect(stackName('unknown-stack')).toBe('unknown-stack');
  });

  it('says when a concept has no example for a stack', () => {
    expect(noExampleYet(['swift'])).toBe('No Swift example yet');
    expect(noExampleYet(['dapper', 'sqlite', 'csharp-dotnet'])).toBe('No Dapper, SQLite or C# / .NET example yet');
  });
});
