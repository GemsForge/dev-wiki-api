# Cloudflare test setup: hosted DevWiki UI, local API

> **Purpose**
> Let a reviewer open the DevWiki web interface from Cloudflare while the ASP.NET Core API and its seeded SQLite database stay on the developer's computer. This is an E2E and observation setup. It does not deploy the API or copy its database to Cloudflare.

> **Environment boundary**
> Use a separate Cloudflare Pages project named `dev-wiki-fit` as the fit environment. Its primary URL is `dev-wiki-fit.pages.dev`, protected by Cloudflare Access. The repository's master branch and eventual production site remain separate.

> **Recommended request path**
> Browser → Access-protected Cloudflare Pages site → same-origin Pages Function → Access-protected Tunnel → local .NET API → local SQLite file.

## Request flow

```mermaid
sequenceDiagram
    actor Reviewer
    participant Access as Access-protected Pages preview
    participant Pages as Cloudflare Pages static UI
    participant Fn as Pages Function /api/*
    participant Tunnel as Cloudflare Tunnel + Access
    participant API as Local ASP.NET Core API
    participant DB as Local SQLite (.data/dev-wiki.db)

    Reviewer->>Access: Open the Pages hostname and authenticate
    Access->>Pages: Allow the UI session
    Pages-->>Reviewer: HTML, CSS, JavaScript
    Reviewer->>Pages: Same-origin GET /api/v1/concepts
    Pages->>Fn: Route /api/* to the Function
    Fn->>Tunnel: HTTPS request with server-side Access service token
    Tunnel->>API: Forward through the outbound tunnel to localhost:5110
    API->>DB: Read the locally seeded content
    DB-->>API: Content
    API-->>Fn: JSON response
    Fn-->>Reviewer: Same-origin JSON response
```

> **Important security distinction**
> A Tunnel gives Cloudflare a path to your local service; it does **not** authenticate reviewers by itself. Protect the Pages fit preview with its preview Access policy, and protect the API Tunnel hostname with an Access service-token policy. The Pages Function keeps the service-token secret on Cloudflare's server side. Never put that token in `VITE_*` variables or browser code.

## Why the Pages Function is in the path

The browser calls `/api/...` on the same origin as the UI. The Pages Function adds the API service token and makes the request to the Tunnel. This avoids exposing a service token in JavaScript and avoids cross-origin browser CORS and Access-login redirects for API calls.

The API still has a configurable exact-origin CORS policy for direct local browser development. If you choose to call the Tunnel hostname directly from the browser instead, set `CORS_ALLOWED_ORIGINS` to the exact Pages origin and test the Access login flow from a real browser. Cross-origin preflight requests may fail when an Access login redirect is returned; use the same-origin proxy path above for the shared test setup.

## One-time setup

### 1. Connect a fit-only Pages project

Create a Cloudflare Pages Git-integrated project named `dev-wiki-fit`, connect only `GemsForge/dev-wiki-api`, and use `feat/34-cloudflare-local-api` as this fit project's production branch. The Pages project's `Production` environment is the fit environment; this does not deploy `master` or change the existing `gemsforge.com` route. Its primary URL is `dev-wiki-fit.pages.dev`.

Use these Pages build settings:

| Setting | Value |
| --- | --- |
| Root directory | `/` (repository root) |
| Build command | `npm ci && npm run build` |
| Build output directory | `apps/web/dist` |

Set the fit project's build variables:

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `22.12.0` |
| `VITE_API_URL` | `/api` |

`VITE_API_URL` is compiled into the bundle at build time. The local Vite default remains `http://localhost:5110`. Never put a secret in a Vite variable: every `VITE_*` value is public to anyone who can load the page.

Do not connect or deploy `master` in this fit project. Build the eventual production UI in its own Pages project after its API route is ready.

### 2. Put Access in front of the fit site

In Cloudflare Zero Trust, create a Self-hosted Access application for the exact hostname `dev-wiki-fit.pages.dev`. Add an allow policy for the reviewer identities approved for this fit run. Keep reviewer addresses in Cloudflare Access, not in repository files. Verify each allowed reviewer can sign in and an unapproved identity is denied.

If you enable branch previews for this fit-only project, also enable Pages preview Access. Preview Access does not protect the primary `dev-wiki-fit.pages.dev` URL. This setup does not add a custom domain; the eventual production Pages project and domain remain separate.

### 3. Create a named Tunnel for the local API

Install `cloudflared`, authenticate it to your Cloudflare account, create a named Tunnel, and map `devwiki-api.gemsforge.com` to the local service `http://localhost:5110`. Keep the Tunnel credential file under the user's Cloudflare configuration directory; do not put it in the repository.

The API listens on loopback by default. `cloudflared` runs on the same computer and connects to `localhost:5110`; do not bind the API to `0.0.0.0`, configure router port forwarding, or expose port 5110 directly. Start the Tunnel process on the same computer:

```sh
cloudflared tunnel run devwiki-api
```

The command assumes you have created a named tunnel called `devwiki-api` and configured its public hostname to forward to `http://localhost:5110`. Keep this process running during the test. Cloudflare Tunnel connects outbound from the machine, so the origin does not need an inbound router port.

