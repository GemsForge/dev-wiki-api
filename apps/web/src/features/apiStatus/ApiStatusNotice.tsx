import { useEffect, useState } from 'react';
import { checkApi, requiredApiVersion, type ApiStatus } from './apiVersion';

function message(status: Exclude<ApiStatus, { kind: 'ok' }>) {
  switch (status.kind) {
    case 'offline':
      return { title: 'The Dev Wiki API is offline.', detail: 'Guides and cards may not load until it’s back.' };
    case 'api-too-old':
      return {
        title: 'The Dev Wiki API needs an update.',
        detail: `This app needs version ${requiredApiVersion} or newer, and the API is on ${status.apiVersion}. Some screens may not work.`,
      };
    case 'app-too-old':
      return {
        title: 'This app is older than the Dev Wiki API.',
        detail: `The API is on version ${status.apiVersion}, and this app works with ${requiredApiVersion.split('.')[0]}.x. Reload the page to get the latest app.`,
      };
  }
}

/**
 * Checks the API once when the app loads, and says so above the page when the API is offline or doesn't match
 * this app (#61). It shows nothing while all is well.
 */
export function ApiStatusNotice() {
  const [status, setStatus] = useState<ApiStatus>({ kind: 'ok' });
  const [checking, setChecking] = useState(false);
  const [checkedAgain, setCheckedAgain] = useState(false);

  useEffect(() => {
    let current = true;
    checkApi().then((result) => { if (current) setStatus(result); });
    return () => { current = false; };
  }, []);

  async function checkAgain() {
    if (checking) return;
    setChecking(true);
    const result = await checkApi();
    setChecking(false);
    setCheckedAgain(true);
    setStatus(result);
    if (result.kind === 'ok') {
      // The button is about to disappear, so keep the keyboard user's place on the page.
      const heading = document.querySelector<HTMLElement>('main h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus();
      }
    }
  }

  if (status.kind === 'ok') return null;
  const { title, detail } = message(status);
  return (
    <section className="api-status" aria-label="API status">
      <p role="alert"><strong>{title}</strong> {detail}</p>
      {status.kind === 'app-too-old'
        ? <button className="text-button" type="button" onClick={() => window.location.reload()}>Reload page</button>
        : <button className="text-button" type="button" aria-disabled={checking} onClick={checkAgain}>{checking ? 'Checking…' : 'Check again'}</button>}
      <span className="sr-only" role="status">{checking ? 'Checking the API.' : checkedAgain ? 'Checked again. The problem is still there.' : ''}</span>
    </section>
  );
}
