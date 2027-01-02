# Decision: how people sign in to Dev Wiki

- **Decided:** the owner chose A, Dev Wiki's own accounts, on 1 Jan 2027 on a decision card in the [project thread](https://claude.ai/code/project/chan_01TVU4kYLQeY8LKZXJmbsZKE?thread=cmsg_01TVU4kYLQeY8LKZXJmbsZKE6uEL5Aqu4Vb9syVeRK5Dei). Story: [#55](https://github.com/GemsForge/dev-wiki-api/issues/55).
- **Scope:** sign-in only. The API stays ASP.NET Core ([#62](https://github.com/GemsForge/dev-wiki-api/issues/62)).

## 1. The short answer

- **Chosen: A, ASP.NET Core Identity.** Dev Wiki keeps its own accounts, in its own SQLite file.
- **Why:** the goal is a public visitor who tries the app as a guest and then signs up ([product direction](../Product-Direction.md)). Cloudflare Access stops new people at 50 users on the free plan, then costs $7 per user per month.
- **What it costs us:** more to build, and passwords to look after.
- **Until launch:** Access stays in front of the test sites, so testers pass the Access PIN first and then sign in to Dev Wiki.
- **Do first, with either option:** move the API off .NET 9. Microsoft stopped supporting it on 10 Nov 2026.

## 2. Options compared

**A and B side by side**

| Question | A. ASP.NET Core Identity | B. Cloudflare Access |
|---|---|---|
| **Security** | We store password hashes and own lockout, cookies and anti-forgery. Identity supplies hashing and lockout | No passwords stored. We must check issuer, audience, signature and expiry on every request |
| **Accounts (#56)** | Larger: tables, sign-up and sign-in forms, sign-out, anti-forgery, proxy cookies and writes | Smaller: token check, a user row keyed by verified email, sign-in and sign-out links |
| **Roles (#57)** | Built-in roles. A learner got 403 on an author route in the test | Our own role table keyed by email. Access does not store Dev Wiki roles |
| **Guest mode (#58)** | Simple: public routes stay open, account routes need a cookie | Awkward: guests need nearly every path set to Bypass, which Access does not protect or log |
| **Tester experience** | Two sign-ins while Access guards the test sites | One sign-in, which testers already know |
| **Cost and limits** | $0. Email through Resend's free plan: 3,000 a month, 100 a day | $0 up to 50 users. Each person who signs in takes a seat, and when seats run out new people are blocked |
| **Public launch** | Remove Access from the web address; accounts carry on | Paid seats, or a second move to real accounts |

- **When B would win:** if Dev Wiki stays a private tool for a small, known group, B is the better choice.

## 3. What the decision means

**Packages and versions** (checked on NuGet and npm, 2 Jan 2027)

| Package | Version | Used for |
|---|---|---|
| `Microsoft.AspNetCore.Identity.EntityFrameworkCore` | 10.0.16 | Accounts, roles, lockout |
| `Microsoft.EntityFrameworkCore.Sqlite` | 10.0.16 | Identity tables only |
| `Microsoft.EntityFrameworkCore.Design` | 10.0.16 | Creating migrations; development only |
| `Microsoft.Data.Sqlite` | 8.0.11 to 10.0.16 | Dapper's SQLite driver, kept in step |
| `react-hook-form` | 7.95.0 | Sign-up and sign-in forms |
| `zod` | 4.6.7 | Form validation |
| `@hookform/resolvers` | 7.1.2 | Connects the two |

- **No extra package:** rate limiting, anti-forgery and roles ship with ASP.NET Core. Resend needs one HTTP call, so its pre-1.0 .NET package (0.34.0) isn't needed.
- **Data access:** EF Core only for Identity tables; everything else uses Dapper. `AGENTS.md` carries the rule.

**Rules for the build stories** (each came from the test or the code)

| Rule | Why | Story |
|---|---|---|
| **Add anti-forgery to the whole account group** | `MapIdentityApi` has no anti-forgery check: a signed-in write without a token returned 200. A group filter turned that into 400 | #56 |
| **Get a new anti-forgery token after sign-in** | The token from before sign-in was refused afterwards | #56 |
| **Allow cookie mode only** | `/login` issues bearer tokens by default. The filter should refuse anything but `useCookies=true` | #56 |
| **Write `/logout` ourselves** | `MapIdentityApi` doesn't include one (404) | #56 |
| **Create tables with migrations** | `EnsureCreated` did nothing, because Dapper's tables already exist in the file | #56 |
| **Let the proxy carry writes and cookies** | `functions/api/[[path]].ts` allows only GET and HEAD, and removes cookies. Sign-in can't work until this changes, so it must land with #56 | #56, #60 |
| **Limit by `CF-Connecting-IP`** | Otherwise every visitor shares the proxy's limit. Trust the header only on requests that came through the proxy | #60 |
| **Keep data protection keys in the data directory** | If the keys are lost on a restart or deploy, existing sign-in cookies stop working | #62 |
| **Confirm email before public launch** | Sign-up reveals whether an address already has an account, and an unconfirmed address proves nothing. Never grant Author by email address alone | Launch |
| **Add password reset before public launch** | Without it, a forgotten password needs the owner. Both are outside milestone 2 today | Launch |

**Order of work**

```mermaid
%%{init: {"theme":"base","themeVariables":{"fontFamily":"Comfortaa, Verdana, sans-serif","fontSize":"15px","background":"#ffffff","textColor":"#1f2a22","primaryColor":"#f4f4f2","primaryTextColor":"#1f2a22","primaryBorderColor":"#365e3c","secondaryColor":"#ffffff","secondaryTextColor":"#1f2a22","secondaryBorderColor":"#5f6b66","tertiaryColor":"#ffffff","tertiaryTextColor":"#1f2a22","tertiaryBorderColor":"#5f6b66","lineColor":"#365e3c","clusterBkg":"#ffffff","clusterBorder":"#5f6b66","titleColor":"#1f2a22","edgeLabelBackground":"#ffffff","nodeTextColor":"#1f2a22","cScale0":"#365e3c","cScaleLabel0":"#ffffff","cScale1":"#e3ede4","cScaleLabel1":"#1f2a22","cScale2":"#f4f4f2","cScaleLabel2":"#1f2a22","cScale3":"#e3ede4","cScaleLabel3":"#1f2a22","cScale4":"#f4f4f2","cScaleLabel4":"#1f2a22","cScale5":"#e3ede4","cScaleLabel5":"#1f2a22","cScale6":"#f4f4f2","cScaleLabel6":"#1f2a22","cScale7":"#e3ede4","cScaleLabel7":"#1f2a22","cScale8":"#f4f4f2","cScaleLabel8":"#1f2a22","cScale9":"#e3ede4","cScaleLabel9":"#1f2a22","cScale10":"#f4f4f2","cScaleLabel10":"#1f2a22","cScale11":"#e3ede4","cScaleLabel11":"#1f2a22","cScalePeer0":"#365e3c","cScalePeer1":"#365e3c","cScalePeer2":"#365e3c","cScalePeer3":"#365e3c","cScalePeer4":"#365e3c","cScalePeer5":"#365e3c","cScalePeer6":"#365e3c","cScalePeer7":"#365e3c","cScalePeer8":"#365e3c","cScalePeer9":"#365e3c","cScalePeer10":"#365e3c","cScalePeer11":"#365e3c","cScaleInv0":"#365e3c","cScaleInv1":"#365e3c","cScaleInv2":"#365e3c","cScaleInv3":"#365e3c","cScaleInv4":"#365e3c","cScaleInv5":"#365e3c","cScaleInv6":"#365e3c","cScaleInv7":"#365e3c","cScaleInv8":"#365e3c","cScaleInv9":"#365e3c","cScaleInv10":"#365e3c","cScaleInv11":"#365e3c"},"flowchart":{"curve":"linear","padding":14,"nodeSpacing":36,"rankSpacing":44,"htmlLabels":true,"wrappingWidth":300,"useMaxWidth":false},"themeCSS":".cluster-label, .cluster-label span, .titleText, .section text, b, strong { font-family: Georgia, 'Times New Roman', serif; } .cluster-label span { font-weight: 700; } .edgeLabel { color: #5f6b66; } .eventWrapper { filter: none; }","timeline":{"useMaxWidth":false,"padding":8}}}%%
%% title: Order of work
%% caption: The .NET move comes first, and Access leaves the web address only at public launch.
flowchart TB
  A["<b>Move to .NET 10</b><br/>new story"]:::key --> B["<b>Accounts and proxy</b><br/>#56 with #60"]
  B --> C["<b>Roles</b><br/>#57"]
  B --> D["<b>Guest mode</b><br/>#58, also needs #52"]
  C --> E["<b>Email confirm and reset</b><br/>new story"]
  D --> E
  E --> F["<b>Public launch</b><br/>Access leaves the web address"]:::todo
  classDef key fill:#365e3c,stroke:#365e3c,color:#ffffff,font-weight:bold
  classDef done fill:#e3ede4,stroke:#365e3c,color:#1f2a22
  classDef todo fill:#fdf3c4,stroke:#5f6b66,color:#1f2a22,stroke-dasharray:5 3
  classDef muted fill:#ffffff,stroke:#5f6b66,color:#5f6b66
```

**Caption:** the .NET move comes first, and Access leaves the web address only at public launch.

## 4. What B would have needed

- **Package:** `Microsoft.AspNetCore.Authentication.JwtBearer`. Version 10.0.16 pulls in `Microsoft.Bcl.Cryptography` 10.0.2, which has a [high severity advisory](https://github.com/advisories/GHSA-jhxf-6qff-p2jg), so pin a fixed version.
- **Access application and policy:** the existing application on each web address, with an Allow policy for the tester emails. The API address keeps its service-token policy.
- **Token checks:** RS256 signature from the team's `/cdn-cgi/access/certs`, matched by key ID; issuer is the team domain; audience is the web application's AUD tag; not expired. Keys rotate every 6 weeks, so never hard-code one.
- **Use a second header:** the API sits behind its own Access application, whose token describes the proxy's service token: no email and an empty `sub`. The proxy would send the person's token separately, for example as `X-DevWiki-User-Assertion`. *This is read from the docs and the proxy code, not tested on the live site.*
- **Not done:** repeat the test below with a real Access token.

## 5. What was tested

**How it ran:** a throwaway app on .NET 10 with synthetic accounts, run on 2 Jan 2027. It isn't in the repository.

| Check | Result |
|---|---|
| **Dev Wiki's API on .NET 10 with the Identity and SQLite packages** | 45 of 45 existing API tests passed; only the project files changed |
| **A: signed out, then wrong role** | 401, then 403 |
| **A: sign-in cookie** | `HttpOnly`, `Secure`, `SameSite=Lax` |
| **A: five wrong passwords** | Locked out, even with the right password |
| **A: 14 quick attempts from one address, limit 12** | The last two returned 429 |
| **A: Identity tables in the same file as Dapper's** | Both work side by side |
| **B: valid token** | 200, with the email read from the token |
| **B: no token, or wrong issuer, audience, signature or expiry** | 401 each time |

- **Not tested:** the live Cloudflare proxy, a real Access token, email delivery, and memory use on the 1 GB Oracle host.
- **B's test key:** generated locally, standing in for Cloudflare's.

## 6. Found along the way

- **.NET 9 is out of support:** since 10 Nov 2026. .NET 10 and .NET 11 are both supported until 14 Nov 2028. .NET 10 is recommended because it is the version tested here.
- **SQLite advisory:** today's API pulls in `SQLitePCLRaw.lib.e_sqlite3` 2.1.6, which has a [high severity advisory](https://github.com/advisories/GHSA-2m69-gcr7-jv3q). With the versions in section 3, NuGet's check reports none.
- **Passkeys:** .NET 10 Identity supports them, but only the Blazor template includes the screens. They can be added to A later.

## 7. Alternatives not taken further

- **Social sign-in only (GitHub or Google):** out of scope for milestone 2, and it shuts out learners without those accounts. Identity can add it later.
- **Hosted services:** Auth0, Clerk and similar were not compared. The story limits the choice to A and B, and they would add a vendor.

## 8. Next steps

- **Decided:** A. Stories #56, #57, #58 and #60 point here for their rules.
- **Decided:** the owner approved the move to .NET 10 on 1 Jan 2027. It is [#182](https://github.com/GemsForge/dev-wiki-api/issues/182) and comes before #56.
- **To do (later):** a story for email confirmation and password reset, before public launch.

### As built in #56

- **Own endpoints:** `/session`, `/register`, `/login` and `/logout` replace `MapIdentityApi`, so there are no bearer tokens or unused routes to close.
- **Visitor address:** the proxy sends it in `X-DevWiki-Client-IP`. Cloudflare [sets `CF-Connecting-IP` to one fixed address](https://developers.cloudflare.com/fundamentals/reference/http-headers/) when a Worker calls another zone, so that header can't tell visitors apart.
- **Same-site check:** the proxy also refuses a POST from another origin.
- **Still open:** #60 checks this on the live site.

## 9. Sources

- **Checked:** all read on 2 Jan 2027.
- **Identity:** [Identity for SPA backends](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/identity-api-authorization), [MapIdentityApi source, .NET 10](https://github.com/dotnet/aspnetcore/blob/v10.0.0/src/Identity/Core/src/IdentityApiEndpointRouteBuilderExtensions.cs), [passkeys](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/passkeys), [data protection defaults](https://learn.microsoft.com/en-us/aspnet/core/security/data-protection/configuration/default-settings)
- **Access:** [validating tokens](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/), [token contents](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/application-token/), [policies and Bypass](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/), [seats](https://developers.cloudflare.com/cloudflare-one/team-and-resources/users/seat-management/)
- **Prices:** [Cloudflare Zero Trust](https://www.cloudflare.com/plans/sase-zero-trust.md), [Resend](https://resend.com/pricing.md)
- **Support dates:** [.NET support policy](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core)
