import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { StudyFrame } from '../frame/StudyFrame';
import { readGuestProgress } from '../progress/guestProgress';
import { closeAccount } from '../wiki/wikiSlice';
import { postAccount, type Credentials } from './accountApi';
import { fetchSession } from './accountSlice';
import { MoveGuestProgress } from './MoveGuestProgress';

const guestCardCount = () => Object.keys(readGuestProgress()).length;

type FormMode = 'signIn' | 'create';

const signInSchema = z.object({
  email: z.string().trim().min(1, 'Enter your email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

// The same limits as services/api/Accounts/AccountEndpoints.cs, which has the last word.
const createSchema = z.object({
  email: z.string().trim().pipe(z.email('Enter an email address, like name@example.com.')),
  password: z.string().min(12, 'Use at least 12 characters.').max(128, 'Use 128 characters or fewer.'),
});

const copy = {
  signIn: { title: 'Sign in', lede: 'Use the email and password you signed up with.', submit: 'Sign in', busy: 'Signing in…', action: 'login' },
  create: { title: 'Create an account', lede: 'All you need is an email address and a password.', submit: 'Create account', busy: 'Creating account…', action: 'register' },
} as const;

/** The form for both modes. Its `key` is the mode, so switching starts with fresh errors and an empty password. */
function AccountForm({ mode, email, onEmailChange }: { mode: FormMode; email: string; onEmailChange: (email: string) => void }) {
  const dispatch = useAppDispatch();
  const [passwordShown, setPasswordShown] = useState(false);
  const { submit, busy, action } = copy[mode];
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<Credentials>({
    resolver: zodResolver(mode === 'create' ? createSchema : signInSchema),
    defaultValues: { email, password: '' },
  });

  async function send(credentials: Credentials) {
    const problem = await postAccount(action, credentials);
    if (problem) {
      setError(problem.field ?? 'root', { message: problem.message }, { shouldFocus: true });
      return;
    }
    await dispatch(fetchSession());
    // Stay when there is progress to move: the account screen now offers it (#58).
    if (guestCardCount() === 0) dispatch(closeAccount());
  }

  return (
    <form className="account-form" noValidate onSubmit={(event) => { if (isSubmitting) event.preventDefault(); else void handleSubmit(send)(event); }}>
      <div className="account-field">
        <label htmlFor="account-email">Email</label>
        <input id="account-email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false}
          aria-invalid={!!errors.email} aria-describedby={errors.email ? 'account-email-error' : undefined}
          {...register('email', { onChange: (event) => onEmailChange(event.target.value) })} />
        {errors.email && <p className="inline-error" id="account-email-error" role="alert">{errors.email.message}</p>}
      </div>
      <div className="account-field">
        <label htmlFor="account-password">Password</label>
        {mode === 'create' && <p className="account-hint" id="account-password-hint">At least 12 characters. A few unrelated words work well.</p>}
        <input id="account-password" type={passwordShown ? 'text' : 'password'} autoComplete={mode === 'create' ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false}
          aria-invalid={!!errors.password}
          aria-describedby={[mode === 'create' && 'account-password-hint', errors.password && 'account-password-error'].filter(Boolean).join(' ') || undefined}
          {...register('password')} />
        {errors.password && <p className="inline-error" id="account-password-error" role="alert">{errors.password.message}</p>}
        <label className="account-check"><input type="checkbox" checked={passwordShown} onChange={(event) => setPasswordShown(event.target.checked)} /> Show password</label>
      </div>
      {errors.root && <p className="inline-error" role="alert">{errors.root.message}</p>}
      <button className="primary-button" type="submit" aria-disabled={isSubmitting}>{isSubmitting ? busy : submit}</button>
    </form>
  );
}

/** Sign in, create an account, or sign out (#56). Everything else in Dev Wiki works without an account. */
export function AccountView() {
  const dispatch = useAppDispatch();
  const { status, email } = useAppSelector((state) => state.account);
  const [mode, setMode] = useState<FormMode>('signIn');
  const [typedEmail, setTypedEmail] = useState('');
  const [signedOut, setSignedOut] = useState(false);
  const [moved, setMoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const title = status === 'signedIn' ? 'Your account' : status === 'unavailable' ? 'Sign-in isn’t available' : copy[mode].title;
  const previousTitle = useRef(title);
  const guestCards = status === 'signedIn' ? guestCardCount() : 0;

  function focusHeading() {
    if (!headingRef.current) return;
    headingRef.current.tabIndex = -1;
    headingRef.current.focus();
  }

  // The page changes in place, so a new heading takes focus, as it does for a new screen (App.tsx).
  useEffect(() => {
    if (previousTitle.current === title) return;
    previousTitle.current = title;
    focusHeading();
  }, [title]);

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setError('');
    const problem = await postAccount('logout');
    if (problem) setError(problem.message);
    else {
      setMode('signIn');
      setSignedOut(true);
      setMoved(false);
      await dispatch(fetchSession());
    }
    setBusy(false);
  }

  async function tryAgain() {
    if (busy) return;
    setBusy(true);
    await dispatch(fetchSession());
    setBusy(false);
  }

  return (
    <StudyFrame label="Account" railLabel="About accounts" rail={
      <section className="continue-panel" aria-labelledby="account-about-title">
        <h2 id="account-about-title">{status === 'signedIn' ? 'Good to know' : 'You don’t need an account'}</h2>
        {status !== 'signedIn' && <p>The map, decks and checks all work without one.</p>}
        <p>{status === 'signedIn' ? 'Your card ratings are kept in your account, so they’re there on any device.' : 'Without one, your card ratings stay in this browser. After you sign in, you can move them into your account.'}</p>
        <p>Dev Wiki can’t reset a forgotten password yet, so keep yours in a password manager.</p>
      </section>
    }>
      <div className="account-panel">
        <div className="page-heading-row"><div>
          <h1 ref={headingRef}>{title}</h1>
          <p className="page-lede">{status === 'signedIn' ? <>You’re signed in as <strong className="account-email">{email}</strong>.</>
            : status === 'unavailable' ? 'Dev Wiki couldn’t reach its accounts. You can keep studying without one.'
              : copy[mode].lede}</p>
        </div></div>
        <p className="account-status" role="status">{signedOut && status === 'guest' ? 'You’re signed out.' : moved && status === 'signedIn' ? 'Your progress is in your account now.' : ''}</p>
        {guestCards > 0 && email && <MoveGuestProgress email={email} count={guestCards} onMoved={() => { setMoved(true); focusHeading(); }} />}
        {status === 'signedIn' && <button className="secondary-button" type="button" aria-disabled={busy} onClick={signOut}>{busy ? 'Signing out…' : 'Sign out'}</button>}
        {status === 'unavailable' && <button className="primary-button" type="button" aria-disabled={busy} onClick={tryAgain}>{busy ? 'Checking…' : 'Try again'}</button>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        {status === 'guest' && <>
          <AccountForm key={mode} mode={mode} email={typedEmail} onEmailChange={setTypedEmail} />
          <p className="account-switch">{mode === 'signIn' ? 'New to Dev Wiki?' : 'Already have an account?'}{' '}
            <button className="text-button" type="button" onClick={() => { setSignedOut(false); setMode(mode === 'signIn' ? 'create' : 'signIn'); }}>{mode === 'signIn' ? 'Create an account' : 'Sign in'}</button></p>
        </>}
        <button className="text-button" type="button" onClick={() => dispatch(closeAccount())}>{guestCards > 0 ? 'Not now, back to studying' : 'Back to studying'}</button>
      </div>
    </StudyFrame>
  );
}
