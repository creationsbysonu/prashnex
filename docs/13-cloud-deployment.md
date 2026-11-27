# Prashnex — Cloud Deployment (Supabase, Vercel, Google OAuth)

Version 1.1 · Last updated: 2026-11-27

## 0. The important architecture decision

There are only two platforms: **Vercel** runs all three apps, and **Supabase** provides Postgres and
the private image bucket. No other host is involved.

```text
Google OAuth
    │
    ▼
www.example.com   (Vercel: apps/web)   ── /api/v1/* rewrite ──┐
admin.example.com (Vercel: apps/admin) ── /api/v1/* rewrite ──┤
                                                              ▼
                                             Vercel: apps/api (NestJS as one Node.js function)
                                                              │
                                                              ▼
                                             Supabase Postgres (pooler + backups)
                                             Supabase Storage (private question images)
```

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
3. **Vercel** account/team — three projects: learner web, admin, and the API.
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
- Do **not** put the database URL or service-role key in any Vercel environment variable.

### 2.2 Two connection strings, two jobs

Supabase exposes three connection strings. Vercel Functions need the one built for short-lived
clients, and migrations need the one that supports prepared statements.

| Use                    | Pooler                   | Port | Notes                                        |
| ---------------------- | ------------------------ | ---- | -------------------------------------------- |
| API runtime on Vercel  | Transaction pooler       | 6543 | `?pgbouncer=true&connection_limit=1`         |
| `prisma migrate deploy`| Session pooler           | 5432 | Run from your machine or CI, never from Vercel |

**Runtime** (`DATABASE_URL` in the Vercel API project):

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
- Never put either string in a `NEXT_PUBLIC_*` variable or in the web/admin projects.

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
2. In the API environment set `SUPABASE_URL=https://<project-ref>.supabase.co`,
   `SUPABASE_SERVICE_ROLE_KEY=<service-role key>` and (optionally)
   `SUPABASE_STORAGE_BUCKET=question-assets`. The two keys must be set together or the API refuses
   to boot.
3. Do **not** add either value to Vercel, `NEXT_PUBLIC_*` variables, or the browser bundle. API
   responses contain six-hour signed URLs, never storage credentials.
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

## 3. Deploy the NestJS API

### 3.1 Create the API Vercel project

1. Vercel → Add New → Project → import `prashnex`.
2. **Root Directory:** `apps/api`. Leave the framework preset on the detected default.
3. Do not set a Build Command. `apps/api/vercel.json` only pins `installCommand` and the region;
   the build itself is Vercel's job.
4. Add every variable from §3.2 to **Production** and **Preview**, then deploy.
5. The first build must end with a function, not a static site. Check the deployment's
   **Functions** tab: you should see one entry for the Node server. If it lists no functions, the
   entrypoint was not detected — confirm `apps/api/src/server.ts` still calls `app.listen(...)` and
   that the root directory is `apps/api`.
6. Note the deployment URL (e.g. `https://prashnex-api.vercel.app`). This is the value for
   `API_INTERNAL_URL` in the two frontend projects. A custom domain (`api.example.com`) is optional
   because the frontends reach it through a server-side rewrite, but it is useful for health checks
   and uptime monitoring.

How the monorepo build works:

- `installCommand` runs `npm ci` at the workspace root, so `@prashnex/types` and
  `@prashnex/content-engine` resolve as real packages.
- The root `postinstall` script compiles those packages and runs `prisma generate`. That is what puts
  `@prashnex/*/dist` and the `rhel-openssl-3.0.x` Prisma engine in place before Vercel bundles the
  function.
- The function bundle must stay under 250 MB unpacked. It currently sits far below that; if you add
  large dependencies, re-check the deployment's function size.

There is no Docker, no container registry and no always-on process to maintain. `apps/api/Dockerfile`
still exists and still works if you ever need to self-host, but it is not part of this deployment.

### 3.2 API production environment

```dotenv
NODE_ENV=production
DATABASE_URL=postgresql://...transaction-pooler...:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require
SESSION_SECRET=<openssl rand -hex 32>
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=https://www.example.com/api/v1/auth/google/callback
APP_URL=https://www.example.com
WEB_ORIGIN=https://www.example.com
ADMIN_ORIGIN=https://admin.example.com
COOKIE_DOMAIN=.example.com
DEV_AUTH_ENABLED=false
LOG_LEVEL=info
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role key>
SUPABASE_STORAGE_BUCKET=question-assets
```

