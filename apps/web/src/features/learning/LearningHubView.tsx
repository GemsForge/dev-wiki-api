import { useEffect, useRef, useState, type RefObject } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { CodeBlock, guideLanguage } from '../code/CodeBlock';
import { StudyFrame } from '../frame/StudyFrame';
import { useHidesOtherStacks, useOwnStackKeys } from '../stack/useOwnStackKeys';
import { fetchConcept, fetchTopic } from '../wiki/contentSlice';
import { InlineCodeText } from '../wiki/InlineCodeText';
import type { PracticeExercise, QuizQuestion, WikiTopic } from '../wiki/types';
import { advanceQuiz, completeReflection, openConcept, openTopic, recordQuizResult, revealHint, selectOption, setMode, updateReflection } from '../wiki/wikiSlice';

export function LearningHubView() {
  const dispatch = useAppDispatch();
  const { topic, status, error, concepts } = useAppSelector((state) => state.content);
  const wiki = useAppSelector((state) => state.wiki);
  const ownStackKeys = useOwnStackKeys();
  const hidesOtherStacks = useHidesOtherStacks();
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousMode = useRef(wiki.activeMode);
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [copyMessage, setCopyMessage] = useState('');
  const copyTimeouts = useRef<number[]>([]);
  const copyRequestId = useRef(0);
  const mounted = useRef(false);

  const clearCopyTimeouts = () => {
    copyTimeouts.current.forEach(window.clearTimeout);
    copyTimeouts.current = [];
  };

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      copyRequestId.current += 1;
      clearCopyTimeouts();
    };
  }, []);

  useEffect(() => {
    if (previousMode.current !== wiki.activeMode) {
      // Each step starts at its top, also when the last one was scrolled (#170).
      const pane = document.querySelector('.study-main');
      if (pane) pane.scrollTop = 0;
      stepHeadingRef.current?.focus();
      previousMode.current = wiki.activeMode;
    }
  }, [wiki.activeMode]);

  if (status !== 'succeeded' || topic?.slug !== wiki.activeTopic) {
    return <StudyFrame label="Decks"><p className="eyebrow">DECKS</p><h1>Getting your learning session ready</h1><p className="page-lede">Loading the guide and practice exercise.</p>{error && <div className="api-notice" role="alert">{error}<button className="text-button" onClick={() => dispatch(fetchTopic(wiki.activeTopic))}>Try again</button></div>}</StudyFrame>;
  }

  // The map card opens this guide directly, so its concept overview is linked from here.
  const concept = concepts.find((item) => item.guideAvailability?.some((guide) => guide.topicSlug === topic.slug));
  const swift = topic.stackKey === 'swift';
  const context = topic.context;
  const codeLanguage = guideLanguage(topic.stackKey);
  const fileName = context?.fileName ?? (swift ? 'main.swift' : 'Program.cs');
  const languageLabel = context?.label ?? (swift ? 'Vapor · Swift' : 'ASP.NET Core · C#');
  const heading = context?.heading ?? 'Start with the entry point';
  const topLabel = context?.topLabel ?? (swift ? 'SWIFT / VAPOR API BASICS' : 'C# / .NET API BASICS');
  const lessonHeading = context?.lessonHeading ?? topic.title;
  const contextDescription = context?.description ?? <>This session is connected to the project map’s <strong>Entry point</strong> component.</>;
  const questions = topic.quizQuestions?.length ? topic.quizQuestions : [topic.quiz];

  return <StudyFrame label="Decks" railLabel="About this guide" rail={<div className="learning-aside">
      <p className="eyebrow">YOUR PROJECT CONTEXT</p><h2>{context?.label ?? 'API startup'}</h2><p>{contextDescription}</p>
      <div className="context-file"><span className="file-icon">{context?.icon ?? (swift ? 'SW' : 'CS')}</span><span><b>{fileName}</b><small>{languageLabel}</small></span></div>
      <div className="aside-divider" /><p className="eyebrow">IN THIS SESSION</p>
      <ol className="session-list"><li className={wiki.activeMode === 'read' ? 'current' : ''}>{topic.title}</li><li className={wiki.activeMode === 'quiz' ? 'current' : ''}>Check your understanding</li><li className={wiki.activeMode === 'practice' ? 'current' : ''}>{topic.exercise.title}</li></ol>
      <button className="aside-link" onClick={() => dispatch(openTopic(topic.slug))}>Back to topic overview ↗</button>
      {concept && <button className="aside-link" onClick={() => { dispatch(openConcept(concept.id)); dispatch(fetchConcept(concept.id)); }}>Read the {concept.title} overview ↗</button>}
      <div className="aside-divider" /><p className="eyebrow">OTHER LESSONS</p>
      <ul className="other-lessons">{[
        ['program-entry-point', 'What belongs in Program.cs?', 'csharp-dotnet'],
        ['swift-api-entry-point', 'Starting a Swift API', 'swift'],
        ['project-startup-shortcuts', 'Start projects from the terminal'],
      ].filter(([slug, , stackKey]) => slug !== topic.slug && (!hidesOtherStacks || !stackKey || ownStackKeys.includes(stackKey))).map(([slug, title]) => <li key={slug}><button className="aside-link" onClick={() => { dispatch(openTopic(slug)); dispatch(fetchTopic(slug)); }}>{title}</button></li>)}</ul>
    </div>}>
    <div className="page-kicker"><span>DECKS</span><span className="kicker-line" /><span>{topLabel}</span></div>
    <div className="learning-title"><div><h1>{heading}</h1><p className="page-lede"><InlineCodeText text={topic.summary} /></p></div><span className="read-time">{topic.readTimeMinutes} min read</span></div>
    <div className="learning-tabs" role="group" aria-label="Choose a learning activity">
      <button aria-pressed={wiki.activeMode === 'read'} className={wiki.activeMode === 'read' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('read'))}>01 <span>Learn</span></button>
      <button aria-pressed={wiki.activeMode === 'quiz'} className={wiki.activeMode === 'quiz' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('quiz'))}>02 <span>Check understanding</span></button>
      <button aria-pressed={wiki.activeMode === 'practice'} className={wiki.activeMode === 'practice' ? 'learning-tab active' : 'learning-tab'} onClick={() => dispatch(setMode('practice'))}>03 <span>Practice</span></button>
    </div>
    <section className="lesson-main">
      {wiki.activeMode === 'read' && <Lesson topic={topic} language={codeLanguage} lessonHeading={lessonHeading} headingRef={stepHeadingRef} onQuiz={() => dispatch(setMode('quiz'))} copiedSection={copiedSection} onCopy={async (sectionHeading, code) => {
        clearCopyTimeouts();
        const requestId = ++copyRequestId.current;
        let copied = false;
        try {
          if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
          await navigator.clipboard.writeText(code);
          copied = true;
        } catch {
          if (!mounted.current || requestId !== copyRequestId.current) return;
          setCopiedSection(`failed:${sectionHeading}`);
          setCopyMessage("Couldn't copy. Select the code and copy it manually.");
        }
        if (!mounted.current || requestId !== copyRequestId.current) return;
        if (copied) {
          setCopiedSection(sectionHeading);
          setCopyMessage('Code copied');
        }
        copyTimeouts.current.push(window.setTimeout(() => {
          if (requestId !== copyRequestId.current) return;
          setCopiedSection((current) => current === sectionHeading || current === `failed:${sectionHeading}` ? null : current);
          setCopyMessage('');
          copyTimeouts.current = [];
        }, 2000));
      }} />}
      {wiki.activeMode === 'quiz' && <Quiz key={topic.slug} questions={questions} language={codeLanguage} technology={languageLabel} headingRef={stepHeadingRef} index={wiki.quizIndex} selectedOption={wiki.selectedOption} quizSubmitted={wiki.quizSubmitted} results={wiki.quizResults} />}
      {wiki.activeMode === 'practice' && <Practice exercise={topic.exercise} codeLanguage={codeLanguage} fileName={context?.practiceFileName ?? (swift ? 'routes.swift' : fileName)} language={context?.language ?? (swift ? 'Swift' : 'C#')} headingRef={stepHeadingRef} />}
      {copyMessage && <span className="sr-only" role="status">{copyMessage}</span>}
    </section>
  </StudyFrame>;
}

