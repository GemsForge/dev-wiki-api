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

export interface ProjectMapLink {
  id: string;
  fromPartId: string;
  toPartId: string;
  /** The usual path, or another route that teaches the same concept. */
  kind: 'primary' | 'alternative';
  label: string;
  conceptId?: string | null;
}

export interface ProjectMapLayer {
  id: string;
  name: string;
  /** Names a color from the design brief, such as `layer-security`. */
  colorToken: string;
  order: number;
  entries: { partId: string; whatThisMeansHere: string }[];
}

export interface ProjectMapSummary {
  projectType: string;
  title: string;
  parts: ProjectMapPart[];
  links?: ProjectMapLink[];
  layers?: ProjectMapLayer[] | null;
}
