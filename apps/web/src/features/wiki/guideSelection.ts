import type { ConceptGuideAvailability, WikiConceptSummary } from './types';

const stackFamilies = [
  { key: 'swift', label: 'Swift', choices: ['Swift'] },
  { key: 'csharp-dotnet', label: 'C# / .NET', choices: ['C#', '.NET'] },
  { key: 'react-typescript', label: 'React', choices: ['React', 'TypeScript'] },
  { key: 'redux', label: 'Redux', choices: ['Redux'] },
  { key: 'dapper', label: 'Dapper', choices: ['Dapper'] },
  { key: 'sqlite', label: 'SQLite', choices: ['SQLite'] },
  { key: 'postgresql', label: 'PostgreSQL', choices: ['PostgreSQL'] },
  { key: 'react-native', label: 'React Native', choices: ['React Native'] },
] as const;

export interface ConceptAction {
  kind: 'guide' | 'overview';
  buttonLabel: string;
  topicSlug?: string;
  statusMessage?: string;
  planned: boolean;
}

export function resolveConceptAction(concept: Pick<WikiConceptSummary, 'guideAvailability'>, selectedStack: string[]): ConceptAction {
  const matchingFamilies = stackFamilies.filter((family) => family.choices.some((choice) => selectedStack.includes(choice)));
  if (matchingFamilies.length > 1) {
    return { kind: 'overview', buttonLabel: 'Read overview ↗', statusMessage: 'Choose one stack family to see its guide availability.', planned: false };
  }

  const selectedFamily = matchingFamilies[0];
  if (!selectedFamily) {
    return { kind: 'overview', buttonLabel: 'Read overview ↗', planned: false };
  }

  const availability: ConceptGuideAvailability | undefined = concept.guideAvailability?.find((item) => item.stackKey === selectedFamily.key);
  if (availability?.status === 'available' && availability.topicSlug) {
    return { kind: 'guide', buttonLabel: 'Read guide ↗', topicSlug: availability.topicSlug, planned: false };
  }

  if (availability?.status === 'planned') {
    return {
      kind: 'overview',
      buttonLabel: 'Read overview ↗',
      statusMessage: `No guide for ${selectedFamily.label} yet — read the overview.`,
      planned: true,
    };
  }

  return {
    kind: 'overview',
    buttonLabel: 'Read overview ↗',
    statusMessage: `Guide availability for ${selectedFamily.label} is not listed yet; read the overview.`,
    planned: false,
  };
}
