# Prashnex — Product Requirements Document

Version 1.0 (v1 scope) · Owner: Product · Status: Approved for build · Last updated: 2026-11-13

> **Practice. Perform. Progress.**
> Prashnex is an MCQ-only exam-preparation platform for Nepal and, later, international learners.
> It exists to make serious exam preparation feel clear, honest, and achievable.

## 1. Problem and opportunity

Exam aspirants in Nepal prepare with photocopied question sets, unstructured PDFs, and social-media
groups. Feedback is delayed or absent, there is no reliable signal of readiness, and content quality
varies wildly. Existing quiz apps optimize for engagement loops rather than exam outcomes.

Prashnex's wedge is **trustworthy practice with exam-grade content and honest analytics**. Learners
should be able to answer three questions at any time: *What should I study next? Am I improving?
How ready am I, really?*

Success is measured by learning behavior, not session length.

## 2. Goals and success metrics

| Goal | Metric | 6-month target | Instrumentation |
|---|---|---|---|
| Activation | % of sign-ups completing onboarding and first practice | ≥ 60% | `onboarding_completed`, `practice_started` |
| Core value | Weekly active learners answering ≥ 20 questions | ≥ 1,000 by launch month | `answer_selected` rollup |
| Learning loop | % of completed tests where review is opened | ≥ 55% | `result_reviewed` |
| Retention | Week-4 retention of activated learners | ≥ 25% | cohort query |
| Content quality | Approved questions with a learner issue report | < 3% | `question_report` |
| Reliability | API p95 latency; test-submit success rate | < 400 ms; > 99.9% | APM + metrics |
| Accessibility | WCAG 2.2 AA issues on critical paths | 0 critical/serious | axe + manual audit |
| Performance | LCP on a 4G/mid-range Android | < 2.5 s | RUM |

Non-goals for metrics: daily session length, streak length as a north star, notification opens.
We explicitly do not optimize for compulsion.

## 3. Personas

1. **Sita, 24, Loksewa aspirant (primary).** Studies 60–90 min/day around a job, on a mid-range
   Android phone with intermittent data. Needs short focused sets, offline tolerance, Nepali support,
   and clear "what next".
2. **Bikash, 22, BE Computer Engineering graduate.** Preparing for license/competitive exams.
   Comfortable with English technical content; wants hard questions, timers, and speed analytics.
3. **Anisha, 21, GRE/TOEFL candidate.** Needs timed sections, percentile context, and vocabulary
   drill; will study on laptop and phone.
4. **Ramesh, content reviewer.** Reviews 30–60 questions/day, needs fast diffable review, flags,
   duplicate signals, and a clear audit trail.
5. **Prakash, administrator.** Manages exams, users, flags, and reports; needs safe bulk operations
   and visibility without touching PII unnecessarily.

## 4. Scope

### 4.1 In scope (v1)

- Public marketing site: landing, exam catalog and exam pages, features, pricing placeholder, about,
  contact/support, terms, privacy, cookie/analytics preferences, help center/FAQ, SEO pages.
- Google-only authentication, secure sessions, session listing and revocation, logout all devices.
- First-run onboarding (name, language, exams, target date, confidence, weekly goal, diagnostic
  invitation), skippable and editable later.
- Syllabus hierarchy: exam → version/board → subject → section → topic → subtopic → objective.
- Practice modes: topic practice, quick practice, timed mock test, custom test builder, diagnostic,
  mistake review, optional daily challenge.
- Test-taking experience with autosave, resume, timer, palette, mark-for-review, keyboard support,
  offline tolerance, expiry auto-submit, accessibility.
- Results: score, counts, time, per-topic/difficulty accuracy, delayed release policy, per-question
  review with explanations and references, bookmark/report/note, next-step plan.
- Learner dashboard and progress analytics (accuracy, mastery, speed, consistency, readiness).
- Rules-based recommendations and spaced repetition.
- Content portal for contributor/reviewer/admin: draft → review → approve → publish lifecycle,
  versioning, import/export, duplicate detection, reports, audit logs, quality dashboards.
- Admin: users/roles, exams and taxonomy, feature flags, reports/moderation, support view,
  operational health, placeholder subscription/payment management.
- Bilingual UI (English/Nepali) and bilingual question content fields with fallback.
- PWA installability, offline app shell, and attempt autosave.
- Security, privacy, monitoring, backups, CI/CD, documentation and runbooks.

### 4.2 Out of scope (v1)

Subjective answers, video lessons, live classes, webcam proctoring, native mobile apps, AI-generated
published content, public social features, institutional SSO/tenancy UI, real payment collection,
multi-currency, offline content packs, Hindi.

## 5. Functional requirements

Requirements are numbered for traceability. Priority: **P0** = v1 launch blocker, **P1** = v1
target, **P2** = post-launch.

### 5.1 Public site

