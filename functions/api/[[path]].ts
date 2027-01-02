interface PagesEnvironment {
  API_TUNNEL_URL: string;
  ACCESS_SERVICE_TOKEN_CLIENT_ID: string;
  ACCESS_SERVICE_TOKEN_CLIENT_SECRET: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnvironment;
}

/** The API's own cookies (services/api/Accounts/AccountServices.cs). No other cookie crosses the proxy. */
const apiCookies = ['devwiki_session', 'devwiki_csrf'];

/** The only paths that accept a POST, and the most each may send: an email and password, or a learner's ratings. */
const changes = [
  { path: /^\/v1\/account\/(register|login|logout)$/, maximumBytes: 4 * 1024 },
  { path: /^\/v1\/progress$/, maximumBytes: 64 * 1024 },
];

const isApiCookie = (cookie: string) => apiCookies.includes(cookie.split('=', 1)[0].trim());

/**
 * Same-origin browser API path. This keeps Access service-token credentials
 * between Cloudflare and the tunnel; they are never sent to the browser.
 */
export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (!env.API_TUNNEL_URL || !env.ACCESS_SERVICE_TOKEN_CLIENT_ID || !env.ACCESS_SERVICE_TOKEN_CLIENT_SECRET) {
    return new Response('The DevWiki API proxy is not configured.', { status: 503 });
  }

  const incoming = new URL(request.url);
  const suffix = incoming.pathname.slice('/api'.length);
  if (!suffix.startsWith('/v1/') && suffix !== '/health') {
    return new Response('Not found', { status: 404 });
  }

  const change = request.method === 'POST' ? changes.find(({ path }) => path.test(suffix)) : undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD' && !change) {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD' },
    });
  }
  // Browsers always send Origin with a POST, so another site can't change anything for a visitor.
  if (change && request.headers.get('origin') !== incoming.origin) {
    return new Response('Requests from other sites are not allowed.', { status: 403 });
  }
  const body = change ? await request.arrayBuffer() : undefined;
  if (change && body && body.byteLength > change.maximumBytes) {
    return new Response('The request is too large.', { status: 413 });
  }

  const apiRoot = env.API_TUNNEL_URL.replace(/\/+$/, '');
  const apiPath = suffix === '/health' ? '/health' : `/api${suffix}`;
  const upstream = new URL(`${apiRoot}${apiPath}`);
  upstream.search = incoming.search;

  const headers = new Headers(request.headers);
  headers.delete('host');
  // The visitor's Cloudflare Access cookie stays here; the API only needs its own.
  const cookies = (headers.get('cookie') ?? '').split(';').filter(isApiCookie).map((cookie) => cookie.trim());
  headers.delete('cookie');
  if (cookies.length > 0) headers.set('cookie', cookies.join('; '));
  // The API counts sign-in attempts per visitor. CF-Connecting-IP can't tell it who that is: Cloudflare replaces
  // it with one fixed address on a request from a Worker to another zone. Always set, so a visitor can't choose it.
  headers.set('X-DevWiki-Client-IP', request.headers.get('cf-connecting-ip') ?? 'unknown');
  headers.delete('authorization');
  headers.delete('cf-access-client-id');
  headers.delete('cf-access-client-secret');
  headers.set('CF-Access-Client-Id', env.ACCESS_SERVICE_TOKEN_CLIENT_ID);
  headers.set('CF-Access-Client-Secret', env.ACCESS_SERVICE_TOKEN_CLIENT_SECRET);

  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body,
      redirect: 'manual',
    });
    // Do not relay an Access login redirect to the browser: it would look like
    // an HTML API response and could expose details from the protected origin.
    if (response.status >= 300 && response.status < 400) {
      return new Response('Cloudflare Access rejected the API proxy identity.', { status: 502 });
    }
    const responseHeaders = new Headers(response.headers);
    responseHeaders.delete('set-cookie');
    // Access sets its own cookie for the service token. Passed on, it would replace the visitor's Access sign-in.
    for (const cookie of response.headers.getSetCookie()) {
      if (isApiCookie(cookie)) responseHeaders.append('set-cookie', cookie);
    }
    return new Response(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch {
    return new Response('The local DevWiki API is unavailable.', { status: 502 });
  }
}
