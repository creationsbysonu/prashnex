# Prashnex — Testing Strategy

Version 1.0 · Last updated: 2026-11-13

## 1. Principles

1. Test the rules that protect learner trust, money and assessment integrity first.
2. Keep domain logic pure so it can be tested without a database or browser.
3. Test authorization on the server for every role, never only UI visibility.
4. Prefer deterministic, seeded fixtures; never use production personal data.
5. A bug fix adds a regression test. A new permission adds a negative test.
6. Tests must be runnable by a new developer with two commands: `npm test` and `npm run smoke`.

## 2. Test pyramid

| Layer | Scope | Tooling | Cadence |
|---|---|---|---|
| Unit | Scoring, assembly, recommendations, mastery, spaced repetition, RBAC, zod schemas, privacy helpers | `node:test` via `tsx` | Every commit |
| Integration | API controllers → services → Postgres; auth, permissions, lifecycle, attempts | Supertest + disposable Postgres (next increment) | Every PR |
| Contract | OpenAPI schema vs. client expectations | Schema diff check (next increment) | Every PR |
| E2E | Google/dev sign-in → onboarding → practice → mock → submit → review; admin review | Playwright (next increment) | Every PR/nightly |
| Accessibility | axe on public, auth, onboarding, runner, results, admin | axe-core/Playwright + manual keyboard/SR | Every PR + pre-launch audit |
| Performance | Catalog latency, runner p95, submit success, 3k concurrent takers | k6/Artillery (Month 5) | Weekly + pre-launch |
| Security | AuthZ matrix, IDOR, CSRF, injection, dependency/secret scans | Integration tests + ZAP + npm audit + gitleaks | PR + external review |
| Visual/responsive | Mobile 360px, tablet, desktop, dark mode, Nepali text | Playwright screenshots + device lab | Milestone |

## 3. Implemented today

- `packages/content-engine/test/scoring.test.ts` — 8 cases: counts, percentage, negative marking,
  zero floor, negative-total policy, per-section overrides, skipped accuracy, pass/fail, invalid rules,
  empty attempt, percentile cohort guard.
- `packages/content-engine/test/assembly.test.ts` — 9 cases: count, dedupe, deterministic seed,
  unseen preference, topic quotas, exclusions, difficulty range, shortfall, weighted difficulty.
- `packages/content-engine/test/learning.test.ts` — 13 cases: mastery prior/updates/difficulty weight,
  readiness caution/coverage, recommendation reason codes/order/limit, spaced repetition intervals
  and reset.
- `apps/api/test/privacy.test.ts` — token hashing, IP pepper, email masking.
- `apps/api/test/schemas.test.ts` — one-correct-option rule, duplicate options, mock template
  requirement, onboarding defaults, locale validation.
- `scripts/smoke.mjs` — running API: health, catalog, exam detail, dev sign-in, onboarding, attempt
  start with sanitized payload, answer autosave, resume, submit, explanation release, dashboard,
  session listing.

Result at time of writing: 40 unit tests passing, 1 smoke path passing, typecheck/lint/build green.

## 4. Critical test matrix (target)

### Scoring and timing

| Case | Expected |
|---|---|
| All correct | 100%, no negative effect |
| All wrong, negative 0.25 | zero floor, correct 0, incorrect n |
| Skipped questions | zero score, excluded from accuracy |
| Section-specific marks | per-section totals and breakdown |
| Submit after expiry | auto-submit, status EXPIRED, answers preserved |
| Duplicate submit | idempotent, same result |
| Stale answer revision | ignored, latest server state returned |
| Answer for another attempt/question | 404/400, no write |

### Authorization

| Actor | Action | Expected |
|---|---|---|
| Learner | Create question | 403 |
| Contributor | Approve own question | 403 |
| Reviewer | Publish approved question | 200 + audit |
| Support | Read full learner email | masked only |
| Admin | Manage flags | 200 + audit |
| Super admin | Change role | 200 + audit |
| Anonymous | Start attempt | 401 |
| User A | Read user B's attempt | 404 |

### Content lifecycle

Draft → submit → revise → resubmit → approve → publish → unpublish → deprecate → archive; every
illegal transition returns 400; every allowed transition writes `QuestionReview` and `AuditLog`;
published questions never appear in assembly after unpublish.

### Resilience

Refresh mid-attempt; offline answer then reconnect; server restart; Redis unavailable (must not
break attempts); slow 3G; token expiry during a test (re-auth preserves attempt).

## 5. Test data and environments

- Seeded accounts and demo content flagged `isDemo`; demo questions are original and clearly not
  official past papers.
- Tests use a dedicated database created per run; never production.
- Factories/builders for attempts and questions to avoid brittle hard-coded IDs.
- E2E creates its own learner and cleans up; no shared mutable state between suites.
- Nepali fixtures cover Devanagari rendering, long strings and fallback behaviour.

## 6. CI gates

Every pull request: install → build packages → lint → typecheck → Prisma validate → migrate deploy
against disposable Postgres → unit tests → build all apps → `npm audit --audit-level=high` →
gitleaks. Main additionally runs the API smoke test against an ephemeral API.

Before launch: Playwright suite, axe checks, load test report, restore drill evidence, security
review remediation log, manual cross-browser matrix, Nepali content review sign-off.

## 7. Coverage targets and limitations

Targets: ≥ 90% line/branch for `content-engine` scoring/assembly; ≥ 80% for authorization and
attempt services; no target for UI markup, where behaviour is covered by E2E and accessibility
checks.

Known gaps (tracked): browser E2E, automated accessibility CI, load tests, API integration tests
with Supertest, Socket/queue tests, payment tests (not in v1), visual regression baseline. These are
explicit launch gates, not silent omissions.

## 8. Bug severity and triage

| Severity | Definition | Response |
|---|---|---|
| S1 Critical | Data loss, answer leakage, auth bypass, security breach, widespread outage | Immediate; rollback if needed; incident review |
| S2 High | Broken critical flow for many users, wrong scores, inaccessible runner | Same day; fix or disable flag |
| S3 Medium | Degraded non-critical feature, confusing UI, incorrect secondary copy | Next sprint |
| S4 Low | Cosmetic, minor copy, edge-case polish | Backlog |

A defect is not closed without a regression test where technically feasible.
