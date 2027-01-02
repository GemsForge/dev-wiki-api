import { useEffect, useRef, type CSSProperties } from 'react';
import type { ProjectMapSummary } from '../stack/types';
import { statusWords, type PartStatus } from './mapProgress';
import { boardWidth, boxHeight, boxShare, layOutWiring } from './wiring';

const noteHeight = 46;
/** One file name under a part, when a check lists the files matched to it. */
const fileLine = 16;
const traceGap = 26;

interface StudyMapProps {
  statuses: Record<string, PartStatus>;
  /** Each part's cards rated "Got it", for its progress ring. */
  known: Record<string, { known: number; total: number } | null>;
  /** What each part is called in the learner's stack. */
  labels: Record<string, string>;
  selectedPartId: string;
}

export type AnswerMark = 'right' | 'wrong';

/** The map as a check's answer sheet (#51). It shows no progress, file labels or notes that could give the answer away. */
interface AnswerSheetProps {
  /** How the parts answered so far went. */
  marks: Record<string, AnswerMark>;
  /** Files already matched to each part. */
  matched?: Record<string, string[]>;
}

type SystemSchematicProps = { map: ProjectMapSummary; onSelect: (partId: string) => void } & (StudyMapProps | AnswerSheetProps);

const markWords: Record<AnswerMark, string> = { right: 'correct', wrong: 'not here' };

const percent = (units: number) => `${(units / boardWidth) * 100}%`;
/** Lets a file name break before its extension rather than in the middle of a word. */
const breakable = (label: string) => label.split(/(?=\.[a-z]+$)/i).flatMap((piece, index) => (index ? [<wbr key={piece} />, piece] : [piece]));

/**
 * The project map drawn as a circuit: parts are buttons, links are wires, and layers are traces beneath (#49).
 * A check uses the same drawing to take answers (#51).
 */
export function SystemSchematic({ map, onSelect, ...mode }: SystemSchematicProps) {
  const study = 'statuses' in mode ? mode : null;
  const sheet = 'marks' in mode ? mode : null;
  const scroller = useRef<HTMLDivElement>(null);
  const parts = [...map.parts].sort((a, b) => a.order - b.order);
  const links = map.links ?? [];
  const layers = [...(map.layers ?? [])].sort((a, b) => a.order - b.order);
  const { wires, boxTop } = layOutWiring(parts, links);
  const column = boardWidth / parts.length;
  // Room for three matched files from the start, so the map doesn't grow with each answer.
  const fileRows = sheet?.matched && Math.max(3, ...Object.values(sheet.matched).map((files) => files.length));
  const tracesTop = boxTop + boxHeight + (fileRows ? 10 + fileRows * fileLine : noteHeight);
  const selected = study && (parts.find((part) => part.id === study.selectedPartId) ?? parts[0]);
  const studied = parts.filter((part) => study?.statuses[part.id] === 'studied').length;
  const next = parts.find((part) => study?.statuses[part.id] === 'next');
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
            {wires.map((wire) => <path key={wire.id} d={wire.path} className={`wire${wire.alternative ? ' wire-alternative' : ''}${study?.statuses[wire.fromPartId] === 'studied' ? ' wire-lit' : ''}`} />)}
          </svg>
          {wires.map((wire) => wire.label && <span key={wire.id} className="wire-label" aria-hidden="true" style={{ left: percent(wire.label.left), width: percent(wire.label.width), top: wire.label.top }}>{wire.label.text}</span>)}
          <ol className="schematic-parts" role="list" aria-label="Parts, in the order a request meets them">
            {parts.map((part, index) => {
              const mark = sheet?.marks[part.id];
              const files = sheet?.matched?.[part.id] ?? [];
              const cards = study?.known[part.id];
              const ways = links.filter((link) => link.fromPartId === part.id);
              return <li key={part.id} style={{ left: percent(index * column), width: percent(column), top: boxTop }}>
                <button
                  type="button"
                  className={study ? `part-box part-${study.statuses[part.id]}` : mark ? `part-box part-${mark}` : 'part-box'}
                  style={{ width: `${boxShare * 100}%`, height: boxHeight }}
                  aria-pressed={selected ? part.id === selected.id : undefined}
                  aria-label={study ? `${part.name}, ${study.labels[part.id]}: ${statusWords[study.statuses[part.id]]}${cards ? `, ${cards.known} of ${cards.total} cards known` : ''}` : [part.name, mark && markWords[mark], ...files].filter(Boolean).join(', ')}
                  onClick={() => onSelect(part.id)}
                >{part.name}{cards && <span aria-hidden="true" className="progress-ring" style={{ '--share': cards.known / cards.total } as CSSProperties} />}</button>
                <span className="part-note" aria-hidden="true">{study ? breakable(study.labels[part.id]) : files.map((file) => <span key={file}>{breakable(file)}</span>)}</span>
                {ways.length > 0 && <span className="sr-only">{ways.map((link) => `${link.kind === 'primary' ? 'Goes to' : 'Another way to'} ${nameOf(link.toPartId)}${study || link.kind !== 'primary' ? `: ${link.label}` : ''}.`).join(' ')}</span>}
              </li>;
            })}
          </ol>
          {layers.map((layer, row) => (
            <div key={layer.id} className="trace" aria-hidden="true" style={{ top: tracesTop + row * traceGap, height: traceGap, '--layer': `var(--${layer.colorToken})` } as CSSProperties}>
              <span className="trace-name">{layer.name}</span>
              {parts.map((part, index) => layer.entries.some((entry) => entry.partId === part.id)
                && <span key={part.id} className={part.id === selected?.id ? 'trace-pad trace-pad-selected' : 'trace-pad'} style={{ left: percent((index + 0.5) * column) }} />)}
            </div>
          ))}
        </div>
      </div>
      {selected && layers.length > 0 && <div className="schematic-detail">
        <h2>At {selected.name}</h2>
        <dl>
          {layers.map((layer) => {
            const entry = layer.entries.find((item) => item.partId === selected.id);
            return entry && <div key={layer.id} style={{ '--layer': `var(--${layer.colorToken})` } as CSSProperties}><dt>{layer.name}</dt><dd>{entry.whatThisMeansHere}</dd></div>;
          })}
        </dl>
      </div>}
      <p className="schematic-progress">{study ? `${studied} of ${parts.length} parts studied.${next ? ` Next up: ${next.name}.` : ''}` : 'Your progress is hidden here, so it can’t give the answer away.'}</p>
    </section>
  );
}
