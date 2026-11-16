import { useEffect, useRef, type RefObject } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchTopic } from '../wiki/contentSlice';
import type { PracticeExercise, QuizQuestion, WikiTopic } from '../wiki/types';
import { completeReflection, openTopic, revealHint, selectOption, setMode, submitQuiz } from '../wiki/wikiSlice';

export function LearningHubView() {
  const dispatch = useAppDispatch();
  const { topic, status, error } = useAppSelector((state) => state.content);
  const wiki = useAppSelector((state) => state.wiki);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousMode = useRef(wiki.activeMode);

  useEffect(() => {
    if (previousMode.current !== wiki.activeMode) {
      stepHeadingRef.current?.focus();
      previousMode.current = wiki.activeMode;
    }
  }, [wiki.activeMode]);

  if (status !== 'succeeded' || topic?.slug !== wiki.activeTopic) {
    return <main className="page-content"><p className="eyebrow">LEARNING HUB</p><h1>Getting your learning session ready</h1><p className="page-lede">Loading the guide and practice exercise.</p>{error && <div className="api-notice" role="alert">{error}<button className="text-button" onClick={() => dispatch(fetchTopic(wiki.activeTopic))}>Try again</button></div>}</main>;
  }

  const isStartupGuide = topic.slug === 'project-startup-shortcuts';
  const isSwift = topic.stackKey === 'swift';
  const fileName = isStartupGuide ? '~/.zshrc' : isSwift ? 'main.swift' : 'Program.cs';
  const practiceFileName = isStartupGuide ? '~/.zshrc' : isSwift ? 'routes.swift' : fileName;
  const technology = isStartupGuide ? 'Shell · local development' : isSwift ? 'Vapor · Swift' : 'ASP.NET Core · C#';

  return (
    <main className="page-content learning-layout">
      <div className="page-kicker"><span>LEARNING HUB</span><span className="kicker-line" /><span>{isStartupGuide ? 'PROJECT STARTUP WORKFLOWS' : isSwift ? 'SWIFT / VAPOR API BASICS' : 'C# / .NET API BASICS'}</span></div>
      <div className="learning-title"><div><p className="eyebrow">YOUR PATH · {isStartupGuide ? 'LOCAL DEVELOPMENT' : 'API STARTUP'}</p><h1>{isStartupGuide ? 'Launch with confidence' : 'Start with the entry point'}</h1><p className="page-lede">{topic.summary}</p></div><span className="read-time">{topic.readTimeMinutes} min read</span></div>
      <div className="learning-tabs" role="group" aria-label="Choose a learning activity">
        <button aria-pressed={wiki.activeMode === 'read'} className={wiki.activeMode === 'read' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('read'))}>01 <span>Learn</span></button>
        <button aria-pressed={wiki.activeMode === 'quiz'} className={wiki.activeMode === 'quiz' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('quiz'))}>02 <span>Check understanding</span></button>
        <button aria-pressed={wiki.activeMode === 'practice'} className={wiki.activeMode === 'practice' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('practice'))}>03 <span>Practice</span></button>
      </div>
      <div className="learning-workspace">
        <section className="lesson-main" aria-live="polite">
          {wiki.activeMode === 'read' && <Lesson topic={topic} headingRef={stepHeadingRef} onQuiz={() => dispatch(setMode('quiz'))} />}
          {wiki.activeMode === 'quiz' && <Quiz question={topic.quiz} technology={technology} headingRef={stepHeadingRef} />}
          {wiki.activeMode === 'practice' && <Practice exercise={topic.exercise} fileName={practiceFileName} language={isStartupGuide ? 'Shell' : isSwift ? 'Swift' : 'C#'} headingRef={stepHeadingRef} />}
        </section>
        <aside className="learning-aside">
          <p className="eyebrow">YOUR PROJECT CONTEXT</p>
          <h2>{isStartupGuide ? 'Local development' : 'API startup'}</h2>
          <p>{isStartupGuide ? 'Shortcuts, environment settings, labels, ports, and process shutdown.' : <>This session is connected to the project map’s <strong>Entry point</strong> component.</>}</p>
          <div className="context-file"><span className="file-icon">{isStartupGuide ? 'SH' : isSwift ? 'SW' : 'CS'}</span><span><b>{fileName}</b><small>{technology}</small></span></div>
          <div className="aside-divider" />
          <p className="eyebrow">IN THIS SESSION</p>
          <ol className="session-list"><li className={wiki.activeMode === 'read' ? 'current' : ''}>{topic.title}</li><li className={wiki.activeMode === 'quiz' ? 'current' : ''}>Check your understanding</li><li className={wiki.activeMode === 'practice' ? 'current' : ''}>{topic.exercise.title}</li></ol>
          <button className="aside-link" onClick={() => dispatch(openTopic(topic.slug))}>Back to topic overview ↗</button>
          <button className="aside-link" onClick={() => { dispatch(openTopic('project-startup-shortcuts')); dispatch(fetchTopic('project-startup-shortcuts')); }}>Explore project startup shortcuts ↗</button>
        </aside>
      </div>
    </main>
  );
}

