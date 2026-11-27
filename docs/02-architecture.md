# Prashnex — System Architecture and Data Model

Version 1.0 · Last updated: 2026-11-13 · See `docs/adr/` for decision records.

## 1. Architectural drivers

1. **Mobile-first reliability in Nepal.** Intermittent connectivity must not cost a learner answers.
2. **Assessment integrity.** Scoring and timing are server-authoritative; answers must never leak
   before release.
3. **Content governance.** Question lifecycle, versioning and auditability are first-class.
4. **Small team, $100k budget.** Managed services, one language (TypeScript), minimal moving parts.
5. **Future clients.** A versioned REST API must serve web, admin and later native apps identically.
6. **Bilingual content and UI.** Locale is a dimension of content, not an afterthought.

## 2. System context

```mermaid
flowchart LR
  L[Learner<br/>web / PWA] -->|HTTPS| CDN[CDN + WAF]
  A[Admin / Reviewer<br/>web] -->|HTTPS + MFA| CDN
  CDN --> WEB[Next.js web<br/>apps/web]
  CDN --> ADM[Next.js admin<br/>apps/admin]
  WEB --> API[NestJS API<br/>apps/api /api/v1]
  ADM --> API
  M[Mobile apps<br/>future] -.->|REST + bearer| API
  API --> PG[(PostgreSQL<br/>primary + read replica)]
  API --> RD[(Redis<br/>cache, rate limit, queues)]
  API --> S3[(S3 object storage<br/>question images, imports)]
  WORK[BullMQ workers] --> RD
  WORK --> PG
  WORK --> S3
  WORK --> MAIL[Transactional email]
  API --> GOOGLE[Google OIDC]
  API --> OTEL[Logs / metrics / errors]
  WEB --> AN[First-party analytics<br/>consent gated]
```

## 3. Repository structure

```
prashnex/
├── apps/
│   ├── web/                 # Next.js learner web + PWA
│   ├── admin/               # Next.js admin & content portal
│   └── api/                 # NestJS REST API + BullMQ workers
├── packages/
│   ├── ui/                  # design system (tokens, primitives)
│   ├── types/               # zod schemas + shared TS types + RBAC matrix
│   ├── config/              # eslint, tsconfig, env validation presets
│   └── content-engine/      # scoring, assembly, recommendations, mastery
├── prisma/                  # schema + migrations + seed (api-owned)
├── infra/                   # IaC, container definitions, deploy manifests
├── docs/                    # PRD, ADRs, runbooks, guides
├── .github/workflows/       # CI/CD
└── docker-compose.yml       # local Postgres + Redis + MinIO
```

Dependency direction: `apps/* → packages/*`; `packages/*` never import from apps. The
`content-engine` is pure TypeScript with no I/O, so it is unit-testable and reusable by workers,
API and future ML pipelines.

## 4. Application architecture

### 4.1 Web (Next.js)

- App Router, React Server Components for public/SEO pages, client components only for interactive
  surfaces (runner, builder, charts).
- Locale-segmented routes (`/en/...`, `/ne/...`) with middleware negotiation and cookie preference.
- Server-side calls to the API with the learner's session cookie forwarded; no tokens in JS.
- Test runner is a client state machine with IndexedDB/localStorage draft autosave plus debounced
  server sync. Answer state is write-ahead local, idempotent server merge.
- PWA: manifest, app-shell service worker, offline fallback, install prompt; attempt sync queue.

### 4.2 Admin (Next.js)

Separate deployment and origin, same API, stricter headers, MFA step-up for privileged mutations.
No learner-facing bundles.

### 4.3 API (NestJS, modular monolith)

```
src/
├── modules/
│   ├── auth/          # Google OIDC, sessions, step-up MFA hooks
│   ├── users/         # profile, preferences, account lifecycle, data export/delete
│   ├── catalog/       # exams, versions, subjects, topics, objectives (public + admin)
│   ├── questions/     # drafts, lifecycle, versions, imports, reports
│   ├── tests/         # templates, sections, assembly, attempts, answers, events, scoring
│   ├── learning/      # mastery, recommendations, spaced repetition, dashboard aggregates
│   ├── admin/         # users, roles, flags, audit, support view
│   └── health/        # liveness/readiness
├── common/            # guards, interceptors, filters, pagination, request context
└── infra/             # prisma, redis, queues, storage, mail, telemetry
```

Clean-architecture boundaries: controllers (transport) → application services (use cases,
authorization) → domain logic in `content-engine`/entities → repositories (Prisma). Prisma models are
never returned directly; explicit DTO mapping prevents accidental leakage (e.g., `correctOptionId`).

