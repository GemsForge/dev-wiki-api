import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StackCompletionPanel } from '../stack/StackCompletionPanel';
import { fetchConcepts, fetchTopic } from './contentSlice';
import { clearStack, setOnlyMyStack, setProjectType, setScreen, toggleStack } from './wikiSlice';

const stackOptions = ['Swift', 'C#', '.NET', 'Node.js', 'React', 'TypeScript', 'Next.js', 'Redux', 'Dapper', 'SQLite', 'PostgreSQL', 'React Native'];

export function OnboardingView() {
  const dispatch = useAppDispatch();
  const { projectType, stack, onlyMyStack } = useAppSelector((state) => state.wiki);
  const { topic, status, error, conceptsStatus, conceptsError } = useAppSelector((state) => state.content);
  const [building, setBuilding] = useState(false);
  const [introExpanded, setIntroExpanded] = useState(false);
  const [stackMessage, setStackMessage] = useState('');
  const alertRef = useRef<HTMLDivElement>(null);
  const buildButtonRef = useRef<HTMLButtonElement>(null);
  const topicSlug = stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point';
  const setupError = (status === 'failed' && error) || (conceptsStatus === 'failed' && conceptsError) || null;

  useEffect(() => {
    if (!building) return;
    if (status === 'succeeded' && topic?.slug === topicSlug && conceptsStatus === 'succeeded') {
      setBuilding(false);
      dispatch(setScreen('map'));
    } else if (status === 'failed' || conceptsStatus === 'failed') {
      setBuilding(false);
    }
  }, [building, conceptsStatus, dispatch, status, topic?.slug, topicSlug]);

  useEffect(() => {
    if (setupError) alertRef.current?.focus();
  }, [setupError]);

  function begin() {
    if (stack.length === 0 || building || status === 'loading') return;
    setBuilding(true);
    if (conceptsStatus === 'idle' || conceptsStatus === 'failed') dispatch(fetchConcepts());
    dispatch(fetchTopic(topicSlug));
  }

  function retry() {
    if (building) return;
    buildButtonRef.current?.focus();
    setBuilding(true);
    if (status === 'failed') dispatch(fetchTopic(topicSlug));
    if (conceptsStatus === 'failed' || conceptsStatus === 'idle') dispatch(fetchConcepts());
  }

  function browseAll() {
    dispatch(clearStack());
    dispatch(setScreen('map'));
    dispatch(fetchConcepts());
  }

  return (
    <main className="onboarding-layout" aria-label="Set up your developer wiki">
      <section className={`onboarding-intro${introExpanded ? ' expanded' : ''}`} aria-labelledby="onboarding-title">
        <p className="eyebrow">A field guide for the work you want to build</p>
        <h1 id="onboarding-title">So, you want <br />to be a developer.</h1>
        <button className="intro-disclosure" type="button" aria-expanded={introExpanded} aria-controls="onboarding-intro-content" onClick={() => setIntroExpanded((expanded) => !expanded)}><span>About this field guide</span><span aria-hidden="true">{introExpanded ? '−' : '+'}</span></button>
        <div id="onboarding-intro-content" className="onboarding-intro-content">
          <p className="intro-copy">Choose what you’re making and the tools you’re learning. Your wiki will connect practical project guides with learning sessions grounded in real code.</p>
          <ol className="promise-list">
            <li><i>01</i> A map of the parts in your project</li>
            <li><i>02</i> Guides written for your stack</li>
            <li><i>03</i> Quizzes and practice that use the code</li>
          </ol>
        </div>
      </section>
      <section className="setup-panel" aria-labelledby="setup-title">
        <div className="setup-heading"><span className="step-index">SET UP YOUR FIELD GUIDE · 01</span><h2 id="setup-title">What are you building?</h2><p>You can change this context as your project evolves.</p></div>
        <fieldset className="choice-fieldset" aria-describedby="project-type-description">
          <legend>Project type</legend>
          <p id="project-type-description" className="field-hint">Choose the shape that best describes what you are building.</p>
          <div className="segmented-options">
            {['Web app', 'API', 'Mobile app'].map((option) => {
              const value = option === 'API' ? 'api' : option === 'Web app' ? 'web' : 'mobile';
              return <button type="button" key={value} className={projectType === value ? 'segment selected' : 'segment'} aria-pressed={projectType === value} onClick={() => dispatch(setProjectType(value))}>{option}</button>;
            })}
          </div>
        </fieldset>
        <fieldset className="choice-fieldset" aria-describedby="stack-options-help stack-selection-status">
          <legend>Choose your tech stack</legend>
          <p id="stack-options-help" className="field-hint">Select the tools that are part of your project or learning path.</p>
          <div className="stack-options">
            {stackOptions.map((item) => <button type="button" key={item} className={stack.includes(item) ? 'stack-chip selected' : 'stack-chip'} aria-pressed={stack.includes(item)} onClick={() => { setStackMessage(''); dispatch(toggleStack(item)); }}>{stack.includes(item) && <span aria-hidden="true">✓ </span>}{item}</button>)}
          </div>
          <label className="own-stack-setting">
            <input type="checkbox" checked={onlyMyStack} aria-describedby="own-stack-hint" onChange={(event) => dispatch(setOnlyMyStack(event.target.checked))} />
            <span>Only show my stack</span>
          </label>
          <p id="own-stack-hint" className="field-hint own-stack-hint">Hides Peek and examples from other stacks.</p>
        </fieldset>
        <StackCompletionPanel onAnnounce={setStackMessage} />
        <div className="setup-footer">
          <span id="stack-selection-status" role="status" aria-live="polite">{stackMessage && <span className="sr-only">{stackMessage} </span>}{stack.length} technologies selected{stack.length === 0 ? '. Choose at least one to continue.' : '.'}</span>
          <div className="setup-actions">
            <button className="text-button" type="button" onClick={browseAll}>Browse all concepts</button>
            <button ref={buildButtonRef} className="primary-button" type="button" onClick={begin} aria-disabled={building || status === 'loading' || stack.length === 0} disabled={stack.length === 0}>{building || status === 'loading' ? 'Preparing your wiki…' : 'Build my wiki'} <span aria-hidden="true">→</span></button>
          </div>
        </div>
        {building && status === 'loading' && <p role="status" aria-live="polite" className="sr-only">Preparing your wiki.</p>}
        {setupError && <div ref={alertRef} role="alert" tabIndex={-1} className="inline-error"><span>{setupError}</span><button className="text-button" type="button" onClick={retry}>Try again</button></div>}
      </section>
    </main>
  );
}
