# Milestone: Remote testing and automated deploys

**Goal:** Run a private, always-reachable copy of devwiki so you and your testers can use it from anywhere, for $0, before the app is production ready. Deploys happen on merge without manual steps. Each step is documented as a learning guide.

**Status:** On GitHub as milestone 3, stories #60–#66 plus #34 (created 2026-11-25).

- **Today:** devwiki is live through a Cloudflare Tunnel from the user's Mac.
- **Decided 2026-11-25: keep MVP story #34's design.** The web app runs on Cloudflare Pages behind Access, and a Pages Function forwards `/api` through the Tunnel to the .NET API. This milestone builds on #34; it does not replace it.
- **Depends on:** #34 (MVP). Story 6 assumes the accounts work from milestone 2.

## Shape of the environment

```mermaid
flowchart LR
  tester[You, testers, or CI] -->|fit.domain| access[Cloudflare Access<br/>who may enter]
  access --> pages[Cloudflare Pages<br/>web app, always up]
  pages -->|/api| fn[Pages Function<br/>same-origin proxy]
  fn -->|service token| apiaccess[Access on API hostname<br/>only the proxy may call]
  apiaccess -->|outbound-only tunnel| cloudflared[cloudflared on API host]
  cloudflared --> api[ASP.NET Core API]
  api --> db[(SQLite file)]
  db -.->|continuous backup| r2[(R2 or Oracle Object Storage)]
```

- **Pages** serves the web app worldwide for free. It stays up when the API host is down, so the app can say "API offline" instead of showing a Cloudflare error. Every pull request gets its own preview address.
- **The Pages Function** forwards `/api` on the same address as the app, so sign-in cookies stay first-party and no CORS is needed in the browser.
- **The Tunnel** lets the API host publish without opening router ports: `cloudflared` dials out to Cloudflare.
- **Access** guards two doors. People must pass Access to open the app. Only the proxy, holding a service token, may call the API hostname.
- **Moving the API host** (Mac → Oracle) changes only where the Tunnel runs. Users notice nothing.

## Decisions

- **Architecture:** #34's Pages + Function proxy + Tunnel (2026-11-25).
- **API stays .NET (2026-12-08):** the API is ASP.NET Core and will not be rewritten for free hosting, so Workers + D1 is ruled out.
- **API host (updated 2026-12-08):** share Aura Logbook's existing Oracle Always Free FIT VM, `aura-fit`, as a second app ($0). Aura's `aura-fit` and `aura-prod` use both Always Free E2.1.Micro instances, so a dedicated DevWiki Micro VM is not free. Move DevWiki to an Ampere A1 VM in a follow-up story when Ashburn has capacity (none on 2026-12-07). See `../research/2026-11-Free-Hosting-Options.md`. The Mac stays the host until the move.
- **Host process (2026-12-08):** follow Aura Logbook's OCI FIT host setup (`GemsForge/aura-logbook-api`, `deploy/oci-fit/` and `docs/deployment/oci-fit-host.md`) so both apps share one process. Its scripts are parameterized (app name, user, port, binary, health path, directories) so one host can run more than one app and the scripts can become the shared GemsForge deploy templates.
- **Database:** SQLite file on the API host's disk; no separate database service.
- **Domain:** the user's existing Cloudflare domain.

## Open decisions

1. Backup tool and target: Litestream to Cloudflare R2, or Oracle Object Storage.

## Stories

### 1. Finish the fit site (#34)

Delivered by #34: the web app on Pages, Access on the fit hostname, and the Pages Function proxy to the local API through the Tunnel.

### 2. Make the proxy safe for sign-in (#60)

As a developer, I want sign-in, cookies, and rate limiting to work correctly through the Pages Function proxy.

Acceptance criteria:
- The proxy passes `Set-Cookie` and cookie headers through unchanged; cookies are `HttpOnly`, `Secure`, `SameSite=Lax`, scoped to the fit hostname.
- The API trusts forwarded headers only from the proxy, and anti-forgery and origin checks accept the fit hostname.
- Rate limiting keys on the visitor's real IP from `CF-Connecting-IP`, not the proxy's address.
- The API hostname rejects any request without the proxy's Access service token.
- Tests cover sign-in, sign-out, and a blocked direct API call.

### 3. Keep the web app and API in step (#61)

As a developer, I want to know when the deployed web app and API don't match, since they deploy separately.

Acceptance criteria:
- A health endpoint returns status, API version, and commit SHA.
- The web app checks the API version on load and shows a clear message when the API is offline or incompatible.
- API changes stay backward compatible for one web release, or bump the version the web app checks.

### 4. Move the API to an always-on host (#62)

As a developer, I want the API on an always-on machine so testers aren't cut off when my Mac sleeps.

Acceptance criteria (full list on #62):
- The existing Tunnel setup on the Mac is documented first (config location, credentials location, how it starts).
- The API's data directory is configurable and outside the release directory; today `services/api/Program.cs` always creates `<content root>/.data`.
- The API runs on `aura-fit` beside the Aura FIT API, fully separate from it (own user, directories, env file, and hardened `systemd` unit with a memory limit), and restarts on crash and reboot. Aura's setup is not modified.
- `devwiki-api.gemsforge.com` becomes a route on the host's existing `aura-api-fit` tunnel; Aura FIT stays healthy through DevWiki deploys, rollbacks, and reboots.
- The API listens only on `127.0.0.1:5110`; the VM opens no inbound app ports, and SSH goes through the Tunnel.
- Secrets live in a root-only env file on the host, never in the repo.
- A deploy script switches releases atomically, health-checks, and reverts on failure.
- Idle reclaim risk and recovery are documented (Aura has no reclaim guard yet).
- Cut-over keeps the same public hostnames; the Mac connector is stopped and the Mac-only `devwiki-api` tunnel is deleted afterward.

### 5. Back up the SQLite database (#63)

As a developer, I want the database copied off the host continuously so a lost VM doesn't lose tester data.

Acceptance criteria:
- The SQLite file lives outside the deploy folder and survives redeploys.
- Changes are replicated continuously to free object storage.
- A documented restore has been tested once.

### 6. Run end-to-end tests against the fit site (#64)

As a developer, I want my E2E suite to run against the fit site from my machine and from CI.

Acceptance criteria:
- A Playwright suite targets a configurable base URL and sends Access service token headers.
- Seeded test accounts exist only in the fit environment; credentials come from secrets.
- Tests cover onboarding, the concept map, a deck, a check, and sign-in/sign-out.
- A GitHub Actions workflow runs the suite on demand and after each deploy, and uploads the report.

### 7. Deploy on merge without manual steps (#65)

As a developer, I want merges to `master` to deploy automatically so coding agents can ship through pull requests without me.

Acceptance criteria:
- Pages builds and deploys the web app on merge, with preview deploys for pull requests.
- A GitHub Actions workflow builds the API, ships it to the host, restarts the service, and confirms the new commit SHA on the health endpoint.
- A failed deploy leaves the previous version running.
- Secrets exist only in GitHub and Cloudflare; coding agents never hold server credentials.

### 8. Write the remote testing guide (#66)

As a learner, I want a plain-language guide to Pages, Functions, Tunnel, and Access so I can repeat the setup for Aura Logbook and other apps.

Acceptance criteria:
- The guide covers the request flow, setup, rotating service tokens, moving the API host, restoring a backup, and teardown.
- Gotchas hit during stories 1–7 are recorded in the Developer Reference library.

## Out of scope

- Production hosting, custom error pages, and uptime monitoring.
- Moving SQLite to hosted PostgreSQL.
- App store or React Native builds.
