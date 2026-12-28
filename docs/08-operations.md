# Prashnex — Infrastructure, Deployment and Runbooks

Version 1.0 · Last updated: 2026-11-13

## 1. Environments

| Environment | Purpose                      | Data             | Access            |
| ----------- | ---------------------------- | ---------------- | ----------------- |
| Local       | Development                  | Seeded demo data | Developer         |
| Staging     | Integration, UAT, load tests | Synthetic/demo   | Team, reviewers   |
| Production  | Live learners                | Real data        | Ops, super admins |

Separate managed Postgres, Redis, S3 buckets, OAuth clients and secrets per environment. No
production data is copied into staging. Database URLs and credentials are injected from the
platform secret manager; `.env` files are local-only.

## 2. Deployment topology (target)

> For the current managed-cloud launch (Supabase Postgres + Storage, all three apps on Vercel
> including the API) use `docs/13-cloud-deployment.md`. The AWS topology below remains the
> scale-out reference, not the first deployment.

```
Route 53 / DNS
  └── CDN + WAF (CloudFront/Cloudflare)
        ├── web (Next.js container(s), 2+ AZ)
        ├── admin (Next.js container, restricted IP/VPN recommended)
        └── api (NestJS container(s), 2+ AZ behind ALB)
              ├── PostgreSQL (managed, Multi-AZ, PITR)
              ├── Redis (managed, AUTH + TLS)
              ├── S3 (private; signed URLs)
              └── workers (BullMQ, separate container)
```

Region: `ap-south-1` (Mumbai) initially for Nepal latency. Multi-region is a documented scale path,
not v1. Images are immutable and tagged by git SHA. Containers run as non-root with read-only roots
where possible.

Dockerfiles for `apps/api`, `apps/web` and `apps/admin` build from the monorepo root (context must
be the repository root).

## 3. CI/CD

- **CI:** GitHub Actions `ci.yml` — install, build packages, lint, typecheck, schema validate,
  migrate against disposable Postgres, tests, build, dependency audit, secret scan.
- **CD (planned):** build and push images with a SHA tag; deploy to staging automatically on `main`;
  production requires a manual approval gate and a green staging smoke test; run migrations as a
  one-off job before rolling API instances.
- **Rollback:** deploy the previous immutable image. Database changes follow expand/contract so the
  previous app version remains compatible.
- **Migration policy:** additive first (add nullable columns/tables), backfill in a batch job, switch
  reads, then remove old fields in a later release. Never drop a column and deploy dependent code in
  the same step. Prisma migrations are reviewed in PRs and applied with `migrate deploy` in
  production (never `migrate dev`).

## 4. Configuration and secrets

