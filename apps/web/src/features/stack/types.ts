export interface TechnologyFill {
  projectType: string;
  partId: string;
}

export interface TechnologyRelation {
  technologyKey: string;
  reason: string;
}

export interface Technology {
  schemaVersion: number;
  key: string;
  label: string;
  category: string;
  fills: TechnologyFill[];
  implies: TechnologyRelation[];
  pairsWith: TechnologyRelation[];
}

export interface ProjectMapPart {
  id: string;
  name: string;
  order: number;
  conceptId: string;
  summary: string;
}

export interface ProjectMapSummary {
  projectType: string;
  title: string;
  parts: ProjectMapPart[];
}
