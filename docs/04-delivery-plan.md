# Prashnex — Six-Month Delivery Plan, Budget and Risks

Version 1.0 · Last updated: 2026-11-13 · Budget: USD 100,000

## 1. Operating assumptions

- Team: 1 product/UX lead, 2 full-stack engineers, 1 content lead + 2–3 contract subject experts,
  0.5 QA, 0.25 DevOps/security, 0.25 designer (shared). Contract Nepali editor.
- Two-week sprints, demo at each sprint end, release to staging weekly, production launch end of
  Month 5 behind a flag, public launch Month 6.
- Content authoring runs in parallel from Month 2; engineering does not wait on volume for launch
  readiness, but launch gate requires minimum banks per exam.

## 2. Budget allocation (USD)

| Category | Amount | Notes |
|---|---:|---|
| Engineering (2 FTE × 6 months, blended) | 54,000 | Core build, tests, fixes |
| Product/UX design | 8,000 | Flows, design system, audit support |
| Content authoring & review | 9,000 | ~1,200 approved questions, Nepali editing |
| QA (part-time + external accessibility audit) | 5,000 | E2E, cross-browser, WCAG audit |
| Cloud infrastructure (dev/staging/prod) | 4,500 | ~$750/mo average incl. managed PG/Redis/CDN |
| Monitoring, error tracking, email, storage | 1,500 | Managed SaaS |
| Security review (external, Month 5) | 4,000 | Threat-model validation + pentest |
| Legal & privacy review | 2,500 | Terms, privacy, content licensing |
| Tooling, fonts, assets, misc. | 1,500 | Licenses, stock, domain |
| Contingency (10%) | 10,000 | Schedule/content risk buffer |
| **Total** | **100,000** | |

Deliberately unfunded in v1: ML infrastructure, native apps, live classes, paid acquisition at scale.
Any AI feature work must come from contingency with explicit approval.

## 3. Milestones

### Month 1 — Discovery and foundation

**Deliverables:** confirmed requirements + assumptions log; user journeys, IA, wireframes, design
tokens; monorepo, CI, environments, containerized local stack; DB schema v1 + migrations; Google
sign-in and session management; public site shell (landing, catalog, legal); logging, error tracking,
health checks; architecture doc + ADRs; clickable prototype of onboarding and runner.

**Exit criteria:** staging deploys automatically from `main`; a user can sign in with Google on
staging; schema review signed off; CI blocks on lint/typecheck/tests/migration validation.

### Month 2 — Learner MVP

**Deliverables:** onboarding (bilingual); exam catalog and syllabus browsing; question bank
foundations; topic practice and quick practice; runner with autosave/resume; results and
explanations; dashboard baseline; seed content for Loksewa, Computer Engineering, GRE, TOEFL (demo).

**Exit criteria:** internal dogfooders complete sign-in → onboarding → practice → review without
assistance; 50+ approved questions per exam in staging; autosave survives refresh and network loss
in manual and automated tests.

### Month 3 — Mock testing and content operations

**Deliverables:** templates/sections/negative marking; timed mock with palette, mark-for-review,
expiry auto-submit; bookmark/report/note; admin portal; question lifecycle + review queue; CSV/XLSX
import with preview; audit logs; bilingual question content; duplicate detection (exact + trigram).

**Exit criteria:** reviewer can take a question from draft to published and see it in a mock; scoring
matches the specification across a golden test matrix; import rejects malformed rows with a clear
report; permissions enforced server-side in integration tests.

### Month 4 — Analytics and personalization

**Deliverables:** learner progress dashboard; admin/content analytics; rules-based recommendations;
mistake review + spaced repetition; diagnostic test; mastery estimates; performance and accessibility
pass on critical paths; feature flags operational.

**Exit criteria:** dashboard metrics reconcile with raw attempts (spot-check 20 learners); every
recommendation displays a reason; keyboard-only run of all critical flows passes; LCP budget met on
throttled mid-range Android.

### Month 5 — Hardening and beta

**Deliverables:** external security review + remediation; load test at 3,000 concurrent test takers;
PWA offline; notification infrastructure (in-app + email opt-in); admin MFA step-up; operational
dashboards; backup/restore drill; beta launch to 200–500 learners; feedback intake.

**Exit criteria:** no unresolved critical/high security findings; load test p95 within target and
zero lost submissions; restore drill within RTO; beta NPS/feedback triaged; crash-free sessions > 99%.