### 4. Protect the API hostname and configure the fit Pages Function

Create a Self-hosted Access application for `devwiki-api.gemsforge.com`. Add a policy that allows the **service token** created for the Pages Function; do not add an `Everyone` allow rule. The Tunnel hostname is still internet-addressable, but Access rejects API requests without that service token.

In the `dev-wiki-fit` project's **Production** Function variables, set:

| Variable | Value / type |
| --- | --- |
| `API_TUNNEL_URL` | `https://devwiki-api.gemsforge.com` (origin only, no `/api` path) |
| `ACCESS_SERVICE_TOKEN_CLIENT_ID` | Access service token client ID (**secret**) |
| `ACCESS_SERVICE_TOKEN_CLIENT_SECRET` | Access service token secret (**secret**) |

Store the client ID and secret as encrypted Pages secrets, and grant the token only to the API Access application. Do not commit the values, paste them into a build variable, or add them to the frontend. Re-deploy the fit project after setting the Function variables; runtime variables are read when requests run.

These Production variables are scoped to the fit-only `dev-wiki-fit` project. Do not reuse the local Tunnel URL or service token in the separate future production Pages project.

## Run and verify a session

1. From the repository root, start the local API:

   ```sh
   dotnet run --project services/api/DevWiki.Api.csproj
   ```

   On first start, the API creates and seeds `services/api/.data/dev-wiki.db`. That file remains on the local machine; it is not uploaded by the Pages build.

2. In another terminal, start the named Tunnel:

   ```sh
   cloudflared tunnel run devwiki-api
   ```

3. Check the local service and the protected origin. From the API host, `curl http://localhost:5110/health` should return JSON with `"status":"ok"`. A direct unauthenticated request to the API Tunnel hostname should be rejected by Access.

4. Open `dev-wiki-fit.pages.dev` in a private browser session. Confirm each allowed reviewer authenticates, the home screen loads, and a content view loads through `/api/v1/...`. In browser developer tools, the API request should use the `dev-wiki-fit.pages.dev` hostname and should not contain either service-token header. Test with an unapproved identity too; it should not reach the preview. The eventual production URL is a separate project and remains unaffected.

5. If a Function request returns `502`, check that the local API and Tunnel processes are running and that the Pages service-token secrets match the API Access policy. A `503` from `/api/...` means the Function variables are missing.

> **Local data remains local.** The API uses the Development database at `services/api/.data/dev-wiki.db` unless `ConnectionStrings__WikiDatabase` is explicitly set. Starting the API initializes/seed content; do not point this test at a production database or commit the `.data` folder. Back up any local edits you care about before resetting that file.

## Direct cross-origin option for a single developer

For a quick, individual browser experiment, the Vite app can call an API URL directly:

```sh
VITE_API_URL=https://devwiki-api.example.com npm run build
```

Set the API host's environment variable to the exact UI origin, separated by semicolons if there is more than one:

```sh
CORS_ALLOWED_ORIGINS=https://devwiki.example.com
```

Restart the API after changing its environment. The default CORS origins are only `http://localhost:5173` and `http://localhost:5174`. Use exact origins including scheme and port; do not use `*` with a protected test application. The browser must already have a valid Access session for the API hostname. This option is more sensitive to browser preflight and Access authentication behavior, so the Pages Function proxy is the recommended shared E2E route.

## End the test

Stop the API and `cloudflared` processes with Ctrl+C. The UI may remain deployed, but API requests will fail while the local machine is offline. When the test is over, remove the Pages Function service token and/or Access policy if they are no longer needed. Revoke the service token in Zero Trust if you suspect it was exposed.

## Limits and cost

- This fit preview is not a durable API environment: the API and local SQLite file exist on the developer's machine, and the API is unavailable when that machine or Tunnel is stopped.
- The `dev-wiki-fit.pages.dev` hostname is the fit environment. Its exact-host Access policy does not apply to the separate future production project or custom domain.
- A Tunnel hostname is not an authorization control by itself. Access policies and a server-side service token are required for this shared configuration.
- The Pages Function is a thin authenticated proxy. The .NET API and its content/data contract still run locally.
- Cloudflare account plans and usage limits can change. Review the current Pages, Workers/Functions, Access, and Tunnel terms and pricing for the account before sharing broadly; no cost estimate is assumed here.
- Quick Tunnels (`trycloudflare.com`) are temporary development tools: their hostnames change, they have no uptime guarantee, and without `--allowed-mail` anyone who gets the URL can access the local service. They are not the recommended path for sharing a UI/API session.

## Official Cloudflare references

- [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/)
- [Cloudflare Pages Direct Upload and preview deployments with Wrangler](https://developers.cloudflare.com/pages/get-started/direct-upload/)
- [Cloudflare Pages preview deployments and their Access policy scope](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
- [Cloudflare Pages build configuration and environment variables](https://developers.cloudflare.com/pages/configuration/build-configuration/)
- [Protect a public hostname with Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)
- [Access service tokens](https://developers.cloudflare.com/cloudflare-one/identity/service-tokens/)
- [Quick Tunnel limits and email restrictions](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
