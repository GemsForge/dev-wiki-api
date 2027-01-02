import { afterEach, describe, expect, it, vi } from 'vitest';
import apiProject from '../../../../../services/api/DevWiki.Api.csproj?raw';
import { checkApi, compareApiVersion, requiredApiVersion } from './apiVersion';

const answer = (body: string, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })));

afterEach(() => vi.unstubAllGlobals());

describe('comparing versions (#61)', () => {
  it.each([
    ['1.2.0', '1.2', 'ok'],
    ['1.3.0', '1.2', 'ok'],
    ['1.10.0', '1.9', 'ok'],
    ['1.1.9', '1.2', 'api-too-old'],
    ['1.9.0', '2.0', 'api-too-old'],
    ['2.0.0', '1.2', 'app-too-old'],
    ['unknown', '1.2', 'api-too-old'],
  ])('an API on %s with an app that needs %s is %s', (api, required, kind) => {
    expect(compareApiVersion(api, required).kind).toBe(kind);
  });

  it('works with the API in this repository', () => {
    const version = /<Version>([^<]+)<\/Version>/.exec(apiProject)![1];
    expect(compareApiVersion(version, requiredApiVersion)).toEqual({ kind: 'ok' });
  });
});

describe('asking the API (#61)', () => {
  it('reads the version from the health endpoint', async () => {
    answer('{"status":"ok","version":"99.0.0","commit":"abc"}');
    expect(await checkApi()).toEqual({ kind: 'app-too-old', apiVersion: '99.0.0' });
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toMatch(/\/api\/health$/);
  });

  it('counts an API that sends no version as 1.0', async () => {
    answer('{"status":"ok","service":"dev-wiki-api"}');
    expect(await checkApi()).toEqual(compareApiVersion('1.0'));
  });

  it.each([
    ['the proxy cannot reach the API', 'The local DevWiki API is unavailable.', 502],
    ['an HTML page comes back', '<!doctype html><title>Sign in</title>', 200],
    ['the API says it is unhealthy', '{"status":"down"}', 200],
    ['the body is empty JSON', 'null', 200],
  ])('is offline when %s', async (_, body, status) => {
    answer(body, status);
    expect(await checkApi()).toEqual({ kind: 'offline' });
  });

  it('is offline when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    expect(await checkApi()).toEqual({ kind: 'offline' });
  });
});
