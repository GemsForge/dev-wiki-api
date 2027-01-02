import { useEffect, useRef, type CSSProperties } from 'react';
import type { ProjectMapSummary } from '../stack/types';
import type { PartStatus } from './mapProgress';
import { boardWidth, boxHeight, boxShare, layOutWiring } from './wiring';

const statusWords: Record<PartStatus, string> = { studied: 'studied', next: 'next up', 'not-started': 'not started' };
const noteHeight = 46;
const traceGap = 26;

interface SystemSchematicProps {
  map: ProjectMapSummary;
  statuses: Record<string, PartStatus>;
  /** What each part is called in the learner's stack. */
  labels: Record<string, string>;
  selectedPartId: string;
  onSelect: (partId: string) => void;
}

const percent = (units: number) => `${(units / boardWidth) * 100}%`;
/** Lets a file name break before its extension rather than in the middle of a word. */
const breakable = (label: string) => label.split(/(?=\.[a-z]+$)/i).flatMap((piece, index) => (index ? [<wbr key={piece} />, piece] : [piece]));

/** The project map drawn as a circuit: parts are buttons, links are wires, and layers are traces beneath (#49). */
export function SystemSchematic({ map, statuses, labels, selectedPartId, onSelect }: SystemSchematicProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const parts = [...map.parts].sort((a, b) => a.order - b.order);
  const links = map.links ?? [];
  const layers = [...(map.layers ?? [])].sort((a, b) => a.order - b.order);
  const { wires, boxTop } = layOutWiring(parts, links);
  const column = boardWidth / parts.length;
  const tracesTop = boxTop + boxHeight + noteHeight;
  const selected = parts.find((part) => part.id === selectedPartId) ?? parts[0];
  const studied = parts.filter((part) => statuses[part.id] === 'studied').length;
  const next = parts.find((part) => statuses[part.id] === 'next');
  const nameOf = (partId: string) => parts.find((part) => part.id === partId)?.name ?? partId;

  // On a narrow screen the map is wider than its panel, so it opens at the part the learner is on.
  useEffect(() => {
    const pane = scroller.current;
    const current = pane?.querySelector('[aria-pressed="true"]');
    if (!pane || !current) return;
    const [view, box] = [pane.getBoundingClientRect(), current.getBoundingClientRect()];
    pane.scrollLeft += box.left + box.width / 2 - (view.left + view.width / 2);
  }, []);

  return (
    <section className="schematic" aria-label="System schematic">
      <div className="schematic-scroll" ref={scroller}>
        <div className="schematic-board" style={{ height: tracesTop + layers.length * traceGap }}>
          <svg className="schematic-wires" viewBox={`0 0 ${boardWidth} ${tracesTop}`} height={tracesTop} preserveAspectRatio="none" aria-hidden="true">
            {wires.map((wire) => <path key={wire.id} d={wire.path} className={`wire${wire.alternative ? ' wire-alternative' : ''}${statuses[wire.fromPartId] === 'studied' ? ' wire-lit' : ''}`} />)}
          </svg>
          {wires.map((wire) => wire.label && <span key={wire.id} className="wire-label" aria-hidden="true" style={{ left: percent(wire.label.left), width: percent(wire.label.width), top: wire.label.top }}>{wire.label.text}</span>)}
          <ol className="schematic-parts" role="list" aria-label="Parts, in the order a request meets them">
            {parts.map((part, index) => {
              const ways = links.filter((link) => link.fromPartId === part.id);
              return <li key={part.id} style={{ left: percent(index * column), width: percent(column), top: boxTop }}>
                <button
                  type="button"
                  className={`part-box part-${statuses[part.id]}`}
                  style={{ width: `${boxShare * 100}%`, height: boxHeight }}
                  aria-pressed={part.id === selected.id}
                  aria-label={`${part.name}, ${labels[part.id]}: ${statusWords[statuses[part.id]]}`}
                  onClick={() => onSelect(part.id)}
                >{part.name}</button>
                <span className="part-note" aria-hidden="true">{breakable(labels[part.id])}</span>
                {ways.length > 0 && <span className="sr-only">{ways.map((link) => `${link.kind === 'primary' ? 'Goes to' : 'Another way to'} ${nameOf(link.toPartId)}: ${link.label}.`).join(' ')}</span>}
              </li>;
            })}
          </ol>
          {layers.map((layer, row) => (
            <div key={layer.id} className="trace" aria-hidden="true" style={{ top: tracesTop + row * traceGap, height: traceGap, '--layer': `var(--${layer.colorToken})` } as CSSProperties}>
              <span className="trace-name">{layer.name}</span>
              {parts.map((part, index) => layer.entries.some((entry) => entry.partId === part.id)
                && <span key={part.id} className={part.id === selected.id ? 'trace-pad trace-pad-selected' : 'trace-pad'} style={{ left: percent((index + 0.5) * column) }} />)}
            </div>
          ))}
        </div>
      </div>
      {layers.length > 0 && <div className="schematic-detail">
        <h2>At {selected.name}</h2>
        <dl>
          {layers.map((layer) => {
            const entry = layer.entries.find((item) => item.partId === selected.id);
            return entry && <div key={layer.id} style={{ '--layer': `var(--${layer.colorToken})` } as CSSProperties}><dt>{layer.name}</dt><dd>{entry.whatThisMeansHere}</dd></div>;
          })}
        </dl>
      </div>}
      <p className="schematic-progress">{studied} of {parts.length} parts studied this visit.{next ? ` Next up: ${next.name}.` : ''}</p>
    </section>
  );
}