Required production variables: `DATABASE_URL`, `REDIS_URL`, `SESSION_SECRET` (≥ 32 random bytes),
`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `APP_URL`, `WEB_ORIGIN`,
`ADMIN_ORIGIN`, `COOKIE_DOMAIN` (when web/admin use subdomains), storage credentials, `SENTRY_DSN`
(optional). Session timeouts use `SESSION_IDLE_MINUTES` (default 720) and `SESSION_ABSOLUTE_DAYS`
(default 30); the idle window cannot exceed the absolute lifetime. `DEV_AUTH_ENABLED` must be false; the
API refuses to boot in production with it enabled or with the development session secret.

Secrets are rotated on a schedule and immediately after any suspected exposure. Rotating
`SESSION_SECRET` invalidates peppered IP hashes and session-bound CSRF tokens (sessions themselves
stay valid, and the browser receives a fresh CSRF cookie on its next request); rotate it as one step.

Daily-question emails use Resend. Set `RESEND_API_KEY`, `EMAIL_FROM` (a verified sender) and
`CRON_SECRET` in the API environment. Vercel Cron calls `GET /api/v1/updates/send-daily` with
`Authorization: Bearer <CRON_SECRET>` every day at 00:15 UTC (05:45 Nepal time). The endpoint sends
at most one daily email per active subscriber per Nepal day. Without `RESEND_API_KEY` the signup
still works and the cron endpoint returns 503; no email is sent.

Donations use eSewa ePay v2, Khalti ePayment (KPG-2) and connectIPS. Set the
`ESEWA_*`, `KHALTI_*` and `CONNECTIPS_*` variables from `.env.example` in the API environment.
Each provider is disabled until its settings are complete, and in production only providers with
`*_MODE=production` are enabled. Set `APP_URL` to the public web origin: payment callbacks return
there (`/api/v1/donations/...`), verify the payment with the provider server-to-server, then redirect
to `/en/support` or `/ne/support`. Register `${APP_URL}/api/v1/donations/connectips/callback/success`
and `.../failure` (or the `CONNECTIPS_SUCCESS_URL` / `CONNECTIPS_FAILURE_URL` values) with NCHL.
Donation rows are stored in `donations`. International card payments with Stripe are not
implemented yet; the support page shows them as coming soon.

## 5. Health, monitoring and alerts

- Liveness: `/api/v1/health/live`; readiness: `/api/v1/health/ready` (DB check).
- Structured JSON logs with `requestId`, route, status, latency, error code; no PII or tokens.
- Metrics/alerts: 5xx rate > 1% for 5 min; p95 API latency > 400 ms for 10 min; attempt-submit
  failure > 0.1%; queue age > 5 min; DB connections > 80%; backup failure; TLS expiry < 14 days;
  auth failure spike; disk/storage > 80%.
- Uptime checks from at least two regions.
- Error tracking groups by release; every alert links to a runbook section.

## 6. Backup and restore

- Managed Postgres automatic backups + point-in-time recovery (target RPO ≤ 5 min).
- Daily logical dump retained 30 days in a separate account/bucket with object lock if available.
- S3 versioning on question assets; lifecycle rules aligned with retention policy.
- **Monthly restore drill:** restore latest snapshot to a scratch database, run schema checks and
  the smoke test, record duration and anomalies. RTO target ≤ 1 hour.
- Restore procedure:
  1. Declare incident and freeze writes if data corruption is ongoing.
  2. Provision a new database from PITR/snapshot at the chosen timestamp.
  3. Validate migrations (`prisma migrate status`) and row counts; run health + smoke test.
  4. Update the connection secret/parameter store, restart API, verify attempts/results integrity.
  5. Communicate status; preserve forensic logs; complete an incident review.

## 7. Incident response runbook

1. **Detect & declare:** confirm the alert, open an incident channel, assign Incident Commander and
   Scribe. Record timestamps in UTC.
2. **Assess:** user impact, data integrity, security exposure, whether an active mock window is
   affected. Check recent deploys and migration timestamps.
3. **Stabilise:** roll back the last deploy if correlated; disable a feature flag; scale out; fail
   over the database if required. Prefer preserving data over restoring service quickly.
4. **Communicate:** status page and in-app banner for learner-facing incidents. Never speculate on
   cause or blame.
5. **Recover:** apply the fix, verify with smoke tests and targeted checks, then gradually restore
   traffic.
6. **Review:** blameless postmortem within 5 working days: timeline, root cause, contributing
   factors, detection gaps, action items with owners and dates. S1/S2 incidents require a follow-up
   test or guardrail.

Security incidents additionally: preserve logs, rotate secrets, notify legal/privacy owners, assess
notification obligations with counsel, and do not delete evidence.

## 8. Release checklist (every production release)

- [ ] CI green; schema migration reviewed and reversible/expand-contract compliant
- [ ] Backup verified within the last 24h; restore drill current
- [ ] Feature flags set for the release; dark-launch where possible
- [ ] Smoke test on staging; critical-path E2E green; accessibility spot-check
- [ ] Error tracking release tagged; dashboards open during rollout
- [ ] Rollback image identified and tested in staging
- [ ] On-call and support informed; content team aware of new exams/questions
- [ ] Post-deploy: health, login, catalog, practice, submit, results, admin review verified
- [ ] Release notes and changelog updated

## 9. Capacity and cost

v1 target: 10,000 registered users, 3,000 concurrent test takers. API is stateless and horizontally
scalable; Postgres connection pooling (PgBouncer) before increasing instance count. Redis-backed
rate limiting and queues required before multi-instance rollout (currently in-memory limitation).
Caching public catalog at the CDN keeps most anonymous traffic off the API. Budget alerts at 50/80/100%
of the monthly infrastructure allowance.

## 10. Data operations

- **Before any bulk user cleanup or deletion, run `npm run db:backup`.** It writes every public
  table to a timestamped JSON file under `backups/` (git-ignored). Keep the file until the cleanup
  is verified. Use Supabase point-in-time recovery for a full restore, and the backup file for
  row-level recovery.
- User cleanup checklist:
  1. Run `npm run db:backup` and confirm the file, row counts, and checksum.
  2. Reassign questions or other restricted records owned by users you plan to delete.
  3. Delete only the target accounts.
  4. Verify remaining user and content counts, then revoke any temporary sessions.
- Data export/deletion requests are handled through a documented support workflow with identity
  verification; account deletion is available in settings.
- Analytics events are consent-gated and pseudonymous; retention 24 months for raw events.
- Privileged admin actions are audited and log retention is 7 years.
- Production access is least-privilege, MFA-protected, and reviewed quarterly.

## 11. Known operational gaps before launch

Redis-backed distributed rate limiting and queues; CD pipeline with approval gates and IaC; MFA
enforcement; malware scanning for uploads; automated restore verification job; status page; on-call
rotation; CDN/WAF configuration; formal DPA review of vendors. These are tracked in
`docs/11-launch-checklist.md`.
