import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { guest, loadAccountProgress, retrySaving, type ProgressProblem } from './progressSlice';

const messages: Record<ProgressProblem, string> = {
  load: 'Your saved progress couldn’t be loaded.',
  save: 'Your last ratings aren’t saved yet.',
  browser: 'This browser isn’t letting Dev Wiki save your progress, so it lasts until you close the page.',
  signedOut: 'You were signed out, so your last rating wasn’t saved.',
};

/** Says when progress can't be saved or loaded, under the header on every screen (#52). */
export function ProgressNotice() {
  const dispatch = useAppDispatch();
  const { owner, problem } = useAppSelector((state) => state.progress);
  const canRetry = owner !== null && owner !== guest && (problem === 'load' || problem === 'save');
  return (
    <div role="status" className="progress-notice">{problem && <>
      <span>{messages[problem]}</span>
      {canRetry && <button type="button" className="text-button" onClick={() => { if (problem === 'load') dispatch(loadAccountProgress(owner)); else dispatch(retrySaving()); }}>Try again</button>}
    </>}</div>
  );
}
