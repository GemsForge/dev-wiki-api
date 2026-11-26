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

export function translateStackSelection(
  currentSelection: string[],
  sourceStackKeys: string[],
  targetStackKey: string,
): string[] | null {
  const sourceSelections = sourceStackKeys.flatMap((key) => selectionsByStack[key] ?? []);
  const targetSelections = selectionsByStack[targetStackKey];
  if (sourceSelections.length === 0 || !targetSelections) return null;

  return [...new Set([
    ...currentSelection.filter((selection) => !sourceSelections.includes(selection)),
    ...targetSelections,
  ])];
}
