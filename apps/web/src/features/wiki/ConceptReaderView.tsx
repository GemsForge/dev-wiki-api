import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchConcept, fetchStacks } from './contentSlice';
import { openConcept, setScreen, setStack } from './wikiSlice';
import { translateStackSelection } from './stackTranslation';

const stackNames: Record<string, string> = {
  'csharp-dotnet': 'C# / .NET',
  swift: 'Swift / Vapor',
  'react-typescript': 'React / TypeScript',
  redux: 'Redux',
  dapper: 'Dapper',
  sqlite: 'SQLite',
  postgresql: 'PostgreSQL',
  'react-native': 'React Native',
};

export function ConceptReaderView() {
  const dispatch = useAppDispatch();
  const wiki = useAppSelector((state) => state.wiki);
  const { activeTopic, stack } = wiki;
  const { concept, conceptStatus, conceptError, concepts, stacks, stacksStatus, stacksError } = useAppSelector((state) => state.content);
  const [exampleId, setExampleId] = useState('');
  const [targetStackKey, setTargetStackKey] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [translationNotice, setTranslationNotice] = useState('');
  const [focusDestination, setFocusDestination] = useState<'review' | 'trigger' | 'status' | null>(null);
  const reviewHeadingRef = useRef<HTMLHeadingElement>(null);
  const reviewTriggerRef = useRef<HTMLButtonElement>(null);
  const translationStatusRef = useRef<HTMLParagraphElement>(null);

  const current = concept?.id === activeTopic ? concept : null;
  useEffect(() => {
    if (!current) return;
    const preferredKeys = stack.includes('Swift') ? ['swift']
      : stack.includes('C#') || stack.includes('.NET') ? ['csharp-dotnet']
        : stack.includes('React') || stack.includes('TypeScript') ? ['react-typescript'] : [];
    const preferredExample = current.examples.find((example) => example.stackKeys.some((key) => preferredKeys.includes(key)));
    setExampleId(preferredExample?.id ?? current.examples[0]?.id ?? '');
  }, [current?.id, stack]);
  const selectedExample = current?.examples.find((example) => example.id === exampleId) ?? current?.examples[0];
  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);
  useEffect(() => {
    if (focusDestination === 'review' && reviewOpen) reviewHeadingRef.current?.focus();
    if (focusDestination === 'trigger' && !reviewOpen) reviewTriggerRef.current?.focus();
    if (focusDestination === 'status' && !reviewOpen && translationNotice) translationStatusRef.current?.focus();
  }, [focusDestination, reviewOpen, translationNotice]);
  useEffect(() => {
    setTargetStackKey('');
    setReviewOpen(false);
    setTranslationNotice('');
  }, [current?.id]);

  const targetExample = current?.examples.find((example) => example.stackKeys.includes(targetStackKey));
  const targetStack = stacks.find((option) => option.key === targetStackKey);
  const translatedStack = selectedExample && targetStack
    ? translateStackSelection(stack, selectedExample.stackKeys, targetStack.key)
    : null;

  function applyTranslation() {
    if (!selectedExample || !targetExample || !targetStack || !translatedStack) return;
    const previousSourceKey = selectedExample.stackKeys[0];
    dispatch(setStack(translatedStack));
    setExampleId(targetExample.id);
    setTargetStackKey(previousSourceKey);
    setReviewOpen(false);
    setTranslationNotice(`Workspace updated to ${targetStack.label}. Project type remains ${wiki.projectType}.`);
    setFocusDestination('status');
  }

  if (!current) {
    return <StudyFrame label="Concept reader"><p className="eyebrow">CONCEPT READER</p><h1>{conceptStatus === 'failed' ? 'This concept could not be loaded' : 'Opening concept'}</h1><p className="page-lede" role={conceptStatus === 'failed' ? 'alert' : 'status'}>{conceptError ?? 'Loading the guide and its examples…'}</p>{conceptStatus === 'failed' && <button className="primary-button" onClick={() => dispatch(fetchConcept(activeTopic))}>Try again <span aria-hidden="true">→</span></button>}</StudyFrame>;
  }

  return (
    <StudyFrame className="concept-reader" label="Concept reader" railLabel="Around this concept" rail={<>
        {current.relatedConcepts.length > 0 && <section className="related-concepts"><p className="eyebrow">RELATED CONCEPTS</p><div>{current.relatedConcepts.map((id) => { const related = concepts.find((item) => item.id === id); return related ? <button type="button" className="secondary-button" key={id} onClick={() => { dispatch(openConcept(id)); dispatch(fetchConcept(id)); }}>{related.title} <span aria-hidden="true">→</span></button> : null; })}</div></section>}
        <button className="text-button concept-back" onClick={() => dispatch(setScreen('map'))}>← Back to all concepts</button>
    </>}>
      <div className="page-kicker"><span>CONCEPT READER</span><span className="kicker-line" /><span>{current.category.toUpperCase()}</span></div>
      <div className="learning-title"><div><p className="eyebrow">PROJECT CONCEPT</p><h1>{current.title}</h1><p className="page-lede">{current.summary}</p></div><span className="read-time">{current.readTimeMinutes} min read</span></div>

      <article className="lesson-article concept-article">
        {current.sections.map((section) => <section className="lesson-section" key={section.heading}><h2>{section.heading}</h2><p>{section.explanation}</p>{section.scenario && <p className="scenario-note"><strong>In practice</strong> {section.scenario}</p>}</section>)}

        {selectedExample ? <section className="concept-example" aria-labelledby="example-title">
          <div className="example-heading"><div><p className="eyebrow">CODE EXAMPLE</p><h2 id="example-title">{stackNames[selectedExample.stackKeys[0]] ?? selectedExample.stackKeys.join(' · ')}</h2></div>
            {current.examples.length > 1 && <label className="example-picker">Current implementation<select value={selectedExample.id} onChange={(event) => { setExampleId(event.target.value); setTargetStackKey(''); setReviewOpen(false); setTranslationNotice(''); }}>{current.examples.map((example) => <option value={example.id} key={example.id}>{example.stackKeys.map((key) => stackNames[key] ?? key).join(' · ')}</option>)}</select></label>}
          </div>
          <p className="example-scenario">{selectedExample.scenario}</p>
          <pre className="code-sample"><code>{selectedExample.code}</code></pre>
          <p className="example-caption">{selectedExample.caption} <span>{selectedExample.language.toUpperCase()}</span></p>
          <section className="translation-panel" aria-labelledby="translation-title">
            <p className="eyebrow">STACK TRANSLATION</p>
            <h2 id="translation-title">Try this concept in another stack</h2>
            <p className="translation-context">Project type: <strong>{wiki.projectType}</strong> · Current stack: <strong>{stack.length ? stack.join(' · ') : 'Browse mode'}</strong></p>
            <label className="example-picker translation-picker">Target stack<select aria-label="Target technology stack" value={targetStackKey} onChange={(event) => { setTargetStackKey(event.target.value); setReviewOpen(false); setTranslationNotice(''); }} disabled={stacksStatus !== 'succeeded'}><option value="">Choose a target stack</option>{stacks.filter((option) => !selectedExample.stackKeys.includes(option.key)).map((option) => <option value={option.key} key={option.key}>{option.label}</option>)}</select></label>
            {stacksStatus === 'loading' && <p role="status" className="translation-message">Loading technology stacks…</p>}
            {stacksStatus === 'failed' && <div className="translation-message" role="alert">{stacksError} <button className="text-button" onClick={() => dispatch(fetchStacks())}>Retry</button></div>}
            {targetStackKey && !targetExample && <p className="translation-message" role="status">No {targetStack?.label ?? 'selected stack'} example is available for this concept yet. Your workspace will stay unchanged.</p>}
            {targetExample && <>
              <p className="translation-message">Compare both implementations for the same scenario before applying the target stack.</p>
              {!reviewOpen && <button ref={reviewTriggerRef} className="secondary-button" type="button" onClick={() => { setFocusDestination('review'); setReviewOpen(true); }}>Review translation</button>}
              {reviewOpen && <div className="translation-review">
                <h3 className="translation-review-heading" tabIndex={-1} ref={reviewHeadingRef}>Review examples and workspace changes</h3>
                <p className="translation-scenario">{targetExample.scenario}</p>
                <div className="translation-columns">
                  <section><h3>Current · {selectedExample.stackKeys.map((key) => stackNames[key] ?? key).join(' · ')}</h3><pre className="code-sample"><code>{selectedExample.code}</code></pre></section>
                  <section><h3>Target · {targetStack?.label}</h3><pre className="code-sample"><code>{targetExample.code}</code></pre></section>
                </div>
                <p className="translation-config">Applying will update the stack to <strong>{translatedStack?.join(' · ')}</strong> and keep project type <strong>{wiki.projectType}</strong>. Other selected tools are preserved.</p>
                <div className="translation-actions"><button className="secondary-button" type="button" onClick={() => { setFocusDestination('trigger'); setReviewOpen(false); }}>Cancel</button><button className="primary-button" type="button" disabled={!translatedStack} onClick={applyTranslation}>Apply stack <span aria-hidden="true">→</span></button></div>
              </div>}
            </>}
            {translationNotice && <p ref={translationStatusRef} className="translation-message" role="status" tabIndex={-1}>{translationNotice}</p>}
          </section>
        </section> : <div className="empty-state"><strong>Concept overview</strong><p>Stack-specific code examples are being prepared. You can still explore the idea and how it fits into a project.</p></div>}
      </article>
    </StudyFrame>
  );
}
