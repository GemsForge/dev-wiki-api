# Milestone: GemsForge deploy runbook (GemsForge-wide)

**Goal:** One documented, repeatable way to put any GemsForge app online for $0 on Cloudflare, and to redeploy it on merge without manual steps. devwiki's milestone 3 is the first app through it; Aura Logbook follows, then GemsForgeAPI and the rest.

**Status:** On GitHub in private [GemsForge/platform](https://github.com/GemsForge/platform) as milestone 2, stories GemsForge/platform#7–#11 (created 2026-11-25). Not blocked: it is written while doing devwiki's #34 and milestone 3, then generalized.

**Progress (2026-12-07):** the Cloudflare **Workers** path for client websites is packaged: reusable workflows and scripts in GemsForge/.github, runbook in GemsForge/platform. See `../reference/Cloudflare-Site-Lifecycle.md`. The Pages + Tunnel path below is still to do.

## The standard GemsForge deployment

```mermaid
flowchart LR
  user[Users / testers] --> access[Cloudflare Access]
  access --> pages[Cloudflare Pages<br/>web app]
  pages -->|/api| fn[Pages Function proxy]
  fn -->|service token| tunnel[Cloudflare Tunnel]
  tunnel --> host[API host<br/>Mac → Oracle Always Free VM]
  host --> db[(SQLite)]
  db -.-> backup[(Object storage backup)]
  gh[GitHub merge] -->|Pages build| pages
  gh -->|Actions deploy| host
```

Static sites (portfolio, demo sites) use only the Pages part.

## Runbook chapters

1. **Prerequisites:** Cloudflare account and domain, GitHub repo, API host access.
2. **Static site on Pages:** project, build settings, custom hostname, preview deploys.
3. **Access:** people policy (email one-time PIN), service tokens for proxy and CI, rotation.
4. **API through a Tunnel:** named tunnel, `cloudflared` as a service, DNS routes, ingress rules, credential storage.
5. **Pages Function proxy:** forwarding `/api`, cookies, `CF-Connecting-IP`, service token header.
6. **API host:** Oracle Always Free VM setup, services, idle-reclaim guard, firewall (no inbound app ports).
7. **SQLite on the host:** file location, continuous backup, restore drill.
8. **Deploy on merge:** GitHub Actions for the API, Pages for the web app, secrets in GitHub and Cloudflare only.
9. **Verify:** health endpoint with version and commit, smoke test, E2E run.
10. **Move or tear down:** change API host, retire a tunnel, delete a Pages project.
11. **Troubleshooting:** gotchas collected from each app's rollout.

## Stories

### 1. Write the runbook from devwiki's rollout
- Each chapter above is written while doing #34 and milestone 3, with real commands and placeholders instead of secrets.
- Gotchas go into the Developer Reference library as they happen.

### 2. Package reusable deploy templates
- Templates for the Pages Function proxy, the API deploy workflow, `cloudflared` and API service files, and the backup service, stored in `gemsforge-github`.
- Each template documents the values a project must fill in.

### 3. Let coding agents run deploys safely
As a developer, I want Codex and Claude Code to set up and ship deployments without my intervention, without holding my credentials.
- Agents change deployment by pull request: templates, workflows, config.
- CI performs the deploy with secrets stored in GitHub and Cloudflare.
- The shared `AGENTS.md` block (agent design contract milestone) points agents to the runbook and forbids putting secrets in code.
- One-time human steps (creating tokens, approving Access policies) are listed clearly so agents ask instead of guessing.

### 4. Roll out to Aura Logbook
- Aura Logbook goes live on the standard deployment using the runbook alone; anything missing is added to the runbook.

### 5. Inventory existing Cloudflare deployments
- The portfolio, demo sites, and devwiki are listed with what they run on, their hostnames, and how they deploy, so each can be moved to the standard.

## Out of scope

- Paid hosting, production SLAs, and monitoring.
