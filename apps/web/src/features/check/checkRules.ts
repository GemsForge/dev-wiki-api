import type { ProjectMapPart, ProjectMapSummary } from '../stack/types';
import type { ConceptCheck, MatchCheck, PlaceItCheck } from '../wiki/types';
import { placed, type CheckProgress } from './checkSlice';

export interface Feedback {
  tone: 'quiet' | 'right' | 'wrong';
  title: string;
  text: string;
}

/**
 * The order checks come in: every other part, then the ones between. Going along the map part by part would
 * give the answers away, because a part's checks are usually answered with that part.
 */
export function mixChecks<T>(checksByPart: T[][]): T[] {
  return [...checksByPart.filter((_, index) => index % 2 === 0), ...checksByPart.filter((_, index) => index % 2 === 1)].flat();
}

/** A match check can use the map when every job names a part on it. Older content is answered from a list. */
export const isOnMap = (check: MatchCheck, map: ProjectMapSummary) =>
  check.jobs.every((job) => map.parts.some((part) => part.id === job.partId));

export const isDone = (check: ConceptCheck, { correct }: CheckProgress) =>
  check.type === 'match' ? check.items.every((item) => correct[item.id]) : placed in correct;

/** The next check after this one that isn't done, going round, or null when the others all are. */
export function nextCheck<T extends ConceptCheck>(checks: T[], current: T, progressOf: (id: string) => CheckProgress): T | null {
  const at = checks.indexOf(current);
  return [...checks.slice(at + 1), ...checks.slice(0, at)].find((check) => !isDone(check, progressOf(check.id))) ?? null;
}

export const placeItIsCorrect = (check: PlaceItCheck, partId: string) =>
  check.options.some((option) => option.partId === partId && option.isCorrect);

/** Whether a part (on the map) or a job (on the list) is right for a file. */
export function matchIsCorrect(check: MatchCheck, itemId: string, choice: string, onMap: boolean) {
  const jobId = check.answers.find((answer) => answer.itemId === itemId)?.jobId;
  const job = check.jobs.find((item) => item.id === jobId);
  return job !== undefined && choice === (onMap ? job.partId : job.id);
}

/** What the learner reads about their latest answer. A wrong one is explained without naming the right part. */
export function placeItFeedback(check: PlaceItCheck, { last }: CheckProgress, parts: ProjectMapPart[]): Feedback {
  if (!last) return { tone: 'quiet', title: 'Your turn', text: 'Every part on the map is a possible answer.' };
  const part = parts.find((item) => item.id === last.choice);
  // The API explains the likely mix-ups. For any other part, what happens there says why it isn't the answer.
  const why = check.options.find((option) => option.partId === last.choice)?.explanation ?? part?.summary ?? '';
  return last.correct
    ? { tone: 'right', title: `Correct: ${part?.name}`, text: why }
    : { tone: 'wrong', title: `Not at ${part?.name}`, text: why };
}

export function matchFeedback(check: MatchCheck, progress: CheckProgress, parts: ProjectMapPart[], onMap: boolean): Feedback {
  const { itemId, last, correct } = progress;
  const target = onMap ? 'part' : 'job';
  const fileName = (id: string | null) => check.items.find((item) => item.id === id)?.fileName ?? '';
  if (!last) {
    return itemId
      ? { tone: 'quiet', title: fileName(itemId), text: onMap ? 'Now pick its part on the map.' : 'Now pick the job it does.' }
      : { tone: 'quiet', title: 'Your turn', text: `Pick a file, then its ${target}. A ${target} can have more than one file.` };
  }
  if (!last.itemId) return { tone: 'quiet', title: 'Pick a file first', text: `Then choose its ${target}.` };
  const part = parts.find((item) => item.id === last.choice);
  const job = check.jobs.find((item) => (onMap ? item.partId : item.id) === last.choice);
  if (last.correct) {
    const left = check.items.length - Object.keys(correct).length;
    const title = left === 0 ? 'All matched' : onMap ? `Correct: ${part?.name}` : 'Correct';
    return { tone: 'right', title, text: check.answers.find((answer) => answer.itemId === last.itemId)?.explanation ?? '' };
  }
  const file = fileName(last.itemId);
  return onMap
    ? { tone: 'wrong', title: `Not at ${part?.name}`, text: `${part?.summary} ${file} does a different job.` }
    : { tone: 'wrong', title: 'Not that job', text: `${file} does something else than this: “${job?.description}”.` };
}
