import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { fetchSession } from '../account/accountSlice';
import { readGuestProgress, saveGuestProgress } from './guestProgress';
import { guest, guestProgressSaved, loadAccountProgress, retrySaving, saveAccountProgress, showGuestProgress } from './progressSlice';

/**
 * Keeps progress where it belongs (#52): an account's on the API, a guest's in the browser. Signing in or out
 * switches between the two and never copies one into the other; moving a guest's progress is #58.
 */
export function useProgressSync() {
  const dispatch = useAppDispatch();
  const { status, email } = useAppSelector((state) => state.account);
  const { owner, unsaved, saving, problem } = useAppSelector((state) => state.progress);

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'signedIn' && email) dispatch(loadAccountProgress(email));
    else dispatch(showGuestProgress(readGuestProgress()));
  }, [dispatch, status, email]);

  useEffect(() => {
    if (owner === null || Object.keys(unsaved).length === 0) return;
    if (owner === guest) dispatch(guestProgressSaved(saveGuestProgress(unsaved)));
    // A failed save waits for the next rating, a retry or the connection, instead of trying over and over.
    else if (!saving && problem !== 'save' && problem !== 'signedOut') dispatch(saveAccountProgress(owner));
  }, [dispatch, owner, unsaved, saving, problem]);

  // Another tab signed out or switched accounts, so find out who is here now.
  useEffect(() => {
    if (problem === 'signedOut') dispatch(fetchSession());
  }, [dispatch, problem]);

  useEffect(() => {
    const retry = () => { dispatch(retrySaving()); };
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [dispatch]);
}
