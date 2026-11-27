# Prashnex — Cloud Deployment (Supabase, Vercel, Google OAuth)

Version 1.2 · Last updated: 2026-11-27

## 0. The important architecture decision

There are only two platforms: **Vercel** runs the whole product as **one project, one deployment**,
and **Supabase** provides Postgres and the private image bucket. No other host is involved.

The three applications in this repository are deployed as three Vercel **services** inside that one
project. Vercel builds each service separately and routes public traffic to it by path, on one
domain and one TLS certificate:

```text
Google OAuth
    │
    ▼
https://www.example.com        ── one Vercel project, one deployment, one domain ──
    ├── /            → web service    (apps/web   · Next.js learner app)
    ├── /admin       → admin service  (apps/admin · Next.js console, basePath=/admin)
    └── /api/v1/*    → api service    (apps/api   · NestJS as one Node.js function)
                                    │
                                    ▼
                     Supabase Postgres (pooler + backups)
                     Supabase Storage (private question images)
```

The service definitions and the public routing live in the root `vercel.json`. A service receives the
**original request path**, so NestJS keeps its `api/v1` global prefix and the admin console keeps its
`/admin` base path without any path rewriting.

Why one project instead of three:

- One deployment to promote or roll back, one environment-variable set, one domain.
- Admin and learner traffic share an origin, so the session cookie is same-origin and the OAuth
  callback does not need a `COOKIE_DOMAIN` workaround.
- `apps/web/next.config.ts` and `apps/admin/next.config.ts` no longer proxy `/api/v1` in production:
  Vercel routes it to the API service before Next.js sees the request.

Vercel Services are in **Beta**. If the Services graph is unavailable to your account, the fallback is
the older model — three separate Vercel projects (`apps/web`, `apps/admin`, `apps/api`), each with its
own root directory, plus `API_INTERNAL_URL` pointing at the API project. Everything else in this
guide, including Supabase, stays the same.

The NestJS API is deployed **as a Vercel Function**, not rewritten for the edge. `apps/api/src/server.ts`
is a Node.js server entrypoint: Vercel detects the `listen()` call, bundles the app into one function
and routes every request (any path, body, cookie or upload) to it. That keeps the existing routing,
session cookies, Prisma queries and multipart uploads working unchanged, and it keeps one deployment
model for the whole product.

What this costs you, stated plainly:

- **No long-lived process.** In-memory state (the fixed-window rate limiter) is per function instance,
  so limits are approximate. Move to a shared store when you need exact limits or background jobs.
- **Cold starts.** The first request after idle pays a Prisma connection + Nest bootstrap. Fluid
  compute keeps instances warm under traffic; nothing keeps them warm at 3 a.m.
- **Request size.** Vercel rejects bodies above 4.5 MB, which is why question images are capped at
  4 MB (`ASSET_MAX_BYTES`).
- **Database connections.** Each function instance opens its own pool, so the API must use
  Supabase's **transaction pooler** (`:6543`) with a pool size of 1.

Why not point the browser at Supabase's Data API:

- Prashnex has server-enforced roles, attempt deadlines, answer-release rules, review state
  machines, audit logs and session revocation. Those rules live in NestJS, not in table policies.
- Exposing `public` tables through PostgREST would either bypass those rules or require a large RLS
  rewrite, and would create a second, inconsistent authorization system.
- The API's opaque session cookie is the browser credential. No database key or Supabase service
  key belongs in Vercel or the learner bundle.

Supabase Edge Functions are deliberately **not** used. They run Deno, would require porting Prisma,
NestJS guards and the session service, and would duplicate the rules that already exist. The API runs
on Vercel as-is.

## 1. Accounts and regions

Create or confirm:

1. **GitHub** repository connected to Vercel.
2. **Supabase** project. Choose the region closest to Nepal; `ap-south-1` (Mumbai) or
   `ap-southeast-1` (Singapore) are the usual choices. The region cannot be changed later without
   recreating the project. Pick the same region as the Vercel API function (`sin1` is Singapore).
3. **Vercel** account/team — **one** project. It contains the three services declared in the root
   `vercel.json` (web, admin, API).
4. **Google Cloud** project for OAuth.
5. A domain you control, e.g. `prashnex.com`, with DNS access.

Use a paid Supabase plan for production: free projects pause, have limited backups and are not
suitable for live exams. On Vercel, the Hobby plan is fine for staging; production should be Pro so
functions may run up to 60 seconds and are not subject to Hobby usage caps.

