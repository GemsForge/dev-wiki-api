import { describe, expect, it } from 'vitest';
import { testStackGraph } from '../stack/stackGraph.fixture';
import type { ProjectMapLink } from '../stack/types';
import { layOutWiring } from './wiring';

const { parts, links } = testStackGraph.map;
const link = (id: string, fromPartId: string, toPartId: string, kind: ProjectMapLink['kind'] = 'alternative'): ProjectMapLink => ({ id, fromPartId, toPartId, kind, label: id });

describe('map wiring (#49)', () => {
  it('runs the usual path straight and loops every other route over the top with its label', () => {
    const { wires } = layOutWiring(parts, links!);
    expect(wires).toHaveLength(links!.length);
    for (const wire of wires) {
      expect(wire.path).toMatch(wire.alternative ? /^M[\d.]+ [\d.]+V[\d.]+H[\d.]+V[\d.]+$/ : /^M[\d.]+ [\d.]+H[\d.]+$/);
      expect(Boolean(wire.label)).toBe(wire.alternative);
    }
  });

  it('gives overlapping routes their own lane and lets neighbours share one', () => {
    const top = (items: ProjectMapLink[]) => layOutWiring(parts, items).wires.map((wire) => wire.label!.top);
    const [controller, skip] = top([link('a', 'routing', 'logic'), link('b', 'logic', 'response')]);
    expect(controller).toBe(skip);
    const [long, inside] = top([link('a', 'request', 'response'), link('b', 'routing', 'data')]);
    expect(long).not.toBe(inside);
  });

  it('loops a usual link that skips a part, and ignores links to unknown parts', () => {
    const { wires } = layOutWiring(parts, [link('skip', 'request', 'routing', 'primary'), link('lost', 'request', 'nowhere')]);
    expect(wires.map((wire) => wire.id)).toEqual(['skip']);
    expect(wires[0]).toMatchObject({ alternative: false, label: { text: 'skip' } });
  });
});
