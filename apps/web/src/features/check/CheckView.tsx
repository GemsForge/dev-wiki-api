import { useEffect, useRef, type RefObject } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { fetchDeck } from '../map/mapSlice';
import { SystemSchematic, type AnswerMark } from '../map/SystemSchematic';
import { useLoadProjectMap, useProjectMap } from '../map/useProjectMap';
import { fetchStackGraph } from '../stack/stackGraphSlice';
import type { ProjectMapSummary } from '../stack/types';
import { fetchStacks } from '../wiki/contentSlice';
import { InlineCodeText } from '../wiki/InlineCodeText';
import type { ConceptCheck, MatchCheck, PlaceItCheck } from '../wiki/types';
import { isDone, isOnMap, matchFeedback, matchIsCorrect, mixChecks, nextCheck, placeItFeedback, placeItIsCorrect, type Feedback } from './checkRules';
import { answer, chooseItem, chooseKind, notStarted, openCheck, placed, startAgain, type CheckKind, type CheckProgress } from './checkSlice';

const kinds: { id: CheckKind; label: string; heading: string }[] = [
  { id: 'place-it', label: 'Place it', heading: 'Where does this belong?' },
  { id: 'match', label: 'Match files', heading: 'Match each file to its job' },
];

/** The Check screen: the map without its progress is the answer sheet, and the learner answers by picking a part (#51). */
export function CheckView() {
  const dispatch = useAppDispatch();
  const { kind, openId, progress } = useAppSelector((state) => state.check);
  const { graph, status: graphStatus } = useAppSelector((state) => state.stackGraph);
  const decks = useAppSelector((state) => state.map.decks);
  const stacksStatus = useAppSelector((state) => state.content.stacksStatus);
  const question = useRef<HTMLDivElement>(null);

  useLoadProjectMap();
  useEffect(() => {
    if (stacksStatus === 'idle') dispatch(fetchStacks());
  }, [dispatch, stacksStatus]);

  const { parts } = useProjectMap();
  const entries = parts.map((part) => decks[part.conceptId]);
  // Waits for every part, so the questions don't change places while the rest arrive.
  const loading = graph ? entries.some((entry) => !entry || entry.status === 'loading') : graphStatus !== 'failed';
  const failed = parts.filter((part) => decks[part.conceptId]?.status === 'failed');
  const all = mixChecks(entries.map((entry) => entry?.checks ?? []))
    .filter((check) => check.type === 'match' || check.projectType === graph?.map.projectType);
  const checks = all.filter((check) => check.type === kind);
  const check = checks.find((item) => item.id === openId[kind]) ?? checks[0];
  const progressOf = (id: string) => progress[id] ?? notStarted;
  const next = check && nextCheck<ConceptCheck>(checks, check, progressOf);
  const done = check && isDone(check, progressOf(check.id));

  /** The button that was pressed goes away, so the new question takes the focus and is read out. */
  function goTo(target: ConceptCheck) {
    dispatch(openCheck({ kind, checkId: target.id }));
    question.current?.focus();
  }

  function retry() {
    if (!graph) dispatch(fetchStackGraph());
    failed.forEach((part) => { dispatch(fetchDeck(part.conceptId)); });
  }

  return (
    <StudyFrame className="check-view" label="Check">
      <div className="check-board">
        <div className="check-heading">
          <h1>{kinds.find((item) => item.id === kind)!.heading}</h1>
          <p className="page-lede">The map you studied is now the answer sheet.</p>
        </div>
        {loading ? <p className="page-lede check-message" role="status">Getting your checks ready…</p>
          : !graph || (!all.length && failed.length > 0) ? <div className="api-notice check-message" role="alert"><span>The checks could not be loaded.</span><button type="button" className="text-button" onClick={retry}>Retry</button></div>
            : <>
              <section className="check-ask" aria-label="Question">
                <div className="check-kinds" role="group" aria-label="Kind of check">
                  {kinds.map((item) => <button key={item.id} type="button" aria-pressed={item.id === kind} onClick={() => dispatch(chooseKind(item.id))}>{item.label}</button>)}
                </div>
                {check
                  ? <div className="check-question" role="group" tabIndex={-1} ref={question} aria-labelledby="check-count" aria-describedby="check-prompt">
                    <h2 id="check-count">{kind === 'match' ? 'Set' : 'Question'} {checks.indexOf(check) + 1} of {checks.length}</h2>
                    {check.type === 'match' ? <Files check={check} progress={progressOf(check.id)} map={graph.map} /> : <p id="check-prompt" className="check-behavior"><InlineCodeText text={check.behavior} /></p>}
                  </div>
                  : <p className="check-none">There are no checks of this kind yet.</p>}
                {failed.length > 0 && <p className="check-none" role="alert">Some checks could not be loaded. <button type="button" className="text-button" onClick={retry}>Retry</button></p>}
              </section>
              {check?.type === 'place-it' && <PlaceIt key={check.id} check={check} progress={progressOf(check.id)} map={graph.map} />}
              {check?.type === 'match' && <Match key={check.id} check={check} progress={progressOf(check.id)} map={graph.map} />}
              {check && <div className="check-next">
                {next ? <button type="button" className={done ? 'primary-button' : 'secondary-button'} onClick={() => goTo(next)}>{done ? 'Next' : 'Skip this one'}</button>
                  : done && <>
                    <p>You have answered all of these.</p>
                    <button type="button" className="secondary-button" onClick={() => { dispatch(startAgain({ kind, checkIds: checks.map((item) => item.id) })); question.current?.focus(); }}>Start again</button>
                  </>}
              </div>}
            </>}
      </div>
    </StudyFrame>
  );
}