### Month 6 — Launch readiness

**Deliverables:** beta fixes; content quality sweep + minimum bank gate; production security and
performance review; incident-response rehearsal; documentation completion; legal pages reviewed;
launch checklist signed; monitoring/alerts confirmed; post-launch roadmap.

**Exit criteria:** all Definition of Done items pass; production smoke test green; on-call rota and
runbooks in place; rollback rehearsed; go/no-go review recorded.

## 4. Sprint-level sequencing (first 12 weeks)

| Sprint | Focus |
|---|---|
| 1 | Repo, CI, envs, schema, auth spike, design tokens |
| 2 | Google auth complete, sessions, public shell, onboarding UI |
| 3 | Catalog API + UI, syllabus seed, question model |
| 4 | Practice assembly, runner v1, autosave, results v1 |
| 5 | Dashboard v1, quick practice, explanations bilingual |
| 6 | Mock templates, timer, palette, expiry submit |
| 7 | Admin portal, question lifecycle, review queue |
| 8 | Imports, duplicate detection, audit logs |
| 9 | Analytics events + learner progress |
| 10 | Recommendations, mistake review, spaced repetition |
| 11 | Diagnostic, mastery, accessibility/perf pass |
| 12 | PWA, notifications, hardening start |

## 5. Risks and mitigations

| # | Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Content volume/quality below launch gate | High | High | Start authoring Month 2; paid subject experts; import pipeline early; quality dashboard; launch with narrower topic coverage explicitly labelled | Content Lead |
| R2 | Nepali translation quality/terminology inconsistency | Medium | High | Glossary + native editor; review workflow per language; no MT publish | Content Lead |
| R3 | Low-end Android performance and flaky networks | High | High | Performance budgets in CI; RUM; offline autosave; payload limits; device lab | Eng Lead |
| R4 | OAuth/native-app auth rework | Low | Medium | Provider-agnostic identity schema; bearer-token path designed | Eng Lead |
| R5 | Scope creep into AI/live classes/payments | High | High | Explicit non-goals; change control; contingency only with approval | Product |
| R6 | Security incident or data leak | Low | Critical | Threat model, external review, least privilege, audit logs, MFA, incident runbook | Security Lead |
| R7 | Team capacity (2 engineers) | Medium | High | Ruthless P0 focus; managed services; defer P2; contractor for imports/admin | Eng Lead |
| R8 | Google OAuth consent/branding delays | Low | Medium | Submit early in Month 1; use test users until verified | Eng Lead |
| R9 | Concurrency spikes before exams | Medium | High | Load test Month 5; autoscaling; queue-based writes; status page | DevOps |
| R10 | Legal/compliance claims without review | Medium | High | Legal review Month 5; cautious copy; no certification claims | Product |
| R11 | Question errors damage trust | Medium | High | Dual review, source required, report triage SLA, quick retirement | Content Lead |
| R12 | Analytics privacy concerns | Low | High | Consent-gated, pseudonymous, retention limits, no PII in aggregates | Product |

## 6. Launch gate (go/no-go)

- Minimum 300 approved questions per launch exam; < 3% open report rate on published items.
- P0 bugs zero; P1 bugs with agreed workarounds; all critical-path E2E green.
- Security: no open critical/high findings; secrets scanned; dependency audit clean.
- Performance: p95 API < 400 ms under load test; LCP < 2.5 s on reference device.
- Accessibility: zero critical/serious axe issues on critical paths; keyboard-only pass signed.
- Ops: backups verified by restore, alerts tested, runbooks walked, on-call assigned.
- Legal: terms/privacy reviewed and published with effective date.
- Content: Nepali review complete for launch surfaces; exam metadata signed off by subject experts.

## 7. Post-launch roadmap (prioritized)

1. Fix launch feedback; content gap filling; question quality analytics.
2. Subscription/payments (eSewa/Khalti + card) if approved; entitlements enforcement.
3. Native Android app (React Native or Kotlin) on existing API; offline packs.
4. Adaptive difficulty (Phase 2) using mastery + Elo-style ratings with human oversight.
5. Institution/SSO offering and organization tenancy UI.
6. AI explanation assistant (guarded, cited, opt-in) and creator-assist tooling.
7. Meilisearch migration if catalog search demands it.