function Lesson({ topic, language, lessonHeading, onQuiz, headingRef, copiedSection, onCopy }: { topic: WikiTopic; language: string; lessonHeading: string; onQuiz: () => void; headingRef: RefObject<HTMLHeadingElement | null>; copiedSection: string | null; onCopy: (sectionHeading: string, code: string) => Promise<void> }) {
  return <article className="lesson-article"><p className="eyebrow">THE CONCEPT</p><h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>{lessonHeading}</h2>{topic.sections.map((section) => <section className="lesson-section" key={section.heading}><h3>{section.heading}</h3><p><InlineCodeText text={section.body} /></p>{section.code && <div className="lesson-code"><CodeBlock code={section.code} language={section.copyable === false ? 'plain' : language} label={`${section.heading} code example`} />{section.copyable !== false && <button className="secondary-button copy-code" aria-label={`Copy code: ${section.heading}`} onClick={() => onCopy(section.heading, section.code!)}>{copiedSection === section.heading ? 'Copied' : copiedSection === `failed:${section.heading}` ? 'Copy failed' : 'Copy code'}</button>}</div>}</section>)}<button className="primary-button" onClick={onQuiz}>Check what you’ve learned <span aria-hidden="true">→</span></button></article>;
}

function Quiz({ questions, language, technology, headingRef, index, selectedOption, quizSubmitted, results }: { questions: QuizQuestion[]; language: string; technology: string; headingRef: RefObject<HTMLHeadingElement | null>; index: number; selectedOption: string | null; quizSubmitted: boolean; results: boolean[] }) {
  const dispatch = useAppDispatch();
  const feedbackRef = useRef<HTMLDivElement>(null);
  const [reviewing, setReviewing] = useState(false);
  useEffect(() => {
    if (quizSubmitted) feedbackRef.current?.focus();
  }, [quizSubmitted, index]);
  useEffect(() => {
    if (!quizSubmitted) headingRef.current?.focus();
  }, [index, quizSubmitted, headingRef]);
  if (index >= questions.length) {
    const correct = results.filter(Boolean).length;
    return <section className="quiz-panel"><p className="eyebrow">KNOWLEDGE CHECK COMPLETE</p><h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>Quiz summary</h2><p>You answered {correct} of {questions.length} correctly.</p>{reviewing && <ol className="quiz-review">{questions.map((question, questionIndex) => <li key={questionIndex}><h3>{question.prompt}</h3><p>{results[questionIndex] ? 'Correct' : 'Review this idea'} — {question.explanation}</p></li>)}</ol>}<button className="primary-button" onClick={() => dispatch(setMode('practice'))}>Continue to practice <span aria-hidden="true">→</span></button>{!reviewing && <button className="secondary-button" onClick={() => setReviewing(true)}>Review answers</button>}</section>;
  }
  const question = questions[index];
  const correct = selectedOption === question.correctOptionId;
  const nextQuestion = () => dispatch(advanceQuiz());
  const finishQuestion = () => dispatch(advanceQuiz());
  const chosenOption = question.options.find((option) => option.id === selectedOption);
  const correctOption = question.options.find((option) => option.id === question.correctOptionId);
  return <section className="quiz-panel">
    <div className="quiz-meta"><span className="eyebrow">KNOWLEDGE CHECK</span><span>QUESTION {index + 1} OF {questions.length}</span></div>
    <p className="quiz-context">Based on this <InlineCodeText text={technology} /> startup example</p>
    <h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}><InlineCodeText text={question.prompt} /></h2>
    {/* The shell guide's questions describe a situation in words, so they aren't code to color. */}
    {question.context && (language === 'bash'
      ? <pre className="code-sample" tabIndex={0} role="region" aria-label="Question code example"><code><InlineCodeText text={question.context} /></code></pre>
      : <CodeBlock code={question.context} language={language} label="Question code example" />)}
    <div className="answer-list" role="group" aria-label="Answer choices">
      {question.options.map((option) => {
        const chosen = selectedOption === option.id;
        const resultClass = quizSubmitted && option.id === question.correctOptionId ? ' correct' : quizSubmitted && chosen ? ' incorrect' : '';
        return <button type="button" aria-pressed={chosen} disabled={quizSubmitted} className={`answer-option${chosen ? ' chosen' : ''}${resultClass}`} key={option.id} onClick={() => dispatch(selectOption(option.id))} onKeyDown={(event) => {
          if (!quizSubmitted && (event.key === ' ' || event.key === 'Enter')) {
            event.preventDefault();
            dispatch(selectOption(option.id));
          }
        }}>
          <span className="answer-key">{option.id.toUpperCase()}</span><span><InlineCodeText text={option.text} /></span>
        </button>;
      })}
    </div>
    {quizSubmitted && <div className={correct ? 'feedback correct-feedback' : 'feedback'} role="status" tabIndex={-1} ref={feedbackRef}>
      <strong>{correct ? 'That’s right.' : 'Not quite yet.'}</strong>
      <p><InlineCodeText text={chosenOption?.explanation ?? question.explanation} /></p>
      {!correct && correctOption && <><p><strong>Correct answer: <InlineCodeText text={correctOption.text} />.</strong></p><p><InlineCodeText text={correctOption.explanation ?? question.explanation} /></p></>}
    </div>}
    {!quizSubmitted ? <button className="primary-button" disabled={!selectedOption} onClick={() => dispatch(recordQuizResult(correct))}>Check answer <span aria-hidden="true">→</span></button> : index < questions.length - 1 ? <button className="primary-button" onClick={nextQuestion}>Next question <span aria-hidden="true">→</span></button> : <button className="primary-button" onClick={finishQuestion}>View quiz summary <span aria-hidden="true">→</span></button>}
  </section>;
}