| ID | Requirement | Priority |
|---|---|---|
| PUB-1 | Landing page communicates value in < 10 s, with real product imagery, bilingual toggle, and clear CTA | P0 |
| PUB-2 | Exam catalog lists active exams with counts, language availability, and SEO metadata | P0 |
| PUB-3 | Exam overview shows syllabus, structure, question counts, and start-practice CTA | P0 |
| PUB-4 | Public topic pages are indexable with canonical URLs and structured data | P1 |
| PUB-5 | Pricing page is a clear placeholder without fake prices | P0 |
| PUB-6 | Legal pages render versioned content with effective dates | P0 |
| PUB-7 | Consent preferences allow essential-only operation and granular analytics consent | P0 |
| PUB-8 | Contact form creates a support request with rate limiting and spam protection | P1 |
| PUB-9 | Help center/FAQ is searchable and readable on mobile | P1 |

### 5.2 Identity and onboarding

| ID | Requirement | Priority |
|---|---|---|
| AUTH-1 | "Continue with Google" via OAuth 2.0/OIDC with PKCE, state and nonce validation | P0 |
| AUTH-2 | Only `openid email profile` scopes; verified email required | P0 |
| AUTH-3 | Sessions in HTTP-only, Secure, SameSite=Lax cookies; token hashed at rest; 30-day idle, 90-day absolute expiry | P0 |
| AUTH-4 | Safe account linking by verified email; never auto-link unverified emails | P0 |
| AUTH-5 | Session list, revoke one, revoke all; logout everywhere | P1 |
| AUTH-6 | Rate limiting and generic error copy prevent account enumeration | P0 |
| AUTH-7 | Admin roles require MFA step-up before privileged actions (architecture ready; enforced pre-launch) | P1 |
| ONB-1 | Onboarding collects name, language, exams, optional target date, confidence, weekly goal | P0 |
| ONB-2 | Every optional field is skippable; all editable in settings | P0 |
| ONB-3 | Diagnostic invitation is optional and dismissible | P1 |
| ONB-4 | Onboarding works in English and Nepali, persists per step | P0 |

### 5.3 Learner dashboard and practice

| ID | Requirement | Priority |
|---|---|---|
| DASH-1 | Greeting, exam countdown, continue-session card, recommended next action | P0 |
| DASH-2 | Streak and weekly goal progress, non-shaming copy | P0 |
| DASH-3 | Accuracy, questions attempted, study time, readiness summary | P0 |
| DASH-4 | Strongest/weakest topics and recent attempts | P1 |
| DASH-5 | Saved questions and mistake review queue | P1 |
| PRAC-1 | Topic practice: exam → topic → count (5/10/20/30), immediate feedback in practice mode | P0 |
| PRAC-2 | Quick practice: mixed 5/10/20 questions from selected exams | P0 |
| PRAC-3 | Timed mock: full template with sections, duration, negative marking, submission rules | P0 |
| PRAC-4 | Custom builder: topics, difficulty range, count, time limit, previous-mistakes-only | P1 |
| PRAC-5 | Diagnostic: balanced blueprint across topics; produces initial mastery estimates | P1 |
| PRAC-6 | Mistake review: incorrect, skipped, low-confidence, and bookmarked questions | P1 |
| PRAC-7 | Daily challenge behind a feature flag, never required for progress | P2 |
| PRAC-8 | Question pool excludes unseen questions first, then least-recently-seen; stable randomization per attempt | P0 |

### 5.4 Test runner

| ID | Requirement | Priority |
|---|---|---|
| RUN-1 | Distraction-free full-screen layout with timer, progress, and palette | P0 |
| RUN-2 | Answer selection persisted locally immediately and server-side (debounced), resumable | P0 |
| RUN-3 | Mark for review, skip, previous/next, jump via palette, explicit answered/unanswered states | P0 |
| RUN-4 | Refresh/network-loss recovery without losing answers; offline indicator | P0 |
| RUN-5 | Submission confirmation, time-expiry auto-submit, server-authoritative deadline | P0 |
| RUN-6 | Keyboard navigation and screen-reader semantics | P0 |
| RUN-7 | Render images, tables, code, math notation, bilingual stems/explanations | P1 |
| RUN-8 | Integrity events recorded only when enabled, disclosed before start | P1 |
| RUN-9 | Strict templates hide correct answers/explanations until release policy allows | P0 |

### 5.5 Results and progress

| ID | Requirement | Priority |
|---|---|---|
| RES-1 | Score, percentage, counts, time, and per-topic/difficulty breakdown | P0 |
| RES-2 | Per-question review with correct/selected answer, explanation, reference, tags | P0 |
| RES-3 | Bookmark, report issue, personal note | P1 |
| RES-4 | Percentile only when sample size threshold met; rank only if enabled | P1 |
| RES-5 | Recommended next practice plan driven by rules engine | P1 |
| PROG-1 | Accuracy, mastery, speed and consistency trends over 7/30/90 days | P1 |
| PROG-2 | Estimated preparation level with cautious language and methodology note | P1 |
| PROG-3 | Weekly/monthly summary and study consistency | P2 |

