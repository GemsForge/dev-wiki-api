import { describe, expect, it } from 'vitest';
import { isDue, mergeProgress, parseProgress, schedule, whenDue, type CardRating } from './reviewSchedule';

const evening = new Date(2027, 0, 2, 20, 30);
const day = (date: number, hour = 9) => new Date(2027, 0, date, hour);
const midnight = (date: number) => new Date(2027, 0, date).toISOString();

describe('the review schedule (#52)', () => {
  it.each<[CardRating, string]>([
    ['learning', evening.toISOString()],
    ['almost', midnight(3)],
    ['got', midnight(5)],
  ])('brings a new card rated %s back at the right time', (rating, dueAt) => {
    expect(schedule('a', rating, undefined, evening)).toMatchObject({ rating, dueAt, ratedAt: evening.toISOString() });
  });

  it('waits longer after each spaced "Got it", up to 30 days', () => {
    let card = schedule('a', 'got', undefined, day(1));
    const waits: string[] = [];
    for (let review = 0; review < 5; review += 1) {
      const from = new Date(card.dueAt);
      card = schedule('a', 'got', card, from);
      waits.push(whenDue(card, from));
    }
    expect(waits).toEqual(['in 7 days', 'in 14 days', 'in 30 days', 'in 30 days', 'in 30 days']);
    expect(card.step).toBe(4);
  });

  it('does not count "Got it" again before the card is due', () => {
    const first = schedule('a', 'got', undefined, day(1));
    expect(schedule('a', 'got', first, day(2))).toEqual({ ...first, ratedAt: day(2).toISOString() });
  });

  it('starts over after "Still learning" and goes back one step after "Almost"', () => {
    const known = { cardId: 'a', rating: 'got' as const, step: 3, ratedAt: day(1).toISOString(), dueAt: day(2).toISOString() };
    expect(schedule('a', 'learning', known, day(3)).step).toBe(0);
    expect(schedule('a', 'almost', known, day(3)).step).toBe(2);
  });

  it('is due from the first minute of its day', () => {
    const card = schedule('a', 'almost', undefined, evening);
    expect(isDue(card, day(2, 23))).toBe(false);
    expect(isDue(card, day(3, 0))).toBe(true);
    expect(whenDue(card, evening)).toBe('tomorrow');
  });

  it('keeps the newest rating of each card when two sets meet', () => {
    const [old, recent] = [schedule('a', 'learning', undefined, day(1)), schedule('a', 'got', undefined, day(2))];
    const other = schedule('b', 'almost', undefined, day(1));
    expect(mergeProgress({ a: recent }, { a: old, b: other })).toEqual({ a: recent, b: other });
    expect(mergeProgress({ a: old }, { a: recent })).toEqual({ a: recent });
  });

  it('leaves out anything that is not a rating', () => {
    const card = schedule('a', 'got', undefined, day(1));
    expect(parseProgress({ cards: [card, null, { cardId: 'b' }, { ...card, cardId: 'c', rating: 'easy' }, { ...card, cardId: 'd', dueAt: 'soon' }] })).toEqual({ a: card });
    expect(parseProgress('nonsense')).toEqual({});
    expect(parseProgress(null)).toEqual({});
  });
});
