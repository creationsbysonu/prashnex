# Prashnex — Recommended Implementation Sequence

Version 1.0 · Last updated: 2026-11-13

This is the order in which the foundation is being built. Each increment is independently reviewable,
testable and deployable. The sequence follows dependency order, not UI order: identity and content
integrity first, then the learning loop, then operations and hardening.

## Increment 0 — Repository and guardrails (done)

- npm-workspace monorepo, strict TypeScript, shared config.
- CI: lint, typecheck, unit tests, build, migration validation, dependency audit.
- Local stack: Postgres 16, Redis 7, MinIO via Docker Compose.
- Documentation skeleton and ADRs.

Gate: `npm run verify` passes on a clean checkout; CI is green.

## Increment 1 — Shared domain contracts (done)

- `packages/types`: zod schemas for questions, test configs, attempts, answers, roles/permissions,
  and API DTOs; inferred TS types; role→permission matrix enforced on the server.
- `packages/content-engine`: pure, deterministic logic:
  - scoring (positive/negative marking, section rules, skipped, time),
  - attempt assembly (blueprint quotas, difficulty mix, unseen-first, dedupe),
  - rules-based recommendations with reason codes,
  - mastery updates (Beta-Binomial), spaced repetition (SM-2 inspired),
  - readiness estimate with confidence and caveats.
- Unit tests cover edge cases: zero questions, all skipped, negative floor at zero, single-option,
  duplicate avoidance, unseen prioritization, review scheduling.

Gate: `npm test` covers scoring and assembly edge cases; no I/O in the package.

## Increment 2 — Data layer (done)

- Prisma schema for the full v1 model, UUID primary keys, enums, indexes, soft delete, audit.
- Initial migration + seed for four exams and demo content, clearly marked `isDemo`.
- Repository/query conventions documented; no raw SQL without parameterization.

Gate: `prisma validate`, migration applies to an empty database, seed is idempotent.

## Increment 3 — Identity and sessions (done)

- Google OIDC authorization-code + PKCE flow with state/nonce, verified email, safe linking.
- Opaque session tokens in HTTP-only cookies, hashed at rest, rotation on login, revocation.
- Session listing/revocation endpoints; logout all devices.
- Dev-only sign-in endpoint, disabled unless explicitly enabled outside production.

Gate: integration tests for state mismatch, unverified email, expired session, revoked session, and
role escalation attempts.

## Increment 4 — Catalog and content lifecycle (done, API; admin UI next)

- Public catalog read endpoints with caching headers and SEO slugs.
- Contributor draft creation; reviewer transitions with author≠reviewer enforcement; audit rows.
- Published-only question assembly; version snapshots on edit of published questions.
- Duplicate hint (trigram similarity) and report intake.

Gate: permission tests per transition; published/unpublished visibility tests.

## Increment 5 — Practice and mock attempts (done, core)

- Attempt creation for practice, quick practice and template-based mocks.
- Sanitized question payloads (no answers/explanations before release).
- Idempotent answer upsert with revision, mark-for-review, events.
- Server-authoritative expiry and submission; scoring via `content-engine`.
- Results endpoint with per-topic breakdown and release-policy gating.

Gate: concurrent answer writes, duplicate submit, post-deadline submit, resume after refresh.

## Increment 6 — Learner web experience (done, vertical slice)

- Landing, exam catalog/overview, onboarding, dashboard, practice, runner, results, settings.
- Bilingual dictionaries, locale routing, accessible primitives.
- Local draft autosave + server sync + offline banner.

Gate: E2E happy path in English and Nepali; keyboard-only runner pass.

## Increment 7 — Admin portal (next)

- Review queue, question editor with translation tabs, import wizard, reports, flags, audit viewer.
- MFA step-up before privileged mutations.

## Increment 8 — Analytics, recommendations, PWA (next)

- Event pipeline + consent gate; learner progress charts and readiness methodology.
- Recommendation cards wired to engine output; mistake review and spaced repetition jobs.
- Service worker, offline shell, install prompt, background sync.

## Increment 9 — Hardening and launch (per plan)

- Load tests, security review remediation, restore drill, incident rehearsal, launch checklist.

## Engineering rules for every increment

1. Business rules live in `packages/content-engine` or API services, never in React components.
2. Every mutation validates input with a shared zod schema at the API boundary.
3. Every privileged action writes an audit row with actor, target, before/after and request ID.
4. No endpoint returns a correct option or explanation outside the release policy.
5. New migrations are additive first; destructive changes require a two-step release.
6. Tests accompany the logic they protect; bug fixes add a regression test.
7. Feature-flag anything user-visible that is not launch-critical.