`PORT` is not needed on Vercel: the platform ignores the port passed to `listen()`. Leave it unset
(or keep `4000` for local runs); it has no effect on the deployment.

`GOOGLE_REDIRECT_URI` is deliberately the **web** callback, not the API hostname. Vercel proxies
`/api/v1` to the API, so the OAuth cookie and session cookie are created on the web origin. The admin
portal starts OAuth on its own origin and shares the cookie through `COOKIE_DOMAIN`.

If web and admin are on completely different registrable domains (for example two `*.vercel.app`
URLs), they cannot share a cookie. Use custom subdomains of one domain, or sign in to admin through
the web origin at `www.example.com`.

### 3.3 API checks

```bash
curl -fsS https://prashnex-api.vercel.app/api/v1/health/live
curl -fsS https://prashnex-api.vercel.app/api/v1/health/ready
```

The readiness response must report the database as reachable and `storage: "configured"`. A `503`
from `/health/ready` means the pooler URL, password encoding or Supabase keys are wrong.

Check the function logs for a successful database connection, no startup validation error, and no
`DEV_AUTH_ENABLED` warning. Keep `NODE_ENV=production` so Swagger and development auth stay off. The
first request after idle will be slow (cold start); that is expected, not a health failure.

## 4. Deploy the web and admin apps

Create **two more** Vercel projects from the same repository (the API project from §3 is the third).

| Setting           | Learner web                                                            | Admin                                                                    |
| ----------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Root Directory    | `apps/web`                                                             | `apps/admin`                                                             |
| Framework         | Next.js                                                                | Next.js                                                                  |
| Install Command   | `cd ../.. && npm ci`                                                   | `cd ../.. && npm ci`                                                     |
| Build Command     | `cd ../.. && npm run build:packages && npm run build -w @prashnex/web` | `cd ../.. && npm run build:packages && npm run build -w @prashnex/admin` |
| Production domain | `www.example.com`                                                      | `admin.example.com`                                                      |

Both apps include a `vercel.json` with the install and build commands above, so the dashboard only
needs **Root Directory** set to `apps/web` or `apps/admin`. Vercel needs the workspace root lockfile
and packages; never install only from `apps/web`, because `@prashnex/ui`, `@prashnex/types` and
`@prashnex/content-engine` are workspace packages. If a custom build command is used instead, make
sure it ends in the app directory so Vercel finds `.next` there.

Vercel environment variables:

**Web**

```dotenv
API_INTERNAL_URL=https://prashnex-api.vercel.app
NEXT_PUBLIC_APP_NAME=Prashnex
```

**Admin**

```dotenv
API_INTERNAL_URL=https://prashnex-api.vercel.app
NEXT_PUBLIC_LEARNER_URL=https://www.example.com
```

Use the API project's production URL from §3.1. Do not add `DATABASE_URL`, Supabase keys,
`SESSION_SECRET` or Google secrets to the web or admin projects — only the API project holds those.

`API_INTERNAL_URL` is read when `next.config.ts` is evaluated. After changing it, redeploy the
project. The rewrite keeps browser requests same-origin, which is what makes `SameSite=Lax` session
cookies and the OAuth flow work without CORS.

The Next.js apps are pinned to `sin1` in their `vercel.json`, and `NEXT_PUBLIC_*` changes need a
redeploy because they are inlined at build time.

## 5. Google OAuth setup

1. Google Cloud Console → APIs & Services → OAuth consent screen.
   - User type: External.
   - App name: Prashnex; support email; app logo; homepage `https://www.example.com`.
   - Privacy policy and terms URLs: publish reviewed pages (the current legal pages are drafts).
   - Authorized domains: `example.com`.
   - Scopes: `openid`, `email`, `profile` only. Do not request Gmail, Drive or other sensitive scopes.
   - While in Testing, add every tester's Google account. Publish before public launch.
2. Credentials → Create credentials → OAuth client ID → Web application.
   - Authorized JavaScript origins: `https://www.example.com`, `https://admin.example.com`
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
   - Sign in to `admin.example.com`; verify the admin sees the role and can load the overview.
   - Sign out and confirm both `px_session` and `px_oauth` are cleared.
