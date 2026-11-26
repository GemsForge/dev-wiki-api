import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { chosenStackKeys, selectionsByStack } from '../wiki/stackTranslation';
import { addToStack, dismissSuggestion } from '../wiki/wikiSlice';
import { completeStack, type CompletedTechnology, type TechnologySource } from './stackCompletion';
import { fetchStackGraph } from './stackGraphSlice';

const sourceLabels: Record<TechnologySource, string> = { chosen: 'Chosen', implied: 'Implied', suggested: 'Suggested' };

/** Shows the learner's stack completed from the technology graph, with suggestions they can add, change, or ignore. */
interface StackCompletionPanelProps {
  /** Lets the page fold the panel's messages into its own status region, so one change is announced once. */
  onAnnounce?: (message: string) => void;
}

export function StackCompletionPanel({ onAnnounce }: StackCompletionPanelProps = {}) {
  const dispatch = useAppDispatch();
  const { stack, dismissedSuggestions } = useAppSelector((state) => state.wiki);
  const { graph, status } = useAppSelector((state) => state.stackGraph);
  const [announcement, setAnnouncement] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchStackGraph());
  }, [dispatch, status]);

  if (status === 'failed') {
    return <p className="field-hint stack-completion-note">Stack suggestions are unavailable right now. You can still build your wiki.</p>;
  }
  const chosen = chosenStackKeys(stack);
  if (chosen.length === 0) return null;
  if (!graph) {
    return <p className="field-hint stack-completion-note">Checking what your stack needs…</p>;
  }
  const completion = completeStack(chosen, graph.technologies, graph.map, dismissedSuggestions);

  // The row the learner acted on disappears, so focus returns to the panel heading rather than the page body.
  function finish(message: string) {
    if (onAnnounce) onAnnounce(message);
    else setAnnouncement(message);
    headingRef.current?.focus();
  }

  function add(key: string, label: string) {
    dispatch(addToStack(selectionsByStack[key] ?? []));
    finish(`${label} added to your stack.`);
  }

  function ignore(item: CompletedTechnology) {
    dispatch(dismissSuggestion(item.key));
    finish(`${item.label} ignored.`);
  }

  function change(item: CompletedTechnology, key: string, label: string) {
    dispatch(dismissSuggestion(item.key));
    dispatch(addToStack(selectionsByStack[key] ?? []));
    finish(`${label} added instead of ${item.label}.`);
  }

  return (
    <section className="stack-completion" aria-labelledby="stack-completion-title">
      <h3 id="stack-completion-title" ref={headingRef} tabIndex={-1}>Your stack, filled in</h3>
      <p className="field-hint">Tools your choices depend on are added for you. Suggestions are optional.</p>
      <ul className="completion-list" role="list" aria-label="Technologies in your stack">
        {completion.technologies.map((item) => (
          <li key={item.key} className={`completion-item source-${item.source}`}>
            <span className="completion-name">{item.label}</span>
            <span className="source-tag">{sourceLabels[item.source]}</span>
            {item.reason && (
              <span className="completion-reason">{item.source === 'implied' ? `Comes with ${item.via}. ` : `Often used with ${item.via}. `}{item.reason}</span>
            )}
            {item.source === 'suggested' && (
              <span className="completion-actions">
                <button type="button" className="completion-action" aria-label={`Add ${item.label}`} onClick={() => add(item.key, item.label)}>Add</button>
                <button type="button" className="completion-action" aria-label={`Ignore ${item.label}`} onClick={() => ignore(item)}>Ignore</button>
                {item.alternatives.length > 0 && (
                  <span className="completion-alternatives">
                    <span>Or use</span>
                    {item.alternatives.map((alternative) => (
                      <button key={alternative.key} type="button" className="completion-action" aria-label={`Use ${alternative.label} instead of ${item.label}`} onClick={() => change(item, alternative.key, alternative.label)}>{alternative.label}</button>
                    ))}
                  </span>
                )}
              </span>
            )}
          </li>
        ))}
      </ul>
      <h4 id="part-coverage-title">Parts of your system</h4>
      <ul className="part-coverage" role="list" aria-labelledby="part-coverage-title">
        {completion.parts.map((part) => (
          <li key={part.partId}>
            <span className="part-name">{part.name}</span>
            {part.technologies.length > 0 ? (
              <span className="part-technologies">{part.technologies.map((technology) => `${technology.label} (${sourceLabels[technology.source].toLowerCase()})`).join(', ')}</span>
            ) : (
              <span className="part-gap">
                <span>No technology yet. Common choices:</span>
                {part.commonChoices.map((choice) => (
                  <button key={choice.key} type="button" className="completion-action" aria-label={`Add ${choice.label} for ${part.name}`} onClick={() => add(choice.key, choice.label)}>{choice.label}</button>
                ))}
              </span>
            )}
          </li>
        ))}
      </ul>
      {!onAnnounce && <p className="sr-only" role="status" aria-live="polite">{announcement}</p>}
    </section>
  );
}
