import { apiBaseUrl } from '../wiki/contentSlice';

export interface Credentials { email: string; password: string }

interface Session { signedIn: boolean; email: string | null; csrfToken: string }

/** Why an account request failed, in words to show, and the field at fault when there is one. */
export interface AccountProblem { message: string; field?: 'email' | 'password' }

const unreachable = 'Dev Wiki couldn’t reach its accounts. Check your connection, then try again.';

/** Reads who is signed in. Throws when the API is offline or is from before accounts. */
export async function getSession(): Promise<Session> {
  const response = await fetch(`${apiBaseUrl}/v1/account/session`, { cache: 'no-store', credentials: 'include' });
  const session = response.ok ? (await response.json()) as Partial<Session> | null : null;
  if (typeof session?.csrfToken !== 'string') throw new Error('No account session');
  return { signedIn: session.signedIn === true, email: session.email ?? null, csrfToken: session.csrfToken };
}

/**
 * Sends a change as the current visitor. The anti-forgery token changes whenever someone signs in or out, in any
 * tab, so each request gets a fresh one. Pass the learner's email as `onlyAs` when the change belongs to them: if
 * another tab has signed in as someone else, nothing is sent. Throws then, and when the API can't be reached; check
 * `ok` for the rest.
 */
export async function sendChange(path: string, body?: unknown, onlyAs?: string): Promise<Response> {
  const { csrfToken, email } = await getSession();
  if (onlyAs !== undefined && email !== onlyAs) throw new Error('Someone else is signed in now');
  return fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'X-DevWiki-CSRF': csrfToken, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** Signs in, signs up or signs out. Returns what went wrong, or null. */
export async function postAccount(action: 'login' | 'register' | 'logout', credentials?: Credentials): Promise<AccountProblem | null> {
  try {
    const response = await sendChange(`/v1/account/${action}`, credentials);
    if (response.ok) return null;
    const problem = (await response.json()) as Partial<AccountProblem> | null;
    return typeof problem?.message === 'string' ? { message: problem.message, field: problem.field ?? undefined } : { message: unreachable };
  } catch {
    return { message: unreachable };
  }
}