function Practice({ exercise, codeLanguage, fileName, language, headingRef }: { exercise: PracticeExercise; codeLanguage: string; fileName: string; language: string; headingRef: RefObject<HTMLHeadingElement | null> }) {
  const dispatch = useAppDispatch();
  const { hintVisible, reflectionText, reflectionComplete } = useAppSelector((state) => state.wiki);
  const [reflectionError, setReflectionError] = useState(false);
  const reflectionRef = useRef<HTMLTextAreaElement>(null);
  const feedbackRef = useRef<HTMLParagraphElement>(null);
  const previouslyComplete = useRef(reflectionComplete);
  useEffect(() => {
    if (reflectionComplete && !previouslyComplete.current) feedbackRef.current?.focus();
    previouslyComplete.current = reflectionComplete;
  }, [reflectionComplete]);
  useEffect(() => {
    if (reflectionError) reflectionRef.current?.focus();
  }, [reflectionError]);
  const saveReflection = () => {
    if (!reflectionText.trim()) {
      setReflectionError(true);
      return;
    }
    setReflectionError(false);
    dispatch(completeReflection());
  };
  return <section className="practice-panel">
    <p className="eyebrow">GUIDED BUILD SESSION</p>
    <h2 className="learning-step-heading" ref={headingRef} tabIndex={-1}>{exercise.title}</h2>
    <div className="task-prompt"><span className="task-label">YOUR TASK</span><p><InlineCodeText text={exercise.prompt} /></p></div>
    <div className="editor-heading"><span>{fileName}</span><span>{language} · starter example</span></div>
    <CodeBlock code={exercise.starterCode} language={codeLanguage} label={`${fileName} starter code`} className="editor-sample" />
    {hintVisible && <div className="hint-box" role="status"><strong>Hint</strong><p><InlineCodeText text={exercise.hint} /></p></div>}
    <div className="reflection-field">
      <label htmlFor="topic-reflection">{exercise.reflection}</label>
      <textarea id="topic-reflection" ref={reflectionRef} rows={3} value={reflectionText} onChange={(event) => { dispatch(updateReflection(event.target.value)); if (event.target.value.trim()) setReflectionError(false); }} aria-describedby={reflectionError ? 'reflection-session-note reflection-error' : 'reflection-session-note'} aria-invalid={reflectionError} />
      <p id="reflection-session-note" className="field-hint">Your response stays with this topic for the current session.</p>
      {reflectionError && <p id="reflection-error" className="inline-error" role="alert">Write a short answer before saving.</p>}
    </div>
    <div className="practice-actions">
      <button className="secondary-button" type="button" onClick={() => dispatch(revealHint())}>{hintVisible ? 'Hint shown' : 'Show me a hint'}</button>
      <button className="primary-button" type="button" onClick={saveReflection}>{reflectionComplete ? 'Reflection saved ✓' : 'Save reflection'} <span aria-hidden="true">→</span></button>
    </div>
    {reflectionComplete && <div className="feedback correct-feedback">
      <p ref={feedbackRef} role="status" tabIndex={-1}>Reflection saved. Compare your work with this self-check list.</p>
      {exercise.answerKeyItems?.length ? <ul>{exercise.answerKeyItems.map((item) => <li key={item}><InlineCodeText text={item} /></li>)}</ul> : exercise.answerKey && <p><InlineCodeText text={`Self-check: ${exercise.answerKey}`} /></p>}
    </div>}
  </section>;
}
