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
    links: [
      { id: 'request-to-entry', fromPartId: 'request', toPartId: 'entry-point', kind: 'primary', label: 'Arrives at the running app' },
      { id: 'entry-to-routing', fromPartId: 'entry-point', toPartId: 'routing', kind: 'primary', label: 'Passes through middleware to the router' },
      { id: 'routing-to-logic', fromPartId: 'routing', toPartId: 'logic', kind: 'primary', label: 'Handler calls the feature logic' },
      { id: 'routing-to-logic-controller', fromPartId: 'routing', toPartId: 'logic', kind: 'alternative', label: 'Controller action calls the feature logic' },
      { id: 'logic-to-data', fromPartId: 'logic', toPartId: 'data', kind: 'primary', label: 'Reads or writes stored data' },
      { id: 'data-to-response', fromPartId: 'data', toPartId: 'response', kind: 'primary', label: 'Results are shaped into the response' },
      { id: 'logic-to-response', fromPartId: 'logic', toPartId: 'response', kind: 'alternative', label: 'Answers without touching storage' },
    ],
    layers: ['Security', 'Modularity', 'Testing'].map((name, index) => ({
      id: name.toLowerCase(), name, colorToken: `layer-${name.toLowerCase()}`, order: index + 1,
      entries: ['request', 'entry-point', 'routing', 'logic', 'data', 'response'].map((partId) => ({ partId, whatThisMeansHere: `${name} at ${partId}.` })),
    })),
  },
};
