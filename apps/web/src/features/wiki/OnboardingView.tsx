import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchTopic } from './contentSlice';
import { setProjectType, setScreen, toggleStack } from './wikiSlice';

const stackOptions = ['C#', '.NET', 'React', 'TypeScript', 'Redux', 'Dapper', 'SQLite', 'PostgreSQL', 'React Native'];

export function OnboardingView() {
  const dispatch = useAppDispatch();
  const { projectType, stack } = useAppSelector((state) => state.wiki);
  const { status, error } = useAppSelector((state) => state.content);

  function begin() {
    dispatch(setScreen('map'));
    dispatch(fetchTopic('program-entry-point'));
  }

  return (
    <main className="onboarding-layout">
      <section className="onboarding-intro">
        <p className="eyebrow">A field guide for the work you want to build</p>
        <h1>So, you want<br />to be a developer.</h1>
        <p className="intro-copy">Choose what you’re making and the tools you’re learning. Your wiki will connect practical project guides with learning sessions grounded in real code.</p>
        <div className="promise-list">
          <span><i>01</i> A map of the parts in your project</span>
          <span><i>02</i> Guides written for your stack</span>
          <span><i>03</i> Quizzes and practice that use the code</span>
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
          <button className="primary-button" type="button" onClick={begin} disabled={status === 'loading' || stack.length === 0}>{status === 'loading' ? 'Preparing your wiki…' : 'Build my wiki'} <span aria-hidden="true">→</span></button>
        </div>
        {error && <p role="alert" className="inline-error">{error}</p>}
      </section>
    </main>
  );
}
