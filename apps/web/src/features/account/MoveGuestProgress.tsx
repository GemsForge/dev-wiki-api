import { useState } from 'react';
import { useAppDispatch } from '../../app/hooks';
import { clearGuestProgress, readGuestProgress } from '../progress/guestProgress';
import { loadAccountProgress } from '../progress/progressSlice';
import { sendChange } from './accountApi';

interface MoveGuestProgressProps {
  /** The signed-in learner. Nothing is sent if another tab has signed in as someone else. */
  email: string;
  /** How many cards were rated in this browser without an account. */
  count: number;
  onMoved: () => void;
}

/**
 * Offers to move the ratings made in this browser into the learner's account (#58). It always asks, because on a
 * shared computer they can be someone else's. The browser's copy goes only once the account has saved it.
 */
export function MoveGuestProgress({ email, count, onMoved }: MoveGuestProgressProps) {
  const dispatch = useAppDispatch();
  const [moving, setMoving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function move() {
    if (moving) return;
    setMoving(true);
    setFailed(false);
    try {
      const response = await sendChange('/v1/progress', { cards: Object.values(readGuestProgress()) }, email);
      if (!response.ok) throw new Error('Progress could not be moved');
    } catch {
      setFailed(true);
      setMoving(false);
      return;
    }
    clearGuestProgress();
    void dispatch(loadAccountProgress(email));
    onMoved();
  }

  return (
    <section className="move-progress" aria-labelledby="move-progress-title">
      <h2 id="move-progress-title">Move your progress into your account?</h2>
      <p>{count === 1 ? '1 card was' : `${count} cards were`} rated in this browser without an account. If your account has a rating for the same card, the newer one stays.</p>
      {failed && <p className="inline-error" role="alert">Your progress couldn’t be moved. It’s still in this browser, so you can try again.</p>}
      <button className="primary-button" type="button" aria-disabled={moving} onClick={move}>{moving ? 'Moving…' : 'Move my progress'}</button>
    </section>
  );
}
