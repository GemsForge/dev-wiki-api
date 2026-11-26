import type { StackGraph } from './stackGraphSlice';
import type { Technology } from './types';

const fills = (...partIds: string[]) => partIds.map((partId) => ({ projectType: 'web-api', partId }));
const tech = (key: string, label: string, parts: string[], implies: [string, string][] = [], pairsWith: [string, string][] = []): Technology => ({
  schemaVersion: 1, key, label, category: 'test', fills: fills(...parts),
  implies: implies.map(([technologyKey, reason]) => ({ technologyKey, reason })),
  pairsWith: pairsWith.map(([technologyKey, reason]) => ({ technologyKey, reason })),
});

/** A copy of the API's seeded technology graph and web API map, for tests. */
export const testStackGraph: StackGraph = {
  technologies: [
    tech('csharp-dotnet', 'C# / .NET', ['entry-point', 'routing', 'logic', 'response'], [], [['dapper', 'A light way to run SQL from .NET.'], ['sqlite', 'File database.'], ['postgresql', 'Production database.'], ['react-typescript', 'Common front end.']]),
    tech('swift', 'Swift', ['entry-point', 'routing', 'logic', 'response'], [], [['postgresql', 'Fluent default.']]),
    tech('nodejs-express', 'Node.js / Express', ['entry-point', 'routing', 'logic', 'response']),
    tech('nextjs', 'Next.js', ['request', 'entry-point', 'routing', 'response'], [['react-typescript', 'Next.js pages and components are React components.']], [['postgresql', 'Common database.']]),
    tech('react-typescript', 'React / TypeScript', ['request'], [], [['redux', 'Shared app state.'], ['nextjs', 'Routing and server rendering.']]),
    tech('redux', 'Redux', [], [], [['react-typescript', 'React Redux.']]),
    tech('react-native', 'React Native', ['request'], [['react-typescript', 'React Native apps are built from React components.']]),
    tech('dapper', 'Dapper', ['data'], [['csharp-dotnet', 'Dapper is a .NET library.']], [['sqlite', 'SQLite driver.'], ['postgresql', 'Npgsql.']]),
    tech('sqlite', 'SQLite', ['data']),
    tech('postgresql', 'PostgreSQL', ['data']),
  ],
  map: {
    projectType: 'web-api',
    title: 'Web API',
    parts: ['request', 'entry-point', 'routing', 'logic', 'data', 'response'].map((id, index) => ({
      id, name: ['Request', 'Entry point', 'Routing', 'Logic', 'Data', 'Response'][index], order: index + 1, conceptId: id, summary: '',
    })),
  },
};
