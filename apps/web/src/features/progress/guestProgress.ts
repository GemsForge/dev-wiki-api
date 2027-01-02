import { mergeProgress, parseProgress, type CardProgressMap } from './reviewSchedule';

/** Where a guest's progress lives in the browser. It holds the same list the API takes, so #58 can post it as it is. */
export const guestProgressKey = 'devwiki.progress';

export function readGuestProgress(): CardProgressMap {
  try {
    return parseProgress(JSON.parse(localStorage.getItem(guestProgressKey) ?? 'null'));
  } catch {
    return {};
  }
}

/** Adds ratings to the guest's progress, keeping newer ones another tab wrote. Returns false when the browser refuses. */
export function saveGuestProgress(cards: CardProgressMap): boolean {
  try {
    localStorage.setItem(guestProgressKey, JSON.stringify({ cards: Object.values(mergeProgress(readGuestProgress(), cards)) }));
    return true;
  } catch {
    return false;
  }
}

/** Removes the guest's progress. Only for when the learner has moved it into an account (#58). */
export function clearGuestProgress() {
  try {
    localStorage.removeItem(guestProgressKey);
  } catch {
    // Nothing was stored either.
  }
}
