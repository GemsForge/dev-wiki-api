import { describe, expect, it } from 'vitest';
import { completeStack } from './stackCompletion';
import { testStackGraph } from './stackGraph.fixture';

const { technologies, map } = testStackGraph;
const complete = (chosen: string[], dismissed: string[] = []) => completeStack(chosen, technologies, map, dismissed);
const bySource = (result: ReturnType<typeof complete>, source: string) => result.technologies.filter((item) => item.source === source).map((item) => item.key);

describe('stack completion', () => {
  it('adds what a chosen technology implies, with the reason and where it came from', () => {
    const result = complete(['dapper']);

    expect(bySource(result, 'chosen')).toEqual(['dapper']);
    expect(result.technologies.find((item) => item.key === 'csharp-dotnet')).toMatchObject({
      source: 'implied', via: 'Dapper', reason: 'Dapper is a .NET library.',
    });
  });

  it('follows implications from frameworks such as Next.js', () => {
    expect(bySource(complete(['nextjs']), 'implied')).toEqual(['react-typescript']);
  });

  it('suggests common pairings only for parts nothing covers, one per part, with the rest as alternatives', () => {
    const result = complete(['csharp-dotnet']);

    expect(bySource(result, 'suggested')).toEqual(['dapper', 'react-typescript']);
    expect(result.technologies.find((item) => item.key === 'dapper')?.alternatives.map((item) => item.key)).toEqual(['sqlite', 'postgresql']);
    expect(bySource(complete(['csharp-dotnet', 'sqlite']), 'suggested')).toEqual(['react-typescript']);
  });

  it('never suggests something the learner ignored and offers the next pairing instead', () => {
    const result = complete(['csharp-dotnet'], ['dapper']);

    expect(bySource(result, 'suggested')).not.toContain('dapper');
    expect(bySource(result, 'suggested')).toContain('sqlite');
  });

  it('lists each part in map order with its technologies and sources', () => {
    const result = complete(['dapper']);

    expect(result.parts.map((part) => part.name)).toEqual(['Request', 'Entry point', 'Routing', 'Logic', 'Data', 'Response']);
    expect(result.parts.find((part) => part.partId === 'data')?.technologies).toEqual([{ key: 'dapper', label: 'Dapper', source: 'chosen' }]);
    expect(result.parts.find((part) => part.partId === 'logic')?.technologies).toEqual([{ key: 'csharp-dotnet', label: 'C# / .NET', source: 'implied' }]);
  });

  it('says which parts have no technology and lists the common choices for them', () => {
    const result = complete(['react-typescript']);
    const logic = result.parts.find((part) => part.partId === 'logic')!;

    expect(logic.technologies).toEqual([]);
    expect(logic.commonChoices.map((choice) => choice.key)).toEqual(['csharp-dotnet', 'swift', 'nodejs-express']);
    expect(result.parts.find((part) => part.partId === 'request')?.commonChoices).toEqual([]);
  });

  it('ignores keys the graph does not know', () => {
    expect(complete(['cobol']).technologies).toEqual([]);
  });
});
