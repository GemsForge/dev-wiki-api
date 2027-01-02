/** How well the learner knew a card, in the order the buttons show. */
export type CardRating = 'learning' | 'almost' | 'got';

export const ratingLabels: Record<CardRating, string> = { learning: 'Still learning', almost: 'Almost', got: 'Got it' };

/** One card's saved rating, in the shape the API and the browser both keep (#52). Times are ISO strings. */
export interface CardProgress {
  cardId: string;
  rating: CardRating;
  /** How many spaced reviews in a row ended in "Got it". */
  step: number;
  ratedAt: string;
  dueAt: string;
}

/** Progress by card ID. */
export type CardProgressMap = Record<string, CardProgress>;

/** Days until a card comes back after "Got it", longer each time it is still known. */
export const gotItDays = [3, 7, 14, 30];

/** The start of the day that many days on, so a card studied in the evening is ready the whole day it is due. */
function startOfDayIn(days: number, now: Date) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days).toISOString();
}

/**
 * Works out when a rated card comes back. This is the only place that does, for guests and accounts alike:
 * "Still learning" is due straight away, "Almost" tomorrow, and "Got it" after 3, 7, 14, then 30 days.
 */
export function schedule(cardId: string, rating: CardRating, previous: CardProgress | undefined, now: Date): CardProgress {
  const ratedAt = now.toISOString();
  const step = previous?.step ?? 0;
  if (rating === 'learning') return { cardId, rating, step: 0, ratedAt, dueAt: ratedAt };
  if (rating === 'almost') return { cardId, rating, step: Math.max(step - 1, 0), ratedAt, dueAt: startOfDayIn(1, now) };
  // Saying "Got it" again before the card is due proves nothing new, so it keeps its place.
  if (previous?.rating === 'got' && !isDue(previous, now)) return { ...previous, ratedAt };
  const next = Math.min(step + 1, gotItDays.length);
  return { cardId, rating, step: next, ratedAt, dueAt: startOfDayIn(gotItDays[next - 1], now) };
}

export function isDue(card: CardProgress, now: Date) {
  return Date.parse(card.dueAt) <= now.getTime();
}

/** "tomorrow" or "in 3 days", for the note after a rating. */
export function whenDue(card: CardProgress, now: Date) {
  const days = Math.round((Date.parse(card.dueAt) - Date.parse(startOfDayIn(0, now))) / 86_400_000);
  return days <= 1 ? 'tomorrow' : `in ${days} days`;
}

/** Joins two sets of ratings. Each card keeps its newest one, as in the API. */
export function mergeProgress(first: CardProgressMap, second: CardProgressMap): CardProgressMap {
  const merged = { ...first };
  for (const card of Object.values(second)) {
    const other = merged[card.cardId];
    if (!other || Date.parse(card.ratedAt) >= Date.parse(other.ratedAt)) merged[card.cardId] = card;
  }
  return merged;
}

/** Reads ratings from outside the app, leaving out anything that isn't one. */
export function parseProgress(value: unknown): CardProgressMap {
  const cards = (value as { cards?: unknown } | null)?.cards;
  if (!Array.isArray(cards)) return {};
  const valid = (cards as (Partial<CardProgress> | null)[]).filter((card): card is CardProgress =>
    typeof card?.cardId === 'string' && typeof card.rating === 'string' && card.rating in ratingLabels
    && Number.isInteger(card.step) && !Number.isNaN(Date.parse(card.ratedAt ?? '')) && !Number.isNaN(Date.parse(card.dueAt ?? '')));
  return Object.fromEntries(valid.map(({ cardId, rating, step, ratedAt, dueAt }) => [cardId, { cardId, rating, step, ratedAt, dueAt }]));
}
