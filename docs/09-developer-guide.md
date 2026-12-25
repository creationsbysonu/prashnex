# Prashnex — Developer Guide

Version 1.0 · Last updated: 2026-11-13

## 1. Prerequisites

- Node.js ≥ 20.11 (repo verified on Node 24)
- npm ≥ 10 (workspaces)
- Docker (Postgres, Redis, MinIO)
- Optional: Google OAuth web client for real sign-in

## 2. First run

```bash
npm install
cp .env.example .env
# Replace SESSION_SECRET with: openssl rand -hex 32

docker compose up -d postgres redis
npm run db:generate
npm run db:migrate
npm run db:seed
```

Local Postgres is exposed on **5433** because 5432 may already be used by another project. The
`.env.example` already points at 5433. CI uses 5432 via service container configuration.

Start each app in its own terminal:

```bash
npm run dev:api                 # http://localhost:4000/api/v1, docs at /docs
npm run dev:web                 # http://localhost:3000, redirects / → /en
npm run dev -w @prashnex/admin  # http://localhost:3001
```

Sign in at `/en/sign-in` using the development sign-in (visible outside production). Seeded
accounts: `learner@prashnex.dev`, `contributor@prashnex.dev`, `reviewer@prashnex.dev`,
`admin@prashnex.dev`, `super@prashnex.dev`.

## 3. Commands

| Command                  | Purpose                                                |
| ------------------------ | ------------------------------------------------------ |
| `npm run typecheck`      | Strict TypeScript across all workspaces                |
| `npm run lint`           | ESLint (flat config)                                   |
| `npm test`               | Unit tests (engine + API)                              |
| `npm run build`          | Build packages, API, web, admin                        |
| `npm run build:packages` | Build `types` and `content-engine` to `dist`           |
| `npm run db:generate`    | Prisma client                                          |
| `npm run db:migrate`     | `prisma migrate dev`                                   |
| `npm run db:deploy`      | Apply reviewed migrations with `prisma migrate deploy` |
| `npm run db:bootstrap`   | Production-safe roles + first admin (no demo data)     |
| `npm run db:seed`        | Idempotent demo seed (refuses production)              |
| `npm run smoke`          | End-to-end API path against a running API              |
| `npm run format`         | Prettier write                                         |
| `npm run verify`         | lint + typecheck + tests + build                       |

## 4. Project rules

1. Business rules belong in `packages/content-engine` or API services, never in React components.
2. Validate every request body/query with a zod schema from `packages/types` via `ZodPipe`.
3. Never return Prisma models directly; map to explicit DTOs. Attempt payloads must never contain
   `isCorrect` or explanations before release.
4. Every privileged action writes an `AuditLog` row with actor, target, request ID.
5. Enforce authorization on the server with `@RequirePermissions`; the UI is not the boundary.
6. `packages/content-engine` must stay pure (no Prisma, no network) so it remains testable.
7. Schema changes: add nullable columns/tables first, backfill, then tighten. Never combine a
   destructive migration with dependent code in one release.
8. Add a regression test for every bug fix and a negative authorization test for every permission.
9. All learner-facing strings go through the dictionaries in `apps/web/src/i18n` (secondary legal
   pages are pending translation).
10. Do not log tokens, raw IPs, emails, or answer content.

## 5. How the teaching loop fits together

- `POST /attempts` assembles questions server-side from published content, persists the attempt and
  a server deadline, and returns a sanitized payload.
- The runner updates its local draft immediately and `PUT`s answers with a monotonic revision.
- `POST /attempts/:id/submit` flushes, scores from server-stored answers using
  `packages/content-engine`, writes `TestResult`, mastery and review schedules, and emits an event.
- `GET /attempts/:id/result` respects the template's release policy.
- `GET /learning/dashboard` aggregates results, mastery, due reviews and recommendations.

## 5a. GRE, TOEFL and NEC mock blueprints

Full mocks follow the official ETS structures rather than a generic section list. Section order,
item counts, timing and score scales are pinned in the template definition and mirrored into
`TestConfiguration.config.blueprint`.

| Form | Sections | Items | Clock | Scores |
|---|---|---|---|---|
| GRE General Test | Analytical Writing (1 essay), Verbal 1 (12), Verbal 2 (15), Quant 1 (12), Quant 2 (15) | 55 | 30 + 18 + 23 + 21 + 26 = 118 min | AWA 0–6; Verbal and Quant 130–170 |
| TOEFL iBT 2026 | Reading modules 1–2, Listening modules 1–2, Writing, Speaking | 25 + 25 + 24 + 23 + 12 + 11 = 120 | 15 + 15 + 15 + 14 + 23 + 8 = 90 min | 1.0–6.0 per skill |
| NEC Licence (Computer Engineering, ACtE) | One paper covering all 10 chapters | 100 | 120 min | 100 marks (1 per question; pass 50; no negative marking) |