interface CheckProps<T extends ConceptCheck> {
  check: T;
  progress: CheckProgress;
  map: ProjectMapSummary;
}

/** Ask where a behavior belongs. After a correct answer, the other parts still explain why they aren't. */
function PlaceIt({ check, progress, map }: CheckProps<PlaceItCheck>) {
  const dispatch = useAppDispatch();
  const sheet = useRef<HTMLDivElement>(null);
  const marks: Record<string, AnswerMark> = {};
  if (progress.last && !progress.last.correct) marks[progress.last.choice] = 'wrong';
  if (progress.correct[placed]) marks[progress.correct[placed]] = 'right';

  return <>
    <div className="check-sheet" ref={sheet}>
      <SystemSchematic map={map} marks={marks} onSelect={(choice) => dispatch(answer({ checkId: check.id, choice, correct: placeItIsCorrect(check, choice) }))} />
    </div>
    <FeedbackBox feedback={placeItFeedback(check, progress, map.parts)} turn={progress.turn} sheet={sheet} />
  </>;
}

/** The files of a match check. The one in hand is pressed; a matched one shows its explanation again. */
function Files({ check, progress, map }: CheckProps<MatchCheck>) {
  const dispatch = useAppDispatch();
  const stacks = useAppSelector((state) => state.content.stacks);
  const onMap = isOnMap(check, map);
  const matchedTo = (choice: string) => onMap ? map.parts.find((part) => part.id === choice)?.name : 'its job';

  return <>
    <p id="check-prompt">{onMap ? 'Pick a file, then the part of the map that does its job.' : check.prompt}</p>
    <ul className="check-files" role="list">{check.items.map((item) => {
      const choice = progress.correct[item.id];
      return <li key={item.id}>
        <button type="button" className={choice ? 'check-file matched' : 'check-file'} aria-pressed={progress.itemId === item.id} onClick={() => dispatch(chooseItem({ checkId: check.id, itemId: item.id }))}>
          <b>{item.fileName}</b>
          <small>{choice ? `Matched to ${matchedTo(choice)}` : stacks.find((stack) => stack.key === item.stackKey)?.label ?? item.stackKey}</small>
          {item.snippet && <code>{item.snippet}</code>}
        </button>
      </li>;
    })}</ul>
  </>;
}

/** Match files to jobs: on the map when every job has a part, or on a plain list for older content. */
function Match({ check, progress, map }: CheckProps<MatchCheck>) {
  const dispatch = useAppDispatch();
  const sheet = useRef<HTMLDivElement>(null);
  const onMap = isOnMap(check, map);
  const marks: Record<string, AnswerMark> = {};
  const matched: Record<string, string[]> = {};
  for (const item of check.items) {
    const choice = progress.correct[item.id];
    if (!choice) continue;
    marks[choice] = 'right';
    (matched[choice] ??= []).push(item.fileName);
  }
  if (progress.last?.itemId && !progress.last.correct) marks[progress.last.choice] = 'wrong';

  const choose = (choice: string) => dispatch(answer({ checkId: check.id, choice, correct: progress.itemId !== null && matchIsCorrect(check, progress.itemId, choice, onMap) }));

  return <>
    <div className="check-sheet" ref={sheet}>
      {onMap ? <SystemSchematic map={map} marks={marks} matched={matched} onSelect={choose} />
        : <section className="check-jobs" aria-label="Jobs">
          <ul role="list">{check.jobs.map((job) => <li key={job.id}>
            <button type="button" className={marks[job.id] ? `check-job job-${marks[job.id]}` : 'check-job'} onClick={() => choose(job.id)}>
              <b>{job.description}</b>
              {matched[job.id] && <small>{matched[job.id].join(', ')}</small>}
            </button>
          </li>)}</ul>
        </section>}
    </div>
    <FeedbackBox feedback={matchFeedback(check, progress, map.parts, onMap)} turn={progress.turn} sheet={sheet} />
  </>;
}

/** Says how the latest answer went, and why. Each answer is announced, even the same one twice. */
function FeedbackBox({ feedback, turn, sheet }: { feedback: Feedback; turn: number; sheet: RefObject<HTMLDivElement | null> }) {
  const box = useRef<HTMLDivElement>(null);
  const firstTurn = useRef(turn);

  // On a phone the box sits below the map, so an answer brings it into view.
  useEffect(() => {
    if (turn !== firstTurn.current && sheet.current?.contains(document.activeElement)) box.current?.scrollIntoView?.({ block: 'nearest' });
  }, [turn, sheet]);

  return <div className={`check-feedback feedback-${feedback.tone}`} role="status" ref={box}>
    <div key={turn}><b>{feedback.title}</b><p><InlineCodeText text={feedback.text} /></p></div>
  </div>;
}