### 5.6 Content operations

| ID | Requirement | Priority |
|---|---|---|
| CMS-1 | Create/edit question drafts with full metadata and bilingual fields | P0 |
| CMS-2 | Server-enforced lifecycle: draft → in_review → approved → published → deprecated/archived | P0 |
| CMS-3 | Reviewer approve/reject/request-revision with notes; every transition audited | P0 |
| CMS-4 | Question version history with diff and rollback | P1 |
| CMS-5 | Bulk CSV/XLSX import with schema validation, dry-run preview, and error report | P1 |
| CMS-6 | Duplicate/similarity flagging (exact + trigram + embedding later) | P1 |
| CMS-7 | Learner report triage; retire or revise reported questions | P1 |
| CMS-8 | Content quality dashboard: approval turnaround, report rates, anomaly flags | P1 |
| CMS-9 | Exposure counts and performance stats per question | P1 |
| CMS-10 | AI may suggest drafts only; publication always requires human approval | P0 |

### 5.7 Administration

| ID | Requirement | Priority |
|---|---|---|
| ADM-1 | User search with masked PII, role assignment, disable account | P0 |
| ADM-2 | Exam/taxonomy CRUD with ordering, bilingual names, versioning | P0 |
| ADM-3 | Feature flag management with audit trail | P0 |
| ADM-4 | Support view: session/status signals, no answer-content access needed | P1 |
| ADM-5 | Audit log viewer for privileged actions, exportable | P1 |
| ADM-6 | Subscription plan/entitlement placeholders, no live charging | P2 |
| ADM-7 | Operational dashboard: queue depth, error rate, DB health | P1 |

## 6. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Public catalog p95 < 300 ms cached; API p95 < 400 ms; LCP < 2.5 s on 4G mid-range Android; initial JS ≤ 200 KB gzipped for learner routes |
| Reliability | 99.9% monthly API availability; zero answer loss on refresh; graceful degradation when Redis is unavailable; RPO 5 min, RTO 1 h |
| Scale | 10,000 registered users and 3,000 concurrent test takers in v1; stateless API horizontally scalable; documented path to 100k |
| Accessibility | WCAG 2.2 AA on public, auth, onboarding, runner, results and admin critical paths |
| i18n | No hard-coded UI strings; Nepali and English complete for v1 surfaces; locale-aware dates/numbers; `lang` attributes correct |
| Security | OWASP ASVS L2 posture; CSP; CSRF; strict validation; rate limits; secrets in managed store; least privilege; audit logs |
| Privacy | Consent-gated analytics; data export/deletion workflows; retention policy; no learner PII in aggregate dashboards |
| Browser support | Evergreen Chrome, Edge, Firefox, Safari; Android 9+; iOS 15+; reduced motion respected |
| Observability | Structured logs with request IDs; health/readiness endpoints; error tracking; metrics and alerts on SLOs |

## 7. Key product decisions

1. **Practice is immediate-feedback; mocks are exam-mode.** Practice teaches; mocks simulate. The
   template's `releasePolicy` governs answer/explanation timing.
2. **Readiness is an estimate, never a promise.** Copy states methodology and uncertainty.
3. **No dark patterns.** No loss-framed streak guilt, no fake urgency, no notification spam.
4. **Every question is attributable and versioned.** Author, reviewer, source, copyright status.
5. **Server-authoritative scoring and timing.** The client renders; the server decides.
6. **Diagnostic is optional but recommended.** It seeds personalization; skipping still yields a
   useful experience after the first practice set.
7. **Bilingual at content level, not just UI.** English fallback is explicit and labelled.
8. **Admin actions are audited and reversible where possible.** Bulk operations are two-step.

## 8. Acceptance criteria (v1 "definition of done")

- A new learner signs in with Google, completes onboarding in English or Nepali, picks an exam and
  practices MCQs, with answers and explanations.
- The learner takes a timed mock test with autosave, palette navigation, mark-for-review, resume
  after refresh, and automatic submission at expiry; scoring is correct including negative marking.
- The learner reviews every answer, sees explanations/references, bookmarks, and receives
  rule-based next-step recommendations.
- A contributor creates a draft; a reviewer approves it; it becomes available only after
  publication; all transitions appear in the audit log.
- An administrator manages users/exams/flags/reports with server-enforced permissions; support staff
  see masked data only.
- Critical paths have unit/integration/E2E coverage; accessibility checks pass on critical pages.
- The platform is deployable via CI/CD to staging, monitored, backed up, and documented.
- No secrets or personal data are exposed in the repository, logs, or client bundles.