## 2. Supabase: database setup

### 2.1 Create the project

- Strong, unique database password; store it in a password manager.
- Enable SSL (Supabase requires it).
- Note the project reference and region.
- Do **not** put the database URL or service-role key in any `NEXT_PUBLIC_*` variable. They belong to
  server-side code only.

### 2.2 Two connection strings, two jobs

Supabase exposes three connection strings. Vercel Functions need the one built for short-lived
clients, and migrations need the one that supports prepared statements.

| Use                     | Pooler             | Port | Notes                                          |
| ----------------------- | ------------------ | ---- | ---------------------------------------------- |
| API runtime on Vercel   | Transaction pooler | 6543 | `?pgbouncer=true&connection_limit=1`           |
| `prisma migrate deploy` | Session pooler     | 5432 | Run from your machine or CI, never from Vercel |

**Runtime** (`DATABASE_URL` in the Vercel project):

```text
postgresql://postgres.<project-ref>:<url-encoded-password>@aws-0-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require
```

**Migrations** (your machine, exported for the command only):

```text
postgresql://postgres.<project-ref>:<url-encoded-password>@aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require&connection_limit=5
```

- Use the exact hostname shown by Supabase; it may be `aws-0-...` or `aws-1-...`.
- URL-encode special characters in the password.
- Keep `connection_limit=1` at runtime. Every function instance opens its own pool and Supabase's
  pool limit is shared across all of them; a larger pool just moves the failure to peak traffic.
- Do **not** run `prisma migrate deploy` through the transaction pooler. It cannot keep the
  advisory locks and session state Prisma's migrator needs; you will get failed or half-applied
  migrations.
- Never put either string in a `NEXT_PUBLIC_*` variable. The API service and the Next.js server code
  share one project, so the value is readable by server-side code only — a `NEXT_PUBLIC_` prefix
  would ship it to the browser.

### 2.3 Migrate and bootstrap

Run these against the production database from a trusted machine or CI job, using the **session
pooler** URL from above:

```bash
export DATABASE_URL='postgresql://...:5432/postgres?sslmode=require'
npm run db:deploy
npm run db:bootstrap
```

`npm run db:deploy` is not part of the Vercel build. Migrations run once, deliberately, from a place
where you can see the output — not on every deploy and never from a function.

`db:bootstrap` is idempotent and production-safe: it creates the six roles and their permissions. It
does not create demo exams or questions.

To create the first administrator, run it once with the Google email that will sign in:

```bash
BOOTSTRAP_ADMIN_EMAIL='you@example.com' \
BOOTSTRAP_ADMIN_ROLE='SUPER_ADMIN' \
npm run db:bootstrap
```

`BOOTSTRAP_ADMIN_ROLE` defaults to `ADMIN`. Only use `SUPER_ADMIN` for the owner account. The user is
created as verified; the first Google sign-in links the Google identity to that verified email.

Do **not** run `npm run db:seed` against production. It is demo content and refuses production by
default. Use a separate staging Supabase project for demo data. Production content must come through
the content workflow/import path, which is still a launch gap (see §9).

### 2.4 Harden the public schema

Supabase may expose the `public` schema through its Data API. Prashnex does not use that API.

1. If the dashboard has a **Data API** toggle, disable it.
2. Run `infra/supabase/harden-public-schema.sql` in the SQL editor as the project owner **after**
   migrations. It enables RLS with no policies and revokes `anon`/`authenticated` access, so an
   accidentally exposed anon key cannot read exam answers or user data.
3. Do not add RLS policies unless you are deliberately building a separate client-side API. Prisma
   connects as the project owner and continues to work; `FORCE ROW LEVEL SECURITY` would break it.
4. Keep the `service_role` key server-side only. It bypasses RLS.

### 2.5 Storage bucket for question images

Question illustrations use **Supabase Storage**, not the database or Vercel. The bucket is private
and only the API holds the service-role key.

1. Run `infra/supabase/storage.sql` in the SQL editor as the project owner. It creates the private
   `question-assets` bucket with a 4 MB limit and a PNG/JPEG/WebP allowlist. The 4 MB limit matches
   the API's own cap, which stays under Vercel's 4.5 MB request-body ceiling.
2. In the Vercel project environment set `SUPABASE_URL=https://<project-ref>.supabase.co`,
   `SUPABASE_SERVICE_ROLE_KEY=<secret key>` and (optionally)
   `SUPABASE_STORAGE_BUCKET=question-assets`. The two keys must be set together or the API refuses
   to boot.
