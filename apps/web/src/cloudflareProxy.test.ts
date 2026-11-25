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
});