- GRE content lives in `apps/api/prisma/gre-content.ts` (blueprint and mock assembly),
  `gre-verbal.ts` and `gre-quant.ts` (items). Section 1 of each measure carries the easier half of the
  items and Section 2 the harder half, standing in for the routing and adaptive modules. The retired
  Analyze an Argument task is deactivated by the seed.
- TOEFL content lives in `apps/api/prisma/toefl-content.ts` (ten practice sets),
  `toefl-mocks.ts` (form assembly plus the Build a Sentence, Listen and Repeat, Take an Interview and
  extra listening pools). Writing is 10 Build a Sentence items plus one email and one academic
  discussion; Speaking is seven Listen and Repeat items plus four interview questions.
- Changing a blueprint means editing the mock assembler and re-running `npm run db:seed`; the seed
  re-creates sections and pins the resolved question ids.
- TOEFL scores use the ETS 1–6 band scale in `packages/content-engine/src/toefl-scoring.ts`
  (0.5 increments, overall = rounded average of the four sections, CEFR mapping and comparable
  0–120 midpoint). Reading and Listening come from server-scored MCQs; Writing adds the ten Build
  a Sentence items and two 0–5 rubric ratings; Speaking sums eleven 0–5 rubric ratings. Learners
  save rubric ratings after submission through `PUT /attempts/:id/open-responses/:attemptQuestionId/score`
  (stored in `attempt_answers.selfScore`). `GET /attempts/:id/result` returns `toefl` with the
  validated section and overall report.
- NEC content lives in `apps/api/prisma/nec-content.ts`: the 10-chapter, 60-sub-section Computer
  Engineering syllabus, a 120-question bank with two items per sub-section, and ten mock forms
  (`nec-mock-1` … `nec-mock-10`). Each mock pins 100 questions (ten from each chapter) and uses
  the NEC pattern of 1 mark per question, 2 hours, pass mark 50, no negative marking. The seed
  creates the `nec-license` exam and all ten templates; the result view adds NEC branding and the
  Pass/Fail label against 50/100.

## 6. OAuth setup

Google Cloud Console → APIs & Services → Credentials → OAuth 2.0 Client ID (Web application).
Authorized redirect URI: `http://localhost:4000/api/v1/auth/google/callback`. Set client ID/secret
and redirect URI in `.env`. Scopes are limited to `openid email profile`. The callback verifies
state, PKCE, nonce, issuer, audience and `email_verified` before creating a session.

In production the redirect URI is the public web origin, for example
`https://www.example.com/api/v1/auth/google/callback`, because Vercel proxies `/api/v1` to the API.
When web and admin use different subdomains, set `COOKIE_DOMAIN` to the parent domain so both share
the session. Full deployment steps are in `docs/13-cloud-deployment.md`.

## 7. Troubleshooting

| Symptom                                        | Cause / fix                                                                                        |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `Environment variable not found: DATABASE_URL` | Run from repo root or ensure `.env` exists; Prisma CLI loads root `.env`, seed loads it explicitly |
| Postgres port conflict                         | Another Postgres is on 5432; Prashnex compose maps to 5433                                         |
| `401` on every call                            | Cookie not set: use the dev sign-in UI or `curl -c/-b`; check `WEB_ORIGIN`/CORS                    |
| Google sign-in redirects to error              | Redirect URI mismatch, missing credentials, or clock skew                                          |
| API starts then exits                          | Check JSON logs: env validation, Prisma connection, missing migration                              |
| Web cannot reach API in `next dev`             | Set `API_INTERNAL_URL`; on Vercel it must stay unset (service routing owns `/api/v1`)              |
| Styling missing                                | Tailwind v4 requires `@import "tailwindcss"` and the UI package styles import                      |

## 8. Branching and review

Trunk-based: short-lived branches, PR into `main`, CI required, one reviewer minimum. PR description
states user impact, security implications, migration notes, and test evidence. Commits are focused;
do not mix formatting churn with behavior changes.

## 9. Definition of done for a change

Types and lint pass; tests cover new logic; authorization is tested; no secrets or PII in code/logs;
docs updated when behavior or operations change; feature flags used for risky user-visible changes;
rollback path understood for migrations.