3. Keep the key server-side: never prefix it with `NEXT_PUBLIC_` and never read it in a client
   component. API responses contain six-hour signed URLs, never storage credentials.
4. Test with an admin/reviewer account: open a question in the admin review queue → **Images**,
   upload a PNG, and confirm it appears in a practice attempt and in result review.
5. Objects are immutable by design: published/archived questions reject image changes until they
   are unpublished. Removing an image deletes the database row and the storage object.

If the keys are absent, the API still runs; asset endpoints return `503` and the rest of the
product works. This keeps local development and CI free of cloud credentials.

### 2.6 Backups and recovery

- Enable the paid backup plan and, if the budget allows, point-in-time recovery.
- Record RPO/RTO targets in `docs/08-operations.md`.
- Perform a restore drill into a scratch Supabase project before launch.
- Store a logical dump in a separate storage account with retention. Supabase backups alone are not
  a complete disaster-recovery plan.
- Monitor database connections, storage, CPU and slow queries in the Supabase dashboard.

## 3. Deploy the single Vercel project

### 3.1 Import the repository once

1. Vercel → Add New → Project → import `prashnex`.
2. **Root Directory:** leave it at the repository root. The root `vercel.json` declares the three
   services; pointing the project at `apps/web` would hide that file and deploy only one app.
3. **Framework Preset:** leave it on the default. In services mode the top level has no framework —
   each service sets its own (`nextjs` for web and admin; the API is a Node.js server entrypoint).