function Lesson({ topic, onQuiz, headingRef }: { topic: WikiTopic; onQuiz: () => void; headingRef: RefObject<HTMLHeadingElement | null> }) {
  return <article className="lesson-article"><p className="eyebrow">THE CONCEPT</p><h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>{topic.title}</h2><p className="lesson-summary">{topic.summary}</p>{topic.sections.map((section) => <section className="lesson-section" key={section.heading}><h3>{section.heading}</h3><p>{section.body}</p>{section.code && <pre className="code-sample"><code>{section.code}</code></pre>}</section>)}<button className="primary-button" onClick={onQuiz}>Check what you’ve learned <span aria-hidden="true">→</span></button></article>;
}

function Quiz({ question, technology, headingRef }: { question: QuizQuestion; technology: string; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const dispatch = useAppDispatch();
  const { selectedOption, quizSubmitted } = useAppSelector((state) => state.wiki);
  const correct = selectedOption === question.correctOptionId;
  return <section className="quiz-panel"><div className="quiz-meta"><span className="eyebrow">KNOWLEDGE CHECK</span><span>QUESTION 1 OF 1</span></div><p className="quiz-context">Based on a {technology} startup example</p><h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>{question.prompt}</h2><pre className="code-sample"><code>{question.context}</code></pre><div className="answer-list" role="radiogroup" aria-label="Answer choices">{question.options.map((option) => { const chosen = selectedOption === option.id; const resultClass = quizSubmitted && option.id === question.correctOptionId ? ' correct' : quizSubmitted && chosen ? ' incorrect' : ''; return <button role="radio" aria-checked={chosen} disabled={quizSubmitted} className={`answer-option${chosen ? ' chosen' : ''}${resultClass}`} key={option.id} onClick={() => dispatch(selectOption(option.id))}><span className="answer-key">{option.id.toUpperCase()}</span><span>{option.text}</span>{quizSubmitted && option.id === question.correctOptionId && <span className="answer-result">Correct answer</span>}</button>; })}</div>{quizSubmitted && <div className={correct ? 'feedback correct-feedback' : 'feedback'} role="status"><strong>{correct ? 'That’s right.' : 'Not quite yet.'}</strong><p>{question.explanation}</p></div>}<button className="primary-button" disabled={!selectedOption || quizSubmitted} onClick={() => dispatch(submitQuiz())}>{quizSubmitted ? 'Answer checked' : 'Check answer'} <span aria-hidden="true">→</span></button></section>;
}

function Practice({ exercise, fileName, language, headingRef }: { exercise: PracticeExercise; fileName: string; language: string; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const dispatch = useAppDispatch();
  const { hintVisible, reflectionComplete } = useAppSelector((state) => state.wiki);
  return <section className="practice-panel"><p className="eyebrow">GUIDED BUILD SESSION</p><h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>{exercise.title}</h2><div className="task-prompt"><span className="task-label">YOUR TASK</span><p>{exercise.prompt}</p></div><div className="editor-heading"><span>{fileName}</span><span>{language} · starter example</span></div><pre className="code-sample editor-sample"><code>{exercise.starterCode}</code></pre>{hintVisible && <div className="hint-box" role="status"><strong>Hint</strong><p>{exercise.hint}</p></div>}<div className="practice-actions"><button className="secondary-button" onClick={() => dispatch(revealHint())}>{hintVisible ? 'Hint shown' : 'Show me a hint'}</button><button className="primary-button" onClick={() => dispatch(completeReflection())}>{reflectionComplete ? 'Reflection saved ✓' : 'I can explain this change'} <span aria-hidden="true">→</span></button></div>{reflectionComplete && <div className="feedback correct-feedback" role="status"><strong>Nice work.</strong><p>{exercise.reflection}</p></div>}</section>;
}
