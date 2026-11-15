const selectionsByStack: Record<string, string[]> = {
  'csharp-dotnet': ['C#', '.NET'],
  swift: ['Swift'],
  'react-typescript': ['React', 'TypeScript'],
  redux: ['Redux'],
  dapper: ['Dapper'],
  sqlite: ['SQLite'],
  postgresql: ['PostgreSQL'],
  'react-native': ['React Native'],
};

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
