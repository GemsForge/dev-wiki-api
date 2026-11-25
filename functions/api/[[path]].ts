interface PagesEnvironment {
  API_TUNNEL_URL: string;
  ACCESS_SERVICE_TOKEN_CLIENT_ID: string;
  ACCESS_SERVICE_TOKEN_CLIENT_SECRET: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnvironment;
}

/**
 * Same-origin browser API path. This keeps Access service-token credentials
 * between Cloudflare and the tunnel; they are never sent to the browser.
 */
export async function onRequest({ request, env }: PagesContext): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD' },
    });
  }

  if (!env.API_TUNNEL_URL || !env.ACCESS_SERVICE_TOKEN_CLIENT_ID || !env.ACCESS_SERVICE_TOKEN_CLIENT_SECRET) {
    return new Response('The DevWiki API proxy is not configured.', { status: 503 });
  }

  const incoming = new URL(request.url);
  const suffix = incoming.pathname.slice('/api'.length);
  if (!suffix.startsWith('/v1/') && suffix !== '/health') {
    return new Response('Not found', { status: 404 });
  }

  const apiRoot = env.API_TUNNEL_URL.replace(/\/+$/, '');
  const apiPath = suffix === '/health' ? '/health' : `/api${suffix}`;
  const upstream = new URL(`${apiRoot}${apiPath}`);
  upstream.search = incoming.search;

  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.delete('cookie');
  headers.delete('authorization');
  headers.delete('cf-access-client-id');
  headers.delete('cf-access-client-secret');
  headers.set('CF-Access-Client-Id', env.ACCESS_SERVICE_TOKEN_CLIENT_ID);
  headers.set('CF-Access-Client-Secret', env.ACCESS_SERVICE_TOKEN_CLIENT_SECRET);

  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      redirect: 'manual',
    });
    // Do not relay an Access login redirect to the browser: it would look like
    // an HTML API response and could expose details from the protected origin.
    if (response.status >= 300 && response.status < 400) {
      return new Response('Cloudflare Access rejected the API proxy identity.', { status: 502 });
    }
    return new Response(response.body, {
      status: response.status,
      headers: response.headers,
    });
  } catch {
    return new Response('The local DevWiki API is unavailable.', { status: 502 });
  }
}
