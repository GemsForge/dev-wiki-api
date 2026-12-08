import { onRequest } from '../functions/api/[[path]]';

/** Static-assets binding declared in wrangler.jsonc. */
interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnvironment {
  ASSETS: AssetsBinding;
  API_TUNNEL_URL: string;
  ACCESS_SERVICE_TOKEN_CLIENT_ID: string;
  ACCESS_SERVICE_TOKEN_CLIENT_SECRET: string;
}

/**
 * Production and staging Worker for the DevWiki web app.
 * `/api/*` goes through the same Access-token proxy the fit Pages project uses;
 * everything else is the built web app, served from static assets.
 */
export default {
  async fetch(request: Request, env: WorkerEnvironment): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return onRequest({ request, env });
    }
    return env.ASSETS.fetch(request);
  },
};
