# Prashnex — Assumptions and Open Questions

Status: Draft for stakeholder confirmation · Owner: Product Lead · Last updated: 2026-11-13

This document records every assumption the team is proceeding on where the brief is silent or
ambiguous. Each assumption has a stated default, a rationale, and the cost of being wrong. Items
marked **BLOCKER** must be answered before the named milestone; everything else can proceed on the
default and be corrected later.

## A. Business and scope assumptions

| # | Assumption | Default we are building against | Impact if wrong |
|---|---|---|---|
| A1 | "Loksewa" means Public Service Commission (PSC) exams, including general and technical streams | Modeled as a single exam family with board/version variants (e.g., Kharidar, Nayab Subba, Section Officer) | Syllabus tree needs restructuring, not schema change |
| A2 | "Computer Engineering" means Nepal Engineering Council / bachelor-level engineering license and competitive exam syllabi | One exam entry with subject→topic tree seeded from BE Computer Engineering syllabus | Additional exam entries and content only |
| A3 | GRE and TOEFL are international exams taken by Nepali students, content authored in English only | English-only content permitted; UI still bilingual | Nepali translations of stems deferred |
| A4 | Version 1 is free for learners; pricing page is a placeholder | No paywall, no entitlements enforced; schema and flags ready | Payment work pulled into Month 5 |
| A5 | Payments, when launched, start with NPR via a Nepali wallet (eSewa/Khalti) or card PSP, with 13% VAT invoicing considered | Provider abstraction + `PaymentTransaction` placeholder only in v1 | Provider-specific integration later |
| A6 | Content is authored in-house and by contracted subject experts; no third-party question bank is licensed in v1 | Copyright status field required on every question, default "original" | Licensing/attribution workflow required |
| A7 | Initial launch covers 4 exams with limited but genuine banks (target 300+ approved questions per exam) | Seed data is demo-only and clearly marked; production content loaded via reviewed import | Launch content volume risk |
| A8 | Bikram Sambat (BS) dates are displayed in addition to Gregorian where exam dates are officially announced in BS | Store all timestamps in UTC; display locale strings; no client date arithmetic on BS | Additional conversion library/review |
| A9 | Support is email/contact-form based in v1, no live chat | `SupportRequest` model + contact form | Live-chat vendor decision later |
| A10 | Organization/SSO customers are not in v1 but schema keeps `organizationId` nullable on identity-bearing tables | No tenant UI, all queries scoped by nullable org | Backfill migration if tenancy becomes mandatory |
| A11 | A single region deployment is acceptable initially (AWS ap-south-1 / Singapore) given Nepal latency | Documented multi-region path, no active-active | Latency/DR posture revisited |
| A12 | Question images are the only binary learner-facing asset in v1; audio/video out of scope | Image upload + validation pipeline | Storage/CDN scope change |

## B. Product assumptions

| # | Assumption | Default |
|---|---|---|
| B1 | A user may prepare for multiple exams simultaneously; one is "primary" for dashboard framing | Many-to-many `UserExam` with `isPrimary` |
| B2 | Weekly study goal is measured in active study minutes and/or questions; we track both and display minutes | Minutes are the headline metric |
| B3 | Streaks count a day as active if the learner answered at least one question; no freeze tokens in v1 | Streak resets without shaming copy |
| B4 | Mock tests allow unlimited retakes in v1 (configurable per template); no eligibility gating beyond sign-in | `maxAttempts = null` by default |
| B5 | Negative marking is per-template and per-section, default 0 | Configuration-driven scoring |
| B6 | Percentile is shown only when ≥ 200 comparable completed attempts exist for that template in the last 90 days | Otherwise hidden with explanatory copy |
| B7 | Rank is disabled for all v1 templates unless an admin enables a dated cohort | `rankingEnabled = false` |
| B8 | Daily challenge is off by default via feature flag | Flag `daily_challenge` = false |
| B9 | Test integrity events (tab blur, disconnect) are recorded only for templates with `proctoringSignals = true`, and disclosed on the pre-test screen | Default false for practice, true for full mocks |
| B10 | Explanations are hidden until submission for exam-mode templates, and immediately after answering in practice mode | Template `releaseResults` policy |
| B11 | A question has exactly one correct option in v1; multi-select is deferred | `correctOptionId` single FK |
| B12 | Learners may add personal notes and bookmarks, visible only to themselves | Private by default |
| B13 | Deleting an account soft-deletes PII and anonymizes analytics within 30 days, with a 14-day grace period | Documented in privacy policy |
| B14 | Nepali content quality is reviewed by a native-language reviewer before publication; machine translation is draft-only | Reviewer role applies per language |

## C. Technical assumptions

