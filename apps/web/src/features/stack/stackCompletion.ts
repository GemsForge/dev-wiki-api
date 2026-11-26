import type { ProjectMapSummary, Technology } from './types';

export type TechnologySource = 'chosen' | 'implied' | 'suggested';

export interface CompletedTechnology {
  key: string;
  label: string;
  source: TechnologySource;
  /** The technology that implied or suggested this one. */
  via?: string;
  reason?: string;
  /** Other technologies that fill the same parts, offered when a learner wants to change a suggestion. */
  alternatives: { key: string; label: string }[];
}

export interface PartCoverage {
  partId: string;
  name: string;
  technologies: { key: string; label: string; source: Exclude<TechnologySource, 'suggested'> }[];
  /** Technologies that commonly fill this part; listed when nothing in the stack does. */
  commonChoices: { key: string; label: string }[];
}

export interface StackCompletion {
  technologies: CompletedTechnology[];
  parts: PartCoverage[];
}

function partsFilled(technology: Technology, projectType: string) {
  return technology.fills.filter((fill) => fill.projectType === projectType).map((fill) => fill.partId);
}

/**
 * Completes a partial stack from the technology graph: everything the chosen technologies imply is
 * added, and common pairings are suggested when they would fill a part nothing else covers yet
 * (one suggestion per part; the rest of that part's technologies become its alternatives).
 */
export function completeStack(
  chosenKeys: string[],
  graph: Technology[],
  map: ProjectMapSummary,
  dismissedKeys: string[] = [],
): StackCompletion {
  const byKey = new Map(graph.map((technology) => [technology.key, technology]));
  const result: CompletedTechnology[] = [];
  const included = new Set<string>();

  for (const key of chosenKeys) {
    const technology = byKey.get(key);
    if (!technology || included.has(key)) continue;
    included.add(key);
    result.push({ key, label: technology.label, source: 'chosen', alternatives: [] });
  }

  // Follow implications transitively; each implied technology records the first technology that implied it.
  for (let index = 0; index < result.length; index += 1) {
    const source = byKey.get(result[index].key)!;
    for (const relation of source.implies) {
      const implied = byKey.get(relation.technologyKey);
      if (!implied || included.has(implied.key)) continue;
      included.add(implied.key);
      result.push({ key: implied.key, label: implied.label, source: 'implied', via: source.label, reason: relation.reason, alternatives: [] });
    }
  }

  const covered = new Set(result.flatMap((item) => partsFilled(byKey.get(item.key)!, map.projectType)));
  const stack = [...result];
  for (const item of stack) {
    for (const relation of byKey.get(item.key)!.pairsWith) {
      const suggestion = byKey.get(relation.technologyKey);
      if (!suggestion || included.has(suggestion.key) || dismissedKeys.includes(suggestion.key)) continue;
      const parts = partsFilled(suggestion, map.projectType);
      if (parts.length > 0 && parts.every((partId) => covered.has(partId))) continue;
      included.add(suggestion.key);
      const alternatives = graph
        .filter((other) => other.key !== suggestion.key && !included.has(other.key)
          && partsFilled(other, map.projectType).some((partId) => parts.includes(partId)))
        .map((other) => ({ key: other.key, label: other.label }));
      result.push({ key: suggestion.key, label: suggestion.label, source: 'suggested', via: item.label, reason: relation.reason, alternatives });
      // One suggestion per part: other technologies for the same part are offered as alternatives instead.
      parts.forEach((partId) => covered.add(partId));
    }
  }

  const inStack = result.filter((item) => item.source !== 'suggested');
  const parts = [...map.parts].sort((a, b) => a.order - b.order).map((part): PartCoverage => {
    const technologies = inStack
      .filter((item) => partsFilled(byKey.get(item.key)!, map.projectType).includes(part.id))
      .map((item) => ({ key: item.key, label: item.label, source: item.source as 'chosen' | 'implied' }));
    const commonChoices = technologies.length > 0 ? [] : graph
      .filter((technology) => partsFilled(technology, map.projectType).includes(part.id))
      .map((technology) => ({ key: technology.key, label: technology.label }));
    return { partId: part.id, name: part.name, technologies, commonChoices };
  });

  return { technologies: result, parts };
}
