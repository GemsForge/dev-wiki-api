import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchConcepts, fetchTopic } from './contentSlice';
import { clearStack, setProjectType, setScreen, toggleStack } from './wikiSlice';

const stackOptions = ['Swift', 'C#', '.NET', 'React', 'TypeScript', 'Redux', 'Dapper', 'SQLite', 'PostgreSQL', 'React Native'];

export function OnboardingView() {
  const dispatch = useAppDispatch();
  const { projectType, stack } = useAppSelector((state) => state.wiki);
  const { status, error, conceptsStatus } = useAppSelector((state) => state.content);
  const [introExpanded, setIntroExpanded] = useState(false);

  function begin() {
    dispatch(setScreen('map'));
    if (conceptsStatus === 'idle' || conceptsStatus === 'failed') dispatch(fetchConcepts());
    dispatch(fetchTopic(stack.includes('Swift') ? 'swift-api-entry-point' : 'program-entry-point'));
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
        <fieldset className="choice-fieldset">
          <legend>Project type</legend>
          <div className="segmented-options">
            {['Web app', 'API', 'Mobile app'].map((option) => {
              const value = option === 'API' ? 'api' : option === 'Web app' ? 'web' : 'mobile';
              return <button type="button" key={value} className={projectType === value ? 'segment selected' : 'segment'} aria-pressed={projectType === value} onClick={() => dispatch(setProjectType(value))}>{option}</button>;
            })}
          </div>
        </fieldset>
        <fieldset className="choice-fieldset">
          <legend>Choose your tech stack</legend>
          <p className="field-hint">Select the tools that are part of your project or learning path.</p>
          <div className="stack-options">
            {stackOptions.map((item) => <button type="button" key={item} className={stack.includes(item) ? 'stack-chip selected' : 'stack-chip'} aria-pressed={stack.includes(item)} onClick={() => dispatch(toggleStack(item))}>{stack.includes(item) && <span aria-hidden="true">✓ </span>}{item}</button>)}
          </div>
        </fieldset>
        <div className="setup-footer">
          <span>{stack.length} technologies selected</span>
          <div className="setup-actions">
            <button className="text-button" type="button" onClick={browseAll}>Browse all concepts</button>
            <button className="primary-button" type="button" onClick={begin} disabled={status === 'loading' || stack.length === 0}>{status === 'loading' ? 'Preparing your wiki…' : 'Build my wiki'} <span aria-hidden="true">→</span></button>
          </div>
        </div>
        {error && <p role="alert" className="inline-error">{error}</p>}
      </section>
    </main>
  );
}
