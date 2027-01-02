/** The onboarding chip labels that stand for each technology key. */
export const selectionsByStack: Record<string, string[]> = {
  'csharp-dotnet': ['C#', '.NET'],
  swift: ['Swift'],
  'react-typescript': ['React', 'TypeScript'],
  redux: ['Redux'],
  dapper: ['Dapper'],
  sqlite: ['SQLite'],
  postgresql: ['PostgreSQL'],
  'react-native': ['React Native'],
  nextjs: ['Next.js'],
  'nodejs-express': ['Node.js'],
};

/** Technology keys the learner chose: a key counts as chosen when any of its chip labels is selected. */
export function chosenStackKeys(selection: string[]): string[] {
  return Object.entries(selectionsByStack)
    .filter(([, labels]) => labels.some((label) => selection.includes(label)))
    .map(([key]) => key);
}

/** A technology's display name, such as "C# / .NET". */
export function stackName(key: string): string {
  return selectionsByStack[key]?.join(' / ') ?? key;
}

/** Says that a concept has no example for these technologies, such as "No Dapper or SQLite example yet". */
export function noExampleYet(stackKeys: string[]): string {
  return `No ${new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(stackKeys.map(stackName))} example yet`;
}