**Why modular monolith, not microservices:** transactional consistency for attempts/scoring, one
deploy unit, 3,000 concurrent users fit comfortably on 2–4 API instances. Extraction seams exist at
`content-engine`, workers, and search.

### 4.4 Workers

BullMQ queues: `question-import`, `analytics-rollup`, `notifications`, `content-similarity`,
`export`, `ml-batch`. Retries with exponential backoff, max attempts, dead-letter queue, idempotency
keys, and a dead-letter replay admin action.

## 5. Request lifecycles

### 5.1 Google sign-in

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Web
  participant A as API
  participant G as Google
  B->>W: Click Continue with Google
  W->>A: GET /auth/google/start (sets oauth_tx cookie: state, nonce, PKCE verifier)
  A-->>B: 302 accounts.google.com (state, nonce, S256 challenge, scopes)
  B->>G: Authenticate & consent
  G-->>A: GET /auth/google/callback?code&state (browser redirect)
  A->>A: Validate state vs cookie, exchange code+verifier, verify ID token sig/iss/aud/nonce/exp
  A->>A: Upsert identity (verified email only), link or create user, create session
  A-->>B: 302 /onboarding or /dashboard + HttpOnly session cookie; clear oauth_tx
```

Security: state and PKCE verifier bound to a short-lived signed cookie; nonce checked against ID
token; email must be `email_verified`; no account linking for unverified emails; callback errors are
generic; rate limits on start/callback; session ID rotated on privilege change.

### 5.2 Starting and running an attempt

1. Client requests attempt start with template/practice parameters.
2. API validates eligibility and feature flags, assembles questions server-side (blueprint +
   randomization + unseen-first + exclusion rules), persists attempt + attempt questions + a
   server-computed `expiresAt`, and returns a **sanitized** payload (no `isCorrect`, no explanation).
3. Client renders; each answer POST is idempotent `PUT /attempts/:id/answers/:attemptQuestionId`
   carrying a client revision; server upserts `AttemptAnswer` and bumps `answeredAt`.
4. Integrity events (when enabled) are appended, rate-limited and truncated.
5. Submit finalizes: server checks deadline (grace window), scores from its own records, persists
   result, enqueues analytics/mastery updates, returns result summary.
6. Expiry: a scheduled job plus lazy check on any attempt request auto-submits expired attempts.

### 5.3 Question publication

`draft → in_review → approved → published` with reviewer notes and audit rows on every transition.
Only `published` and non-archived questions are assemblable. Publishing requires reviewer role;
self-review is blocked. Changes to a published question create a new version and require re-approval.

## 6. Data model (ERD)

Core entities are shown; every entity uses non-guessable UUID primary keys, `createdAt`/`updatedAt`,
and soft deletion (`deletedAt`) where learner-visible. All learner-owned tables carry `userId`
indexes, and `organizationId` (nullable) for future institutional use.

```mermaid
erDiagram
  USER ||--o{ IDENTITY_PROVIDER_ACCOUNT : has
  USER ||--o{ SESSION : has
  USER ||--o{ USER_ROLE : assigned
  ROLE ||--o{ USER_ROLE : grants
  ROLE ||--o{ ROLE_PERMISSION : includes
  PERMISSION ||--o{ ROLE_PERMISSION : in
  USER ||--|| USER_PROFILE : has
  USER ||--o{ USER_EXAM : prepares_for
  USER ||--o{ STUDY_GOAL : sets
  USER ||--o{ BOOKMARK : saves
  USER ||--o{ PERSONAL_NOTE : writes
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ SUPPORT_REQUEST : opens
  USER ||--o{ CONSENT : grants

  EXAM ||--o{ SYLLABUS_VERSION : versions
  SYLLABUS_VERSION ||--o{ SUBJECT : contains
  SUBJECT ||--o{ SYLLABUS_SECTION : contains
  SYLLABUS_SECTION ||--o{ TOPIC : contains
  TOPIC ||--o{ SUBTOPIC : contains
  SUBTOPIC ||--o{ LEARNING_OBJECTIVE : defines
  EXAM ||--o{ USER_EXAM : targeted_by
  EXAM ||--o{ TEST_TEMPLATE : defines

  QUESTION ||--o{ QUESTION_OPTION : has
  QUESTION ||--o{ QUESTION_TRANSLATION : translated
  QUESTION ||--o{ QUESTION_ASSET : includes
  QUESTION ||--o{ QUESTION_VERSION : versioned
  QUESTION ||--o{ QUESTION_REVIEW : reviewed
  QUESTION ||--o{ QUESTION_REPORT : reported
  QUESTION ||--o{ BOOKMARK : bookmarked
  QUESTION ||--o{ ATTEMPT_QUESTION : appears_in
  QUESTION }o--|| TOPIC : belongs_to
  QUESTION }o--o| LEARNING_OBJECTIVE : assesses
  QUESTION }o--o| QUESTION_SOURCE : cites
  QUESTION }o--o| USER : authored_by
  QUESTION ||--o{ QUESTION_TAG : tagged
  TAG ||--o{ QUESTION_TAG : labels

  TEST_TEMPLATE ||--o{ TEST_SECTION : has
  TEST_TEMPLATE ||--|| TEST_CONFIGURATION : configured_by
  TEST_TEMPLATE ||--o{ TEST_ATTEMPT : instantiated_as
  TEST_ATTEMPT ||--o{ ATTEMPT_QUESTION : contains
  ATTEMPT_QUESTION ||--o{ ATTEMPT_ANSWER : answered_by
  TEST_ATTEMPT ||--o{ ATTEMPT_EVENT : logs
  TEST_ATTEMPT ||--o| TEST_RESULT : produces
  TEST_ATTEMPT }o--o| USER : taken_by

  USER ||--o{ MASTERY_ESTIMATE : estimated
  TOPIC ||--o{ MASTERY_ESTIMATE : measured_on
  USER ||--o{ RECOMMENDATION : receives
  USER ||--o{ ACTIVITY_EVENT : generates
  USER ||--o{ REVIEW_SCHEDULE : schedules
  QUESTION ||--o{ REVIEW_SCHEDULE : due

  FEATURE_FLAG ||--o{ FEATURE_FLAG_OVERRIDE : overrides
  AUDIT_LOG }o--o| USER : actor
  CONTENT_IMPORT_JOB ||--o{ QUESTION : imports
  SUBSCRIPTION_PLAN ||--o{ ENTITLEMENT : grants
  USER ||--o{ SUBSCRIPTION : holds
  SUBSCRIPTION ||--o{ PAYMENT_TRANSACTION : paid_by
```

### 6.1 Table inventory and key constraints

| Table | Purpose | Key constraints / notes |
|---|---|---|
| `User` | Account root | unique `emailNormalized`, status enum, `deletedAt`, `organizationId?` |
| `IdentityProviderAccount` | Google (later Apple/OTP) | unique `(provider, providerAccountId)`, `providerEmail` |
| `Session` | Opaque sessions | unique `tokenHash`, `expiresAt`, `revokedAt`, `lastSeenAt`, ip/ua (truncated) |
| `Role`, `Permission`, `UserRole`, `RolePermission` | RBAC | unique `(userId, roleId)`, `(roleId, permissionId)` |
| `UserProfile` | Display name, avatar, confidence, locale | unique `userId` |
| `UserPreference` | Language, theme, reduced motion, notifications | unique `userId` |
| `Exam`, `SyllabusVersion`, `Subject`, `SyllabusSection`, `Topic`, `Subtopic`, `LearningObjective` | Syllabus tree | unique slugs per parent; `isActive`; `sortOrder`; versioned |
| `Question` | MCQ root | `publicId`, status, difficulty, `correctOptionId`, exposure stats |
| `QuestionOption` | Options | unique `(questionId, sortOrder)`; exactly one correct for v1 |
| `QuestionTranslation` | Locale stem/explanation | unique `(questionId, locale)` |
| `QuestionVersion` | Immutable snapshots | unique `(questionId, version)`; JSON snapshot |
| `QuestionReview` | Review transitions | reviewerId, decision, notes, timestamps |
| `QuestionReport` | Learner reports | status triage enum, resolution notes |
| `QuestionAsset` | Images/diagrams | storageKey, mime, checksum, alt text |
| `QuestionSource` | Citation/reference | title, url, publisher, year |
| `TestTemplate`, `TestSection`, `TestConfiguration` | Mock structure | durations, negative marks, release policy, randomization |
| `TestAttempt` | Attempt state machine | `status`, `startedAt`, `expiresAt`, `submittedAt`, unique resume guard |
| `AttemptQuestion` | Ordered question set | unique `(attemptId, position)`, snapshot of question version |
| `AttemptAnswer` | Selected option, confidence, time | unique `(attemptQuestionId)`, `revision` for idempotency |
| `AttemptEvent` | Integrity/interaction events | append-only, rate-limited payload |
| `TestResult` | Final score | score, percentage, counts, per-topic JSON |
| `Bookmark`, `PersonalNote` | Learner private data | unique `(userId, questionId)` for bookmark |
| `StudyGoal` | Weekly target | unique `(userId, weekStart)` |
| `Recommendation` | Generated next actions | reason code, payload JSON, dismissedAt |
| `MasteryEstimate` | Per learner/topic | unique `(userId, topicId)`, alpha/beta or rating, sample count |
| `ReviewSchedule` | Spaced repetition | unique `(userId, questionId)`, `dueAt`, `intervalDays` |
| `ActivityEvent` | Analytics events | pseudonymized, consent-gated, partitioned monthly |
| `Notification` | In-app notifications | readAt, type, payload |
| `FeatureFlag`, `FeatureFlagOverride` | Rollout control | unique key; override by user/role |
| `AuditLog` | Privileged actions | actor, action, target, before/after JSON, requestId |
| `SupportRequest` | Contact/support | status, category, assignee |
| `ContentImportJob` | Import pipeline | status, counts, error report key, startedBy |
| `SubscriptionPlan`, `Entitlement`, `Subscription`, `PaymentTransaction` | Monetization placeholders | no live charging in v1 |

**Indexing strategy:** attempt lookups `(userId, status, createdAt)`; question assembly
`(topicId, status, difficulty)`; analytics `(userId, occurredAt)` and `(name, occurredAt)`;
session `(tokenHash)`; audit `(createdAt, actorId)`; full-text GIN on question stem and translations.
`AttemptAnswer` uses `(attemptId)` denormalization for fast result computation.

**Retention:** raw `ActivityEvent` 24 months (aggregates longer), `Session` purged 90 days after
expiry, audit logs 7 years, support tickets 24 months, deleted-account PII anonymized within 30 days.

## 7. API design

- Base path `/api/v1`, REST, JSON, cursor pagination, `X-Request-Id` echoed, RFC 7807 problem
  details, idempotency keys on submit and answer writes.
- OpenAPI 3.1 generated from Nest DTOs, served at `/docs` in non-production.
- Auth: session cookie for web/admin; `Authorization: Bearer` reserved for future native clients.
- Errors never reveal whether an email exists; validation messages are field-scoped.
- Rate limits: auth 10/min/IP, answers 120/min/user, report 5/min/user, imports 5/hour/user.
- Public cache: catalog endpoints `s-maxage=300, stale-while-revalidate=600`. Attempt endpoints
  `no-store`.

## 8. Caching and search

- Redis: per-user dashboard fragments (60 s), public catalog (5 min), rate-limit counters, queue.
- Question assembly reads from Postgres with covering indexes; hot published questions may be cached
  by ID but never in a way that exposes answers.
- Postgres FTS (`tsvector` generated columns + GIN, `pg_trgm` for similarity). A `SearchPort`
  interface allows a Meilisearch/OpenSearch adapter later without touching callers.

## 9. Security architecture

See `docs/06-threat-model.md`. Highlights: CSP with nonces, HSTS, CSRF double-submit for cookie
mutations plus SameSite, strict CORS allowlist, helmet headers, zod validation at every boundary,
Prisma parameterization, upload validation (magic bytes, size, re-encode images), malware-scan hook,
least-privilege DB roles, KMS-managed secrets, audit logging, admin MFA step-up.

## 10. Observability and operations

- JSON logs with `requestId`, `userId` (hashed), `route`, `latencyMs`, `status`, `errorCode`.
- Metrics: request rate/latency/error by route; DB pool; queue depth/age; auth failures; attempt
  submit success; scoring mismatch counter (server vs. expected invariant).
- Alerts: p95 latency, 5xx rate > 1%, queue age > 5 min, failed logins spike, backup failure,
  certificate expiry, DB connections > 80%.
- Health: `/health/live` (process), `/health/ready` (DB + Redis).
- Backups: PITR daily snapshot + WAL, monthly restore drill, documented in runbooks.

## 11. Scaling path

| Stage | Users / concurrency | Changes |
|---|---|---|
| v1 | 10k / 3k | 2–4 API containers behind ALB, managed Postgres (2 vCPU/8 GB + replica), Redis, CDN |
| v2 | 50k / 10k | Read replica for analytics, dedicated worker pool, PgBouncer, cache warming |
| v3 | 250k+ | Partition `ActivityEvent`, extract analytics/ML batch, search cluster, multi-AZ; consider service extraction at domain seams |

## 12. Technology decisions summary

Next.js 15 + React 19 + Tailwind; NestJS 11 + Prisma; PostgreSQL 16 + Redis 7; Supabase Storage
(private bucket, signed URLs);
Docker + GitHub Actions; OpenAPI; Vitest/node:test for unit, Supertest for integration, Playwright
for E2E. Full rationale in ADRs 0001–0005 and forthcoming 0006+.