5. Google account security: require 2-Step Verification on every admin Google account. The app does
   not yet enforce a separate MFA step-up for admins; Google MFA is the current control.

### 5.1 Why the admin needs `COOKIE_DOMAIN`

The OAuth start request sets `px_oauth` on the origin where sign-in begins. The callback is on
`www.example.com`; the admin portal is `admin.example.com`. With `COOKIE_DOMAIN=.example.com`, the
callback can read the transaction cookie and the resulting session is shared by both subdomains.
Without it, the admin login fails with “Sign-in session expired” even though the Google account is
correct.

## 6. Domains, DNS and TLS

| Host                | Points to            | Notes                                                        |
| ------------------- | -------------------- | ------------------------------------------------------------ |
| `www.example.com`   | Vercel web project   | Redirect apex `example.com` → `www`                           |
| `admin.example.com` | Vercel admin project | Restrict access; `noindex` already set                        |
| `api.example.com`   | Vercel API project   | Optional — the frontends proxy server-side; useful for uptime |
| Supabase            | `*.supabase.co`      | Never used by the browser                                     |

- Set `APP_URL` to the final web origin **before** testing OAuth. Changing it later invalidates
  callback redirects until the env is updated.
- Enable HSTS at Vercel/Cloudflare after HTTPS is confirmed.
- Add `admin.example.com` to Cloudflare Access, Vercel Authentication or an IP allowlist if your plan
  supports it. Role checks in the API remain the real boundary, but reducing exposure is worthwhile.
- Configure SPF/DKIM/DMARC only when you add transactional email. Do not use a personal Gmail
  address as the public support address for a paid product.

## 7. First-deploy order

1. Create the Supabase project; copy both pooler URLs (6543 for runtime, 5432 for migrations).
2. Run `npm run db:deploy` with the session-pooler URL.
3. Run `npm run db:bootstrap` with the owner admin email.
4. Run the Supabase hardening SQL; verify RLS is enabled.
5. Run `infra/supabase/storage.sql` and verify the private `question-assets` bucket exists.
6. Create the Google OAuth client and consent screen.
7. Import the API project on Vercel: root directory `apps/api`, all §3.2 variables, deploy, then check
   `/health/live` and `/health/ready` on its URL.
8. Deploy web and admin to Vercel with `API_INTERNAL_URL` pointing at that API URL; set custom
   domains.
9. Update `GOOGLE_REDIRECT_URI` and `APP_URL` to the final web domain; redeploy the API project if
   changed.
10. Test learner Google sign-in, admin Google sign-in, onboarding, catalog fallback, practice,
    autosave, submit and result.
11. Upload a question image from the admin **Images** dialog and confirm it appears in a practice
    attempt and in result review.
12. Run `npm run smoke` against **staging** (it uses the development sign-in endpoint, which is
    disabled in production); use the manual checklist in `docs/11-launch-checklist.md` for
    production.
13. Take a database backup and record the restore drill.

## 8. Environment matrix

| Variable                  | API | Web | Admin | Secret? |
| ------------------------- | --- | --- | ----- | ------- |
| `DATABASE_URL`            | yes | —   | —     | yes     |
| `SESSION_SECRET`          | yes | —   | —     | yes     |
| `GOOGLE_CLIENT_ID`        | yes | —   | —     | no      |
| `GOOGLE_CLIENT_SECRET`    | yes | —   | —     | yes     |
| `GOOGLE_REDIRECT_URI`     | yes | —   | —     | no      |
| `APP_URL` / `WEB_ORIGIN`  | yes | —   | —     | no      |
| `ADMIN_ORIGIN`            | yes | —   | —     | no      |
| `COOKIE_DOMAIN`           | yes | —   | —     | no      |
| `API_INTERNAL_URL`        | —   | yes | yes   | no      |
| `NEXT_PUBLIC_LEARNER_URL` | —   | —   | yes   | no      |
| `SUPABASE_URL`            | yes | —   | —     | no      |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | — | —     | yes     |
| `SUPABASE_STORAGE_BUCKET` | yes | —   | —     | no      |

The API column means the **API Vercel project**; web and admin are separate projects and must not
receive those values. `DEV_AUTH_ENABLED=false` on every deployed environment. The API intentionally
refuses to boot in production with the development secret or with development auth enabled.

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