| # | Assumption | Default |
|---|---|---|
| C1 | Google is the only identity provider in v1; no email/password | `IdentityProviderAccount` table is provider-agnostic |
| C2 | Sessions are opaque random tokens in HTTP-only cookies, hashed at rest, not JWTs | Enables instant revocation and session listing |
| C3 | Redis is used for rate limiting, queues, and cache; Postgres is the source of truth | Degrade gracefully if Redis is down (limits fail closed for abuse-sensitive paths) |
| C4 | Search uses Postgres `tsvector` + trigram; Meilisearch adapter behind an interface | No external search cost in v1 |
| C5 | Both apps deploy as containers; managed Postgres/Redis in staging and production | Minimum ops burden within budget |
| C6 | Admin MFA is "ready" (schema + step-up hook), TOTP enforced before production for admin roles | MFA implementation is Month 5 scope |
| C7 | Structured logs are JSON to stdout; error tracking via a hosted provider (Sentry-compatible) | Vendor choice open |
| C8 | Analytics is first-party, event-table based, consent-gated for non-essential events | No third-party pixel in v1 |
| C9 | Native apps will consume the same versioned REST API with bearer-token sessions (added later) | Session model supports both cookie and token |
| C10 | Question content is served read-only from cache for public catalog; attempt questions are never cached at the CDN | Prevents answer leakage |
| C11 | Email delivery (transactional) uses a provider with a Nepal-friendly free tier; not needed for core v1 flows | Contact form fallback to support inbox |
| C12 | All server times in UTC; learner-facing times in Asia/Kathmandu by default | Locale preference overrides display |

## D. Open questions requiring stakeholder confirmation

**D1 (BLOCKER, Month 1) — Content ownership and licensing.** Who owns authored questions, what is
the contributor agreement, and may past-paper questions be reproduced? Legal review required before
any past-paper content is imported. Default: original questions only.

**D2 (BLOCKER, Month 1) — Exam/taxonomy governance.** Who signs off on the canonical exam list,
syllabus versions, and Nepali terminology (e.g., "सामान्य ज्ञान" vs regional variants)? Needed before
seeding the taxonomy. Default: Product Lead + one subject expert per exam.

**D3 (Month 1) — Google Workspace / OAuth verification.** Is a Google Cloud project with an
internal or external consent screen already available? External apps requesting only
`openid email profile` do not require sensitive-scope verification, but branding review is needed
for the consent screen. Default: create a new project, external, non-sensitive scopes.

**D4 (Month 2) — Device/browser floor.** Do we support Android WebView / older Chrome (e.g., Chrome
90) common on low-cost devices in Nepal? This affects transpilation targets and PWA install UX.
Default: evergreen browsers + last 2 versions, ES2020 target, no IE.

**D5 (Month 3) — Proctoring disclosure and consent.** Does recording tab-switch events in mock tests
require explicit learner consent beyond the pre-test notice? Legal/privacy review needed. Default:
pre-test disclosure + acknowledgement checkbox for integrity-enabled mocks.

**D6 (Month 4) — Percentile and rank policy.** Is a percentile shown for practice mock tests, or
only for standardized cohorts? Default: only with ≥200 comparable attempts; no rank in v1.

**D7 (Month 5) — Monetization.** Free tier limits, price points in NPR, and whether subscriptions or
one-off exam packs are preferred. Default: no paywall, architecture ready, final call by Month 4
end.

**D8 (Month 5) — Support SLAs and staffing.** Who staffs the support inbox, what are the response
targets, and what user data may support staff see? Default: masked email + account status only.

**D9 (Month 6) — Launch marketing and legal review.** Privacy policy and terms must be reviewed by
qualified Nepali counsel, including data-residency and consumer-protection considerations. No
compliance claims until then.

**D10 — Accessibility audit ownership.** External WCAG 2.2 AA audit vs internal. Budget assumes one
external audit in Month 5. Default: internal axe + manual keyboard/SR passes, external audit if
budget allows.

## E. Explicit non-goals for v1

Subjective/essay grading, video lessons, live classes, webcam proctoring, native apps, AI-generated
question publishing, social/community feeds, organization SSO, multi-currency payments, offline
content downloads, push notifications beyond in-app, Hindi UI, and public learner profiles.

## F. Decision log

| Date | Decision | Rationale | Revisit |
|---|---|---|---|
| 2026-11-13 | REST over GraphQL | Admin and future mobile clients benefit from explicit versioned resources, easier caching and rate limiting; less tooling overhead for a small team | If client data-fetching complexity grows |
| 2026-11-13 | Opaque server sessions over JWT | Immediate revocation, session listing, no token-in-JS exposure | Native apps get separate bearer tokens |
| 2026-11-13 | npm workspaces | pnpm not on build images; npm is sufficient at this scale | If install times become painful |
| 2026-11-13 | Rules-first personalization | Explainable, cheap, auditable; ML only after data exists | Month 6+ |
