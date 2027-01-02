import type { ProjectMapLink, ProjectMapPart } from '../stack/types';

/** Wiring is drawn in a box this wide; each part owns an equal column of it. */
export const boardWidth = 1000;
export const boxHeight = 44;
const laneHeight = 56;
const laneTop = 8;
/** Share of a column a part's box takes up. */
export const boxShare = 0.76;

export interface Wire {
  id: string;
  fromPartId: string;
  path: string;
  alternative: boolean;
  /** Where an alternative route's label sits, in board units across and pixels down. */
  label?: { text: string; left: number; width: number; top: number };
}

export interface Wiring {
  wires: Wire[];
  /** Pixels from the top of the board to the top of the part boxes. */
  boxTop: number;
}

/**
 * Lays out a map's links as right-angle wires. The usual path runs straight between neighbouring boxes.
 * Alternative routes, and links that skip a part, loop over the top in their own lane.
 */
export function layOutWiring(parts: ProjectMapPart[], links: ProjectMapLink[]): Wiring {
  const column = boardWidth / Math.max(parts.length, 1);
  const centre = (index: number) => (index + 0.5) * column;
  const position = new Map(parts.map((part, index) => [part.id, index]));
  const known = links.filter((link) => position.has(link.fromPartId) && position.has(link.toPartId) && link.fromPartId !== link.toPartId);
  const isStraight = (link: ProjectMapLink) => link.kind === 'primary' && position.get(link.toPartId)! - position.get(link.fromPartId)! === 1;

  // Loops share a lane unless they would overlap.
  const lanes: [number, number][][] = [];
  const laneOf = new Map<string, number>();
  for (const link of known.filter((item) => !isStraight(item))) {
    const [start, end] = [position.get(link.fromPartId)!, position.get(link.toPartId)!].sort((a, b) => a - b);
    let lane = lanes.findIndex((spans) => spans.every(([from, to]) => end <= from || start >= to));
    if (lane === -1) lane = lanes.push([]) - 1;
    lanes[lane].push([start, end]);
    laneOf.set(link.id, lane);
  }
  const boxTop = lanes.length * laneHeight + laneTop;

  const wires = known.map((link): Wire => {
    const from = position.get(link.fromPartId)!;
    const to = position.get(link.toPartId)!;
    const base = { id: link.id, fromPartId: link.fromPartId, alternative: link.kind !== 'primary' };
    if (isStraight(link)) {
      const reach = (column * boxShare) / 2;
      return { ...base, path: `M${centre(from) + reach} ${boxTop + boxHeight / 2}H${centre(to) - reach}` };
    }
    // Leave and arrive either side of the box's middle, so two loops on one part stay apart.
    const nudge = column * 0.08 * Math.sign(to - from);
    const start = centre(from) + nudge;
    const end = centre(to) - nudge;
    const top = laneTop + (lanes.length - 1 - laneOf.get(link.id)!) * laneHeight;
    return {
      ...base,
      path: `M${start} ${boxTop}V${top}H${end}V${boxTop}`,
      label: { text: link.label, left: Math.min(start, end), width: Math.abs(end - start), top },
    };
  });
  return { wires, boxTop };
}
