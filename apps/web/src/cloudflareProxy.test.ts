import { afterEach, describe, expect, it, vi } from 'vitest';
import { onRequest } from '../../../functions/api/[[path]]';

const environment = {
  API_TUNNEL_URL: 'https://api.example.test/',
  ACCESS_SERVICE_TOKEN_CLIENT_ID: 'test-client-id',
  ACCESS_SERVICE_TOKEN_CLIENT_SECRET: 'test-client-secret',
};

afterEach(() => vi.unstubAllGlobals());

describe('Cloudflare Pages API proxy', () => {
  it('forwards allowed API reads to the API route with the Access token and query string', async () => {
    const fetchMock = vi.fn(async () => new Response('{"ok":true}', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const request = new Request('https://devwiki.example.test/api/v1/topics?stack=csharp-dotnet', {
      headers: {
        accept: 'application/json',
        cookie: 'CF_Authorization=browser-session',
        authorization: 'Bearer browser-token',
        'cf-access-client-secret': 'attacker-value',
      },
    });
    const response = await onRequest({ request, env: environment });

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe('https://api.example.test/api/v1/topics?stack=csharp-dotnet');
    const headers = new Headers(init.headers);
    expect(headers.get('CF-Access-Client-Id')).toBe('test-client-id');
    expect(headers.get('CF-Access-Client-Secret')).toBe('test-client-secret');
    expect(headers.has('cookie')).toBe(false);
    expect(headers.has('authorization')).toBe(false);
    expect(response.headers.get('content-type')).toBe('application/json');
  });

  it('rejects writes, paths outside the API allowlist, and missing configuration', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const post = await onRequest({
      request: new Request('https://devwiki.example.test/api/v1/topics', { method: 'POST' }),
      env: environment,
    });
    const unknownPath = await onRequest({
      request: new Request('https://devwiki.example.test/api/admin'),
      env: environment,
    });
    const unconfigured = await onRequest({
      request: new Request('https://devwiki.example.test/api/v1/topics'),
      env: { ...environment, ACCESS_SERVICE_TOKEN_CLIENT_SECRET: '' },
    });

    expect(post.status).toBe(405);
    expect(unknownPath.status).toBe(404);
    expect(unconfigured.status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not turn an Access redirect into a browser redirect', async () => {
    const fetchMock = vi.fn(async () => new Response(null, {
      status: 302,
      headers: { location: 'https://login.cloudflareaccess.com/' },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await onRequest({
      request: new Request('https://devwiki.example.test/api/health'),
      env: environment,
    });

    expect(response.status).toBe(502);
    const [url] = fetchMock.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.toString()).toBe('https://api.example.test/health');
    expect(response.headers.has('location')).toBe(false);
  });

  describe('sign-in (#56)', () => {
    const site = 'https://devwiki.example.test';
    const post = (path: string, headers: Record<string, string> = {}, body = '{"email":"learner@example.test"}') =>
      new Request(`${site}/api/v1/${path}`, { method: 'POST', body, headers: { origin: site, 'content-type': 'application/json', ...headers } });
    const stubApi = (headers = new Headers()) => {
      const fetchMock = vi.fn(async (_url: URL, _init: RequestInit) => new Response(null, { status: 204, headers }));
      vi.stubGlobal('fetch', fetchMock);
      return fetchMock;
    };

    it('forwards the body, the token, the visitor address and only the API cookies', async () => {
      const fetchMock = stubApi();
      const response = await onRequest({
        request: post('account/login', {
          cookie: 'CF_Authorization=access-session; devwiki_session=abc=; devwiki_csrf=def; other=1',
          'X-DevWiki-CSRF': 'token', 'cf-connecting-ip': '192.0.2.1', 'X-DevWiki-Client-IP': '203.0.113.9',
        }),
        env: environment,
      });

      expect(response.status).toBe(204);
      const [url, init] = fetchMock.mock.calls[0];
      const headers = new Headers(init.headers);
      expect(url.toString()).toBe('https://api.example.test/api/v1/account/login');
      expect(init.method).toBe('POST');
      expect(new TextDecoder().decode(init.body as ArrayBuffer)).toBe('{"email":"learner@example.test"}');
      expect(headers.get('cookie')).toBe('devwiki_session=abc=; devwiki_csrf=def');
      expect(headers.get('X-DevWiki-CSRF')).toBe('token');
      expect(headers.get('X-DevWiki-Client-IP')).toBe('192.0.2.1');
    });

    it('passes back each API cookie and drops the Access one', async () => {
      const headers = new Headers();
      headers.append('set-cookie', 'devwiki_session=abc; path=/; secure; httponly');
      headers.append('set-cookie', 'CF_Authorization=service; path=/');
      headers.append('set-cookie', 'devwiki_csrf=def; path=/; secure; httponly');
      stubApi(headers);

      const response = await onRequest({ request: post('account/login'), env: environment });

      expect(response.headers.getSetCookie()).toEqual(['devwiki_session=abc; path=/; secure; httponly', 'devwiki_csrf=def; path=/; secure; httponly']);
    });

    it.each([
      ['another site', () => post('account/login', { origin: 'https://evil.example.test' }), 403],
      ['a request that names no site', () => new Request(`${site}/api/v1/account/login`, { method: 'POST', body: '{}' }), 403],
      ['an unknown account route', () => post('account/delete'), 405],
      ['a body that is too large', () => post('account/login', {}, 'x'.repeat(5000)), 413],
      ['progress that is too large', () => post('progress', {}, 'x'.repeat(65 * 1024)), 413],
      ['a content edit', () => post('concepts/entry-point'), 405],
      ['a PUT', () => new Request(`${site}/api/v1/account/login`, { method: 'PUT', body: '{}', headers: { origin: site } }), 405],
    ])('refuses %s', async (_, request, status) => {
      const fetchMock = stubApi();
      expect((await onRequest({ request: request(), env: environment })).status).toBe(status);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('forwards saved progress, which is larger than a sign-in (#52)', async () => {
      const fetchMock = stubApi();
      expect((await onRequest({ request: post('progress', {}, 'x'.repeat(50 * 1024)), env: environment })).status).toBe(204);
      expect(fetchMock.mock.calls[0][0].toString()).toBe('https://api.example.test/api/v1/progress');
    });
  });
});
