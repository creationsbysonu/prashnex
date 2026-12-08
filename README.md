# Prashnex

**Practice. Perform. Progress.**

Prashnex is an MCQ-only exam-preparation platform for Nepal, designed to extend to international
exams and native clients. This repository contains the production-oriented foundation: public site,
Google sign-in and sessions, onboarding, practice and timed mock engine, results/review, learner
analytics, content review API, admin portal, shared domain packages, and the delivery documentation.

> This is a working foundation, not the completed six-month product. See [Status](#status) for what
> is implemented and what remains before a controlled beta.

## Stack

- **Web:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, GSAP + ScrollTrigger,
  lottie-web, bespoke SVG illustration
- **Admin:** Next.js 15, TypeScript
- **API:** NestJS 11, REST `/api/v1`, OpenAPI at `/docs`, Prisma 6
- **Database:** PostgreSQL 16 · **Cache/queue:** Redis 7 (queue workers next increment)
- **Storage:** Supabase Storage (private bucket, short-lived signed URLs) · **Auth:** Google OIDC + opaque server sessions
- **Shared:** zod schemas and RBAC (`packages/types`), pure scoring/assembly/recommendation engine
  (`packages/content-engine`), design system (`packages/ui`)
- **Tooling:** npm workspaces, strict TS, ESLint, Prettier, GitHub Actions, Docker Compose

## Repository layout

```
apps/web        Learner web app + PWA (port 3000)
apps/admin      Content/admin portal       (port 3001)
apps/api        NestJS API + Prisma schema (port 4000)
packages/types  Shared schemas, DTO types, role→permission matrix
packages/content-engine  Scoring, assembly, recommendations, mastery, spaced repetition
packages/ui     Design tokens and accessible primitives
docs/           PRD, architecture/ERD, UX, delivery plan, ADRs, threat model, runbooks, guides
scripts/        Smoke test
```

## Quick start

Prerequisites: Node.js ≥ 20.11, Docker.

```bash
npm install
cp .env.example .env            # set SESSION_SECRET; Google credentials optional for dev

docker compose up -d postgres redis
# Local Postgres is mapped to 5433 to avoid clashing with an existing install.

npm run db:generate
npm run db:migrate
npm run db:seed

npm run dev:api                 # http://localhost:4000/api/v1 (docs at /docs)
npm run dev:web                 # http://localhost:3000
npm run dev -w @prashnex/admin  # http://localhost:3001
```

Sign in locally without Google using the development sign-in on the sign-in page, or:

```bash
curl -c cookies.txt -X POST http://localhost:4000/api/v1/auth/dev/sign-in \
  -H 'content-type: application/json' \
  -d '{"email":"learner@prashnex.dev"}'
```

Seeded accounts: `learner@prashnex.dev`, `contributor@prashnex.dev`, `reviewer@prashnex.dev`,
`admin@prashnex.dev`, `super@prashnex.dev` (no passwords; dev sign-in or Google).

### Google sign-in

Create a Google Cloud OAuth 2.0 **Web** client with redirect URI
`http://localhost:4000/api/v1/auth/google/callback`, then set `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET` and `GOOGLE_REDIRECT_URI` in `.env`. Only the non-sensitive scopes
`openid email profile` are requested. The flow uses authorization code + PKCE, state and nonce
verification, and verified-email checks.

### Cloud deployment

Supabase hosts the production Postgres database **and** the private question-image bucket. Vercel
hosts the whole product as **one project and one deployment**: the root `vercel.json` declares three
Vercel **services** — `apps/web` at `/`, `apps/admin` at `/admin` (Next.js `basePath`) and `apps/api`
at `/api/v1` (the NestJS app as a Node.js function, `apps/api/src/server.ts`). One domain, one
environment set, one rollback. Supabase's Data API is **not** used by the browser and no Supabase key
reaches the client. See `docs/13-cloud-deployment.md` for the complete Supabase (database + Storage),
Vercel Services, Google OAuth, DNS, migration, admin-bootstrap and launch-gap guide.

## Verification

```bash
npm run typecheck      # all workspaces
npm run lint
npm test               # content-engine + API unit tests
npm run build          # packages, API, web, admin

npm run dev:api &      # or npm run start -w @prashnex/api after build
npm run smoke          # end-to-end API: auth → onboarding → practice → submit → review → dashboard
```

The smoke test needs a running, seeded API and the dev auth flag enabled. It asserts that attempt
payloads never contain explanations before submission and that results do.

## TOEFL practice sets

The TOEFL catalogue follows the ETS TOEFL iBT® blueprint that took effect in January 2026 and
ships ten fixed practice sets (`toefl-set-1` … `toefl-set-10`), each a ten-item form of five
reading, four listening and one writing item. Sections pin their exact questions, so a set is the
same form every time rather than a random draw. Covered task types: Complete the Words, Read in
Daily Life, Read an Academic Passage, Listen and Choose a Response, Listen to a Conversation,
Listen to an Announcement, Listen to an Academic Talk, and Build a Sentence. The open-response
tasks (Write an Email, Academic Discussion, Listen and Repeat, Take an Interview) appear in the
syllabus but are not auto-scored on this MCQ-only platform, and listening items are delivered as
transcripts rather than audio.

## Status

Implemented and verified in this increment:

- Monorepo, strict TypeScript, lint, CI, Docker Compose for Postgres/Redis/MinIO
- Full v1 Prisma data model and initial migrations, seeded with 4 exams, 23 topics and 126
  human-authored demo questions (Loksewa, Computer Engineering, GRE, TOEFL)
- Google OIDC + PKCE sign-in, opaque hashed sessions, session listing/revocation, safe account
  linking, dev-only sign-in
- Server-enforced RBAC; content lifecycle (draft → review → approved → published), self-review
  prevention, audit logs, learner question reports
- Practice, quick, diagnostic, mistake-review and mock attempt creation; server-side assembly and
  scoring with section rules and negative marking; idempotent answer sync; server-authoritative
  expiry; delayed-release-aware results
- Learner web: landing, catalog, exam detail/syllabus, bilingual onboarding, dashboard,
  practice launcher, test runner (palette, timer, local + server autosave, resume, integrity
  signals, auto-submit), results/review, progress, settings, consent, legal drafts, support form
- Admin web: authenticated review queue, approve/request-changes/publish, report triage, overview,
  and question-image management backed by private Supabase Storage
- Production deployment prep: Supabase Postgres + private Storage bucket, Vercel configs for all
  three apps (API included, as a Node.js function), RBAC/admin bootstrap and cross-subdomain Google
  sessions (`docs/13-cloud-deployment.md`)
- Question illustrations: permission-checked upload/delete, lifecycle immutability, audit logs,
  4 MB PNG/JPEG/WebP limits (Vercel's request-body ceiling), and signed-URL delivery in practice
  runners and result review
- PWA manifest + service worker; responsive, keyboard-accessible runner; reduced-motion support
- Glass study design system with bespoke study-atlas artwork, exam emblem suite, GSAP entrances/
  parallax/count-ups, and custom Lottie focus, success and loading animations
- Pure domain engine with 32 tests; API unit tests; end-to-end API smoke test
- PRD, architecture/ERD, UX flows, delivery plan, ADRs, threat model, test strategy, ops runbooks,
  developer and reviewer guides, launch checklist

Not yet implemented (next increments):

- Automated browser E2E (Playwright), axe CI integration, load tests, external penetration test
- CSV/XLSX import pipeline with preview, duplicate/similarity detection job, question version
  rollback UI
- Bookmark/personal-note UI, daily challenge flag surface, delayed explanation scheduling policy,
  percentile/rank UI beyond the API guard
- Redis-backed rate limiting and BullMQ workers (analytics rollups, notifications, imports)
- Admin MFA step-up enforcement, exam/taxonomy management UI, role management UI
- Subscription/payment placeholders are schema-only; notifications are schema-only
- Full Nepali translations for secondary marketing/legal pages (core learner flows are bilingual)
- Production infrastructure-as-code, staging/production deployment, backup restore drill

## Key documents

| Document                               | Purpose                                                  |
| -------------------------------------- | -------------------------------------------------------- |
| `docs/00-assumptions-and-questions.md` | Assumptions, blockers, stakeholder questions             |
| `docs/01-prd.md`                       | Prioritized product requirements                         |
| `docs/02-architecture.md`              | System architecture, ERD, scaling, API design            |
| `docs/03-ux-flows.md`                  | Sitemap, flows, component inventory, accessibility       |
| `docs/04-delivery-plan.md`             | Six-month milestones, budget, risks                      |
| `docs/05-implementation-sequence.md`   | Increment order and gates                                |
| `docs/06-threat-model.md`              | Threat model and mitigations                             |
| `docs/07-testing-strategy.md`          | Test pyramid, gates, environments                        |
| `docs/08-operations.md`                | Deploy, backups, incident, rollback runbooks             |
| `docs/09-developer-guide.md`           | Local setup and conventions                              |
| `docs/10-admin-reviewer-guide.md`      | Content workflow and standards                           |
| `docs/11-launch-checklist.md`          | Beta/launch go-no-go gates                               |
| `docs/12-motion-and-illustration.md`   | GSAP, Lottie, illustration system and motion guardrails  |
| `docs/13-cloud-deployment.md`          | Supabase + Vercel + API cloud deployment and launch gaps |
| `docs/adr/`                            | Architecture decision records                            |

## Security notes for operators

- `DEV_AUTH_ENABLED` must be `false` in production; the API refuses to start with it enabled.
- Store secrets in the platform secret manager, never in the repository. `.env` is gitignored.
- The API is the authorisation boundary. Hiding UI controls is never sufficient.
- Question payloads omit correctness and explanations until the release policy permits them.
- Session tokens are stored hashed; IPs are hashed with a server-side pepper.
- Legal pages are **drafts** and must be reviewed by qualified Nepali counsel before launch. No
  compliance with specific laws is claimed.

## License

Proprietary. All rights reserved unless a separate agreement states otherwise.
