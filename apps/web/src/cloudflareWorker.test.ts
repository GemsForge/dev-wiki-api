import { afterEach, describe, expect, it, vi } from 'vitest';
import worker from '../../../worker/index';

const assets = { fetch: vi.fn(async () => new Response('<!doctype html><title>DevWiki</title>')) };
const environment = {
  ASSETS: assets,
  API_TUNNEL_URL: 'https://api.example.test',
  ACCESS_SERVICE_TOKEN_CLIENT_ID: 'test-client-id',
  ACCESS_SERVICE_TOKEN_CLIENT_SECRET: 'test-client-secret',
};

afterEach(() => {
  vi.unstubAllGlobals();
  assets.fetch.mockClear();
});

describe('Cloudflare Worker entry', () => {
  it('sends /api requests through the Access-token proxy, not static assets', async () => {
    const fetchMock = vi.fn(async () => new Response('{"status":"ok"}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await worker.fetch(new Request('https://dev-wiki.example.test/api/health'), environment);

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url] = fetchMock.mock.calls[0] as unknown as [URL];
    expect(url.toString()).toBe('https://api.example.test/health');
    expect(assets.fetch).not.toHaveBeenCalled();
  });

  it('serves every other path from the built web app', async () => {
    const response = await worker.fetch(new Request('https://dev-wiki.example.test/concepts/entry-point'), environment);

    expect(response.status).toBe(200);
    expect(assets.fetch).toHaveBeenCalledOnce();
  });

  it('does not treat paths that only start with "api" as API calls', async () => {
    await worker.fetch(new Request('https://dev-wiki.example.test/apiary'), environment);

    expect(assets.fetch).toHaveBeenCalledOnce();
  });
});
