import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { CodeBlock } from '../code/CodeBlock';
import { useHidesOtherStacks, useOwnStackKeys } from '../stack/useOwnStackKeys';
import { fetchStacks } from './contentSlice';
import { InlineCodeText } from './InlineCodeText';
import { noExampleYet, stackName } from './stackTranslation';
import type { ConceptExample, WikiConcept } from './types';
import './peek.css';

/**
 * A concept in the learner's own stack, and Peek: the same concept in another stack, beside it (#48).
 * Peek never changes the learner's stack. That happens only on the setup screen.
 */
export function ConceptExamples({ concept }: { concept: WikiConcept }) {
  const dispatch = useAppDispatch();
  const { stacks, stacksStatus, stacksError } = useAppSelector((state) => state.content);
  const stack = useAppSelector((state) => state.wiki.stack);
  const ownStackKeys = useOwnStackKeys();
  const hidesOtherStacks = useHidesOtherStacks();
  const [pickedId, setPickedId] = useState('');
  const [peekKey, setPeekKey] = useState<string | null>(null);
  const peekHeadingRef = useRef<HTMLHeadingElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);
  useEffect(() => {
    if (peekKey) peekHeadingRef.current?.focus();
  }, [peekKey]);

  const browsing = stack.length === 0;
  const isOwn = (key: string) => ownStackKeys.includes(key);
  // Without a stack there is no "own" example, so every one can be picked.
  const ownExamples = browsing ? concept.examples : concept.examples.filter((example) => example.stackKeys.some(isOwn));
  const example = ownExamples.find((item) => item.id === pickedId)
    // A learner with both keeps landing on Swift, as their guides and questions do.
    ?? (isOwn('swift') ? ownExamples.find((item) => item.stackKeys.includes('swift')) : undefined)
    ?? ownExamples[0];
  const shownKeys = browsing ? example?.stackKeys ?? [] : ownStackKeys;
  const peekStacks = stacks.filter((option) => !shownKeys.includes(option.key));
  const peeked = peekStacks.find((option) => option.key === peekKey);

  function closePeek() {
    setPeekKey(null);
    openerRef.current?.focus();
  }

  return (
    <section className="concept-example" aria-labelledby="example-title">
      <div className="example-heading">
        <h2 id="example-title">{browsing ? 'In code' : 'In your stack'}</h2>
        {ownExamples.length > 1 && <label className="example-picker">Example<select value={example?.id} onChange={(event) => { setPickedId(event.target.value); setPeekKey(null); }}>{ownExamples.map((item) => <option value={item.id} key={item.id}>{item.stackKeys.map(stackName).join(' · ')}</option>)}</select></label>}
      </div>
      {!hidesOtherStacks && <div className="peek-row">
        <span id="peek-label">Peek at another stack</span>
        {stacksStatus === 'loading' && <span role="status">Loading stacks…</span>}
        {stacksStatus === 'failed' && <span role="alert">{stacksError} <button type="button" className="text-button" onClick={() => dispatch(fetchStacks())}>Retry</button></span>}
        {peekStacks.length > 0 && <div className="peek-stacks" role="group" aria-labelledby="peek-label">
          {peekStacks.map((option) => <button type="button" key={option.key} className={option.key === peeked?.key ? 'stack-chip selected' : 'stack-chip'} aria-pressed={option.key === peeked?.key}
            onClick={(event) => { openerRef.current = event.currentTarget; setPeekKey(option.key === peekKey ? null : option.key); }}>{option.label}</button>)}
        </div>}
      </div>}
      <div className={peeked ? 'peek-columns peeking' : 'peek-columns'}>
        <div className="stack-example">
          {example
            ? <><h3>{example.stackKeys.map(stackName).join(' · ')}</h3><StackNotes concept={concept} stackKeys={example.stackKeys} /><ExampleCode example={example} /></>
            : browsing ? <p className="peek-empty">No code example yet. Peek at a stack to see what changes there.</p>
              : <><p className="peek-empty">{noExampleYet(ownStackKeys)}.</p><StackNotes concept={concept} stackKeys={ownStackKeys} named /></>}
        </div>
        {peeked && !hidesOtherStacks && <section className="stack-example peek-panel" aria-labelledby="peek-title">
          <div className="peek-heading">
            <h3 id="peek-title" tabIndex={-1} ref={peekHeadingRef}>Peeking at {peeked.label}</h3>
            <button type="button" className="secondary-button" onClick={closePeek}>Close peek</button>
          </div>
          <StackNotes concept={concept} stackKeys={[peeked.key]} />
          <PeekedExample concept={concept} stackKey={peeked.key} />
          {!browsing && <p className="peek-note">Your stack stays {stack.join(' · ')}.</p>}
        </section>}
      </div>
    </section>
  );
}

function PeekedExample({ concept, stackKey }: { concept: WikiConcept; stackKey: string }) {
  const example = concept.examples.find((item) => item.stackKeys.includes(stackKey));
  return example ? <ExampleCode example={example} /> : <p className="peek-empty">{noExampleYet([stackKey])}.</p>;
}

/** What changes in these stacks, from the concept's "go deeper" notes. */
function StackNotes({ concept, stackKeys, named = false }: { concept: WikiConcept; stackKeys: string[]; named?: boolean }) {
  const notes = concept.goDeeper?.stackDifferences.filter((item) => stackKeys.includes(item.stackKey)) ?? [];
  return <>{notes.map((item) => <p className="stack-note" key={item.stackKey}>{named && <b>{stackName(item.stackKey)}: </b>}<InlineCodeText text={item.note} /></p>)}</>;
}

function ExampleCode({ example }: { example: ConceptExample }) {
  return <>
    <p className="example-scenario">{example.scenario}</p>
    <CodeBlock code={example.code} language={example.language} label={`${example.stackKeys.map(stackName).join(', ')} code example`} />
    <p className="example-caption"><span><InlineCodeText text={example.caption} /></span> <span className="example-language">{example.language.toUpperCase()}</span></p>
  </>;
}
