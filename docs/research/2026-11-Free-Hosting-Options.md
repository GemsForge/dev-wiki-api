# Research: $0 hosting for one year of testing

**Date:** 2026-11-25. **Question:** Can devwiki (React SPA + ASP.NET Core + SQLite + Identity) run for about 12 months for a small group of testers without paying for hosting?

**Answer:** Yes, while keeping .NET. Free tiers change often, so recheck the linked pricing pages before signing up.

## Recommendation

1. **Oracle Cloud Always Free (Arm VM) + Cloudflare Tunnel + Access.** The only option that is always on, $0, and has a real disk for SQLite. Reuses the Tunnel planned for staging. Cloudflare Zero Trust is free for up to 50 users.
   - The Always Free Arm allowance is now 2 OCPU / 12 GB (halved in 2026).
   - Oracle may reclaim an instance whose CPU, network, and memory use stay under 20% for 7 days. Use a small shape (1 OCPU / 6 GB) and back up the SQLite file nightly to object storage.
   - Expect a few hours of Linux setup (systemd, `cloudflared`).
2. **Northflank Developer Sandbox.** No card, always on, volumes included, Docker-based. Labeled "not for production"; volume size not published. Best fallback.
3. **Fly.io Free plan.** $5/month credit with a card. Good SQLite story with volumes. Exceeding $5 bills the whole month; set spend alerts.

A home machine behind the Tunnel is fine for staging but not for a year of tester uptime.

## Decisions since this research (2026-12-08)

- **.NET stays.** The API is ASP.NET Core and will not be rewritten for free hosting, so the Workers + D1 port below stays rejected even if Cloudflare Access handles sign-in (#55).
- **The Always Free Micro allowance is used by Aura Logbook.** Aura's FIT and production APIs run on two `VM.Standard.E2.1.Micro` instances (`aura-fit`, `aura-prod`), the whole allowance if both are in one tenancy. Ampere A1 was out of capacity in all Ashburn ADs on 2026-12-07, so the 2 OCPU / 12 GB Arm option above could not be provisioned.
- **DevWiki shares `aura-fit` for now** (#62), then moves to an A1 VM when capacity is available. See `../roadmap/Remote-Testing-Environment-Milestone.md`.

## Ruled out

| Option | Why |
|---|---|
| Render free | Disk is wiped on restart, redeploy, or sleep; loses SQLite data |
| Google Cloud Run | No persistent local disk for SQLite |
| Azure App Service F1 | No custom domain on the free tier; CPU capped at 60 min/day |
| Koyeb | Free compute no longer offered |
| Cloudflare Containers | Requires the $5/month Workers Paid plan |

## Frontend

Served by the API from the same origin (see `docs/roadmap/Remote-Testing-Environment-Milestone.md`). If split out, Cloudflare Workers static assets are free and unlimited.

## Switching to Next.js or Hono on Workers + D1

Not worth it for a $0 one-year test:
- Password hashing exceeds the free plan's 10 ms CPU limit per request (community reports with Better Auth), so auth in practice needs Workers Paid at $5/month.
- Porting the API, Dapper queries, and Identity is roughly 1–3 weeks for one developer.

Revisit if paying $5/month becomes acceptable and a React Native client needs a single edge API.

## Password-reset email

**Resend:** 3,000 emails/month (100/day), works with ASP.NET Identity's `IEmailSender`. Cloudflare Email Sending's free plan only sends to verified addresses, so it can't reach testers. Postmark (100/month) and Brevo (300/day, branded footer) are alternatives.

## Sources

- Oracle Always Free: https://docs.oracle.com/en-us/iaas/Content/FreeTier/resourceref.htm
- Northflank: https://northflank.com/pricing
- Fly.io: https://fly.io/pricing?view=full and https://docs.fly.io/about/free-trial
- Render free: https://render.com/docs/free
- Cloud Run: https://cloud.google.com/run/pricing
- Azure App Service: https://azure.microsoft.com/en-us/pricing/details/app-service/linux/
- Koyeb: https://www.koyeb.com/pricing
- Cloudflare Containers: https://developers.cloudflare.com/containers/pricing/
- Cloudflare Zero Trust plans: https://www.cloudflare.com/plans/zero-trust-services/
- Workers and D1: https://developers.cloudflare.com/workers/platform/pricing/ and https://developers.cloudflare.com/d1/platform/pricing/
- Resend: https://resend.com/pricing

**Unverified:** Oracle's card requirement and the Pay As You Go reclaim exemption, and the Better Auth CPU issue, come from community reports. The Fly.io 512 MB cost is an estimate.
