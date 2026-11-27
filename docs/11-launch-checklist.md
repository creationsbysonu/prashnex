# Prashnex — Beta and Launch Checklist

Version 1.0 · Last updated: 2026-11-13 · Owner: Product Lead · Sign-off required from Engineering,
Content, Security and Product.

Legend: [x] verified in this increment · [ ] outstanding · [~] partially done with documented gap

## A. Product and critical paths

- [x] Google/dev sign-in with secure session handling
- [x] Onboarding in English and Nepali (core learner flow)
- [x] Exam catalog and syllabus browsing
- [x] Topic/quick/diagnostic/mistake practice
- [x] Timed mock with autosave, palette, mark-for-review, resume, expiry auto-submit
- [x] Results with counts, topic breakdown, per-question review, explanations, references
- [x] Dashboard with readiness estimate, recommendations, weak topics, streak, goal
- [x] Contributor draft creation via API; reviewer approve/publish with audit
- [x] Admin review queue, report triage, overview
- [x] Account deletion, session revocation, logout all
- [ ] Bookmark/note UI and delayed-release scheduling policy
- [ ] Automated Playwright E2E for critical paths

## B. Content quality

- [x] Seeded demo banks for Loksewa, Computer Engineering, GRE, TOEFL (28 questions)
- [ ] Minimum 300 approved questions per launch exam
- [ ] Every published question has source/citation and copyright status reviewed
- [ ] Nepali review complete for all Nepali-facing content
- [ ] Subject-expert sign-off on exam taxonomy and syllabus versions
- [ ] Open question-report rate < 3%
- [ ] Duplicate detection run across the launch bank

## C. Security and privacy

- [x] Server-side RBAC on every privileged route
- [x] OAuth PKCE/state/nonce, verified email, safe linking
- [x] Hashed opaque sessions, HttpOnly/Secure/SameSite cookies, revocation
- [x] Attempt payloads sanitized; results respect release policy
- [x] Rate limits on auth, attempts, reports, support
- [x] Audit logs for transitions, flags, deletions
- [x] Dependency audit and gitleaks in CI
- [x] Privacy-minded data handling (hashed IPs, masked emails, consent field)
- [ ] Admin MFA step-up enforced
- [ ] CSRF double-submit token
- [ ] CSP nonce hardening (remove `unsafe-inline`)
- [ ] Redis-backed distributed rate limiting
- [ ] External penetration test and remediation
- [ ] Malware scanning/upload pipeline (when uploads exposed)
- [ ] Privacy policy and terms reviewed by qualified Nepali counsel
- [ ] Data-retention and deletion job verified end to end
- [ ] Vendor DPAs and data-processing inventory reviewed

## D. Performance and reliability

- [x] Server-authoritative timing and scoring
- [x] Local + server autosave, resume smoke-tested
- [x] Health/readiness endpoints and JSON logs
- [ ] p95 API < 400 ms under a 3,000-concurrent-taker load test
- [ ] LCP < 2.5 s on reference mid-range Android / throttled 4G
- [ ] Initial learner JS ≤ 200 KB gzipped (currently ~103 KB shared + route chunks; verify per route)
- [ ] PWA offline shell verified on a real device
- [ ] Backups configured, PITR tested, restore drill within RTO 1 h
- [ ] Autoscaling and DB pooling verified
- [ ] Queue workers, retries and dead-letter replay implemented

## E. Accessibility

- [x] Keyboard-first runner, focus styles, semantic radios, skip link
- [x] Reduced-motion CSS, high-contrast palette, language attributes for Nepali
- [x] Progress bars with ARIA values and text equivalents
- [ ] axe-core zero critical/serious on all critical paths in CI
- [ ] Manual screen-reader pass (NVDA/VoiceOver) on runner and results
- [ ] 200% zoom and 360px viewport pass
- [ ] External WCAG 2.2 AA audit signed off

## F. Operations

- [x] CI: lint, typecheck, tests, build, audit, secret scan, migration validation
- [x] Runbooks for incident, backup/restore, release
- [x] Dev/staging/production configuration documented
- [x] Docker Compose for local dependencies; Dockerfiles for apps
- [ ] IaC and CD pipeline with production approval gate
- [ ] Staging environment deployed and smoke-tested
- [ ] Production deployment executed and verified
- [ ] Monitoring dashboards and alerts live (API, DB, queues, auth, submit success)
- [ ] Status page and on-call rotation
- [ ] Incident-response rehearsal completed
- [ ] Load test and rollback rehearsal completed

## G. Analytics and support

- [x] Core event model and consent field; completion/start events emitted
- [x] Support request intake with rate limiting
- [ ] Consent-gated analytics verified end to end (no events when denied)
- [ ] Admin analytics dashboards (activation, retention, completion, content quality)
- [ ] Support SLAs staffed and documented
- [ ] Feedback intake for beta

## H. Documentation

- [x] PRD, architecture/ERD, UX flows, delivery plan, implementation sequence
- [x] ADRs, threat model, testing strategy, ops runbooks, developer guide, reviewer guide
- [x] API documentation served via OpenAPI in non-production
- [x] README with setup, status and limitations
- [ ] Administrator operations manual for production infrastructure
- [ ] Post-launch prioritized backlog signed off

## I. Go/No-Go

- [ ] All P0 items complete; P1 items have agreed workarounds and owners
- [ ] Zero open S1/S2 defects; security findings critical/high resolved
- [ ] Launch content gate met for each exam
- [ ] Legal pages published with reviewed effective dates
- [ ] Rollback image and migration plan verified in staging
- [ ] On-call, support and content teams briefed
- [ ] Product, Engineering, Content, Security sign-off recorded with date

**Decision:** No-Go until every unchecked gate above is either completed or explicitly accepted by
the accountable owner with a dated remediation plan. Beta may proceed earlier only with a limited
cohort, feature flags, and the security/legal gates complete.
