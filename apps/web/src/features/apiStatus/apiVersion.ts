import { apiBaseUrl } from '../wiki/contentSlice';

/**
 * The oldest API this web app works with, as major.minor. Raise it in the same change that starts using
 * something the API added (README, "API version").
 */
export const requiredApiVersion = '1.4';

/** An API from before the version check (#61) sends no version. It serves everything 1.0 promises. */
const unversionedApi = '1.0';

const timeoutMs = 10_000;

export type ApiStatus =
  | { kind: 'ok' }
  | { kind: 'offline' }
  | { kind: 'api-too-old' | 'app-too-old'; apiVersion: string };

function parse(version: string): [major: number, minor: number] | null {
  const match = /^(\d+)\.(\d+)/.exec(version);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/**
 * Compares the API's version with the one the app needs. A new major version breaks older apps; a new minor
 * version only adds to the API, so an API that is ahead by a minor version is fine.
 */
export function compareApiVersion(apiVersion: string, required = requiredApiVersion): ApiStatus {
  const api = parse(apiVersion);
  const needed = parse(required)!;
  if (!api) return { kind: 'api-too-old', apiVersion };
  if (api[0] > needed[0]) return { kind: 'app-too-old', apiVersion };
  if (api[0] < needed[0] || api[1] < needed[1]) return { kind: 'api-too-old', apiVersion };
  return { kind: 'ok' };
}

/** Asks the API for its version. Anything but a healthy JSON answer, including a proxy error page, is offline. */
export async function checkApi(): Promise<ApiStatus> {
  try {
    const response = await fetch(`${apiBaseUrl}/health`, { cache: 'no-store', signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return { kind: 'offline' };
    const health = (await response.json()) as { status?: unknown; version?: unknown } | null;
    if (health?.status !== 'ok') return { kind: 'offline' };
    return compareApiVersion(typeof health.version === 'string' ? health.version : unversionedApi);
  } catch {
    return { kind: 'offline' };
  }
}