4. Do not set Install or Build commands in the dashboard. Vercel installs at the workspace root so
   the `@prashnex/*` packages resolve, and `vercel.json` carries the only custom build step (the
   API's `npm run build`).
5. Add every variable from §3.2 to **Production** and **Preview**, then deploy.
6. Open the deployment and confirm the **Services** graph shows three services. If it shows one, the
   `services` block was ignored: check that `vercel.json` is at the repository root and that the
   project's Root Directory is not a subdirectory.
7. Attach your production domain, then open `https://www.example.com/api/v1/health/ready`.

What `vercel.json` declares:

| Service | Root          | Built as                           | Public path     |
| ------- | ------------- | ---------------------------------- | --------------- |
| `web`   | `apps/web/`   | Next.js (`next build`)             | everything else |
| `admin` | `apps/admin/` | Next.js with `basePath: "/admin"`  | `/admin/*`      |
| `api`   | `apps/api/`   | Node.js function, `dist/server.js` | `/api/v1/*`     |

The API service pins `sin1` (Singapore) so function code stays next to the Supabase database, with a
60-second maximum duration for uploads and long attempts.

How the monorepo build works:

- Vercel installs with `npm ci` at the workspace root, so `@prashnex/types` and
  `@prashnex/content-engine` resolve as real packages. Each service is then built independently
  from that one install.
- The root `postinstall` script compiles those packages and runs `prisma generate`. That is what puts
  `@prashnex/*/dist` and the `rhel-openssl-3.0.x` Prisma engine in place before Vercel bundles the
  function.
- The function bundle must stay under 250 MB unpacked. It currently sits far below that; if you add
  large dependencies, re-check the deployment's function size.

There is no Docker, no container registry and no always-on process to maintain. `apps/api/Dockerfile`
still exists and still works if you ever need to self-host, but it is not part of this deployment.

### 3.2 Environment for the project

All three services read one environment set. Only server-side code reads the secrets.

```dotenv
NODE_ENV=production
DATABASE_URL=postgresql://...transaction-pooler...:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require
SESSION_SECRET=<openssl rand -hex 32>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://www.example.com/api/v1/auth/google/callback
APP_URL=https://www.example.com
WEB_ORIGIN=https://www.example.com
ADMIN_ORIGIN=https://www.example.com
DEV_AUTH_ENABLED=false
LOG_LEVEL=info
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<secret key>
SUPABASE_STORAGE_BUCKET=question-assets
NEXT_PUBLIC_APP_NAME=Prashnex
NEXT_PUBLIC_LEARNER_URL=https://www.example.com
```

`PORT` is not needed on Vercel: the platform ignores the port passed to `listen()`. Leave it unset
(or keep `4000` for local runs); it has no effect on the deployment.

`GOOGLE_REDIRECT_URI` points at the domain that serves the app, because `/api/v1/*` is routed to the
API service on that same origin. `WEB_ORIGIN` and `ADMIN_ORIGIN` are the same value: the admin console
is a path, not a hostname.

`COOKIE_DOMAIN` is **not** needed. Admin and learner pages share one origin, so the session cookie is
host-only. Only set it (e.g. `.example.com`) if you later move the admin console to its own subdomain.

`API_INTERNAL_URL` and `NEXT_PUBLIC_API_ORIGIN` must stay **unset** in production. They exist only so
local development can reach a local API; when unset, the web app never proxies `/api/v1` and the
admin console calls it on its own origin, where Vercel's service routing owns it.

`NEXT_PUBLIC_*` values are inlined at build time, so changing them requires a redeploy.

### 3.3 API checks

```bash
curl -fsS https://www.example.com/api/v1/health/live
curl -fsS https://www.example.com/api/v1/health/ready
```

The readiness response must report the database as reachable and `storage: "configured"`. A `503`
from `/health/ready` means the pooler URL, password encoding or Supabase keys are wrong.

Check the function logs for a successful database connection, no startup validation error, and no
`DEV_AUTH_ENABLED` warning. Keep `NODE_ENV=production` so Swagger and development auth stay off. The
first request after idle will be slow (cold start); that is expected, not a health failure.

## 4. Routing, the admin console and domains

| Request       | Service | Notes                                                      |
| ------------- | ------- | ---------------------------------------------------------- |
| `/` and pages | `web`   | Locale-prefixed learner app (`/en`, `/ne`)                 |
| `/admin`      | `admin` | `basePath: "/admin"`; links and assets stay under the path |
| `/api/v1/*`   | `api`   | Health, auth, catalog, attempts, admin endpoints           |

Three details that come from this arrangement:

- **No proxying.** `apps/web/next.config.ts` only rewrites `/api/v1` when `API_INTERNAL_URL` is set,
  which is a local-development convenience. In production the rewrite is absent, so requests go
  straight from Vercel's edge to the API service with the original path, headers, cookie and body
  intact. The admin console has no rewrite at all: Next.js prefixes `basePath` onto rewrite sources,
  so a dev proxy there could never match `/api/v1`. Run it locally with
  `NEXT_PUBLIC_API_ORIGIN=http://localhost:4000 npm run dev -w @prashnex/admin` and open
  `http://localhost:3001/admin`.
- **The admin console is a path, not a host.** `apps/admin/src/lib/api.ts` calls `/api/v1` on the
  current origin, which is the same origin the session cookie lives on. There is no CORS hop and no
  cross-site cookie.
- **One session for both surfaces.** A learner signing in at `/en/sign-in` and an administrator
  opening `/admin` use the same `px_session` cookie on the same host.

A dedicated `api.example.com` is optional and not required by anything: the API is reachable through
`/api/v1` on the main domain, which is what the browser and the health checks use. Add it only if an
uptime monitor needs a hostname that bypasses the Next.js services.

`NEXT_PUBLIC_*` changes need a redeploy because they are inlined at build time.

## 5. Google OAuth setup

1. Google Cloud Console → APIs & Services → OAuth consent screen.
   - User type: External.
   - App name: Prashnex; support email; app logo; homepage `https://www.example.com`.
   - Privacy policy and terms URLs: publish reviewed pages (the current legal pages are drafts).
   - Authorized domains: `example.com`.
   - Scopes: `openid`, `email`, `profile` only. Do not request Gmail, Drive or other sensitive scopes.
   - While in Testing, add every tester's Google account. Publish before public launch.
2. Credentials → Create credentials → OAuth client ID → Web application.
   - Authorized JavaScript origins: `https://www.example.com`
     (not required for the server-side code flow, but useful and consistent).
   - Authorized redirect URIs:
     - Production: `https://www.example.com/api/v1/auth/google/callback`
     - Local: `http://localhost:4000/api/v1/auth/google/callback`
   - Use a separate OAuth client for staging/production if possible.
3. Put the client ID/secret only in the API host. Set `GOOGLE_REDIRECT_URI` to the exact production
   callback. A trailing slash or `http` instead of `https` produces `redirect_uri_mismatch`.
4. Test:
   - Sign in from `www.example.com/en/sign-in`.
   - Verify the callback lands on the dashboard/onboarding, the cookie is `Secure; HttpOnly;
SameSite=Lax`, and `GET /api/v1/auth/me` works after a full page reload.
   - Open `https://www.example.com/admin`; verify the admin sees the role and can load the overview.
   - Sign out and confirm both `px_session` and `px_oauth` are cleared.
5. Google account security: require 2-Step Verification on every admin Google account. The app does
   not yet enforce a separate MFA step-up for admins; Google MFA is the current control.

### 5.1 One origin means one cookie

The OAuth start request sets `px_oauth`; the callback at `/api/v1/auth/google/callback` reads it and
issues `px_session`. Because `/admin` and `/api/v1` are on the same host as the sign-in page, both
cookies are host-only and are sent with every request — no `COOKIE_DOMAIN` and no cross-site rules.

If you later move the admin console to `admin.example.com`, you must set `COOKIE_DOMAIN=.example.com`
(or the admin sign-in fails with “Sign-in session expired”), add the subdomain's origin to
`ADMIN_ORIGIN` and to the Google console, and keep both hosts under one registrable domain.

## 6. Domains, DNS and TLS

| Host                       | Points to                 | Notes                                                            |
| -------------------------- | ------------------------- | ---------------------------------------------------------------- |
| `www.example.com`          | the single Vercel project | Redirect apex `example.com` → `www`                              |
| `www.example.com/admin`    | `admin` service           | `noindex` is set; tighten access at the edge if your plan allows |
| `www.example.com/api/v1/*` | `api` service             | Health checks and the browser both use this path                 |
| Supabase                   | `*.supabase.co`           | Never used by the browser                                        |

- Set `APP_URL` to the final web origin **before** testing OAuth. Changing it later invalidates
  callback redirects until the env is updated.
- Enable HSTS at Vercel/Cloudflare after HTTPS is confirmed.
- Put `/admin` behind Cloudflare Access, Vercel Authentication or an IP allowlist if your plan
  supports path-scoped rules. Role checks in the API remain the real boundary, but reducing exposure
  is worthwhile.
- Configure SPF/DKIM/DMARC only when you add transactional email. Do not use a personal Gmail
  address as the public support address for a paid product.

## 7. First-deploy order

1. Create the Supabase project; copy both pooler URLs (6543 for runtime, 5432 for migrations).
2. Run `npm run db:deploy` with the session-pooler URL.
3. Run `npm run db:bootstrap` with the owner admin email.
4. Run the Supabase hardening SQL; verify RLS is enabled.
5. Run `infra/supabase/storage.sql` and verify the private `question-assets` bucket exists.
6. Create the Google OAuth client and consent screen.
7. Import the repository into **one** Vercel project at the repository root, add the §3.2 variables,
   then deploy. Confirm the Services graph lists `web`, `admin` and `api`.
8. Attach the production domain and open `/api/v1/health/live` and `/api/v1/health/ready` on it.
9. Set `GOOGLE_REDIRECT_URI` and `APP_URL` to the final domain and redeploy if they changed.
10. Test learner Google sign-in, admin Google sign-in, onboarding, catalog fallback, practice,
    autosave, submit and result.
11. Upload a question image from the admin **Images** dialog and confirm it appears in a practice
    attempt and in result review.
12. Run `npm run smoke` against **staging** (it uses the development sign-in endpoint, which is
    disabled in production); use the manual checklist in `docs/11-launch-checklist.md` for
    production.
13. Take a database backup and record the restore drill.

## 8. Environment matrix

One project, one environment set. “API only” below means only server-side code reads it.

| Variable                    | Used by        | Secret? |
| --------------------------- | -------------- | ------- |
| `DATABASE_URL`              | API only       | yes     |
| `SESSION_SECRET`            | API only       | yes     |
| `GOOGLE_CLIENT_ID`          | API only       | no      |
| `GOOGLE_CLIENT_SECRET`      | API only       | yes     |
| `GOOGLE_REDIRECT_URI`       | API only       | no      |
| `APP_URL` / `WEB_ORIGIN`    | API only       | no      |
| `ADMIN_ORIGIN`              | API only       | no      |
| `SUPABASE_URL`              | API only       | no      |
| `SUPABASE_SERVICE_ROLE_KEY` | API only       | yes     |
| `SUPABASE_STORAGE_BUCKET`   | API only       | no      |
| `NEXT_PUBLIC_APP_NAME`      | web + admin    | no      |
| `NEXT_PUBLIC_LEARNER_URL`   | admin          | no      |
| `API_INTERNAL_URL`          | local dev only | no      |
| `NEXT_PUBLIC_API_ORIGIN`    | local dev only | no      |

`DEV_AUTH_ENABLED=false` on every deployed environment. The API intentionally refuses to boot in
production with the development secret or with development auth enabled. Never copy a secret into a
`NEXT_PUBLIC_*` variable: those are inlined into the browser bundle.

Runtime `DATABASE_URL` is the transaction pooler (`:6543`, `pgbouncer=true`, `connection_limit=1`).
The session pooler (`:5432`) is for migrations from your machine only.

## 9. What you are still forgetting before a public launch

These are the items most likely to turn a successful deploy into a failed launch:

1. **Production content.** The only seeded content is demo data; the seed refuses production. There
   is no polished admin/import UI yet for authoring a production catalog. Either run a controlled
   staging/content-loading process or finish the import workflow before inviting learners.
2. **Admin access model.** Google sign-in plus the bootstrap admin now works, but there is no invite
   flow, no per-role admin UI and no enforced app-level MFA step-up. Use Google MFA and keep the
   admin domain restricted.
3. **Shared rate limiting and background jobs.** The limiter is in-memory, so on Vercel the effective
   limit is per warm function instance and resets on cold start. That is acceptable for abuse
   damping, not for fairness. Add a shared store (Upstash Redis) and, when you need scheduled work
   such as rollups, import jobs or reminder notifications, Vercel Cron hitting an authenticated
   route — functions must never rely on in-process timers.
4. **Email.** Support requests are stored but not emailed. Add a transactional email provider
   (Resend/Postmark/SES), verified sending domain, SPF/DKIM/DMARC, and a support inbox before launch.
5. **Observability.** `SENTRY_DSN` exists in the example but Sentry is not wired. Add error tracking,
   uptime checks from two regions against `/api/v1/health/ready`, alerting on 5xx/auth failures/DB
   connections, and a status page. Vercel's function logs and Observability page are the starting
   point, not the whole answer.
6. **Backups and restore drill.** Configure Supabase backups/PITR and actually restore into a scratch
   project. A backup you have not restored is a hypothesis.
7. **Legal and Google consent-screen assets.** Privacy policy, terms, cookie notice, data-deletion and
   support contact must be reviewed and published. Google will show these during OAuth. Current legal
   pages are explicitly drafts.
8. **Analytics consent and retention.** Do not enable analytics before the consent flow and retention
   policy are verified. Keep raw analytics pseudonymous.
9. **Storage.** Question images now use private Supabase Storage with signed URLs. Create the bucket
   (`infra/supabase/storage.sql`), set the API-only keys, and plan object lifecycle/cleanup and
   restore testing alongside database backups.
10. **Payments.** Subscription tables are placeholders; no gateway, tax, refund or entitlement
    enforcement exists. Do not advertise paid plans yet.
11. **Staging environment.** Use a separate Supabase project, OAuth client and API service for
    staging. Never point staging at production data.
12. **Security review.** Confirm CORS allowlists, cookie domain, CSP, admin restrictions, dependency
    advisories (`npm audit` currently reports pre-existing Next/Prisma/Zod advisories), secrets
    rotation and database access. Do not expose Supabase anon/service keys to clients.
13. **Load test.** Test the target 3,000 concurrent learners against staging. Watch Supabase
    connection saturation first: every concurrent function instance holds a pooled connection, so
    the practical ceiling is Supabase's pool size divided by concurrency, not Vercel's quota.
14. **PWA/service-worker cache.** Verify a deploy does not serve a stale JS bundle from the service
    worker, especially around auth. Include a cache-version bump in release checks.
15. **Function limits.** Bodies above 4.5 MB are rejected before your code runs (question images are
    capped at 4 MB for this reason), and a single request is limited to 60 seconds on Pro. Long
    operations belong in a queued job, not in a request handler.

## 10. Rollback

- API, web and admin: use Vercel's **Instant Rollback** to promote the previous deployment. There is
  no image to rebuild and no server to recreate. Database migrations follow expand/contract; never
  combine a destructive migration with dependent code.
- Migrations: the database is not rolled back by a Vercel rollback. Apply a forward fix.
- Database: prefer fixing forward; use PITR only for confirmed corruption, and freeze writes first.
- OAuth: if a client secret leaks, rotate it in Google Cloud and update the API secret immediately.
  Existing sessions remain valid until revoked; use “sign out all”/session revocation if needed.
