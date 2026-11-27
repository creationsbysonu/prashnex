# Prashnex — Threat Model

Version 1.0 · Last updated: 2026-11-13 · Review cadence: before launch, then quarterly and on major
architecture change.

## 1. Scope and method

Scope: public web/PWA, admin portal, API, database, object storage, OAuth flow, background jobs,
CI/CD and third-party services. Method: asset/actor identification, STRIDE-style enumeration per
trust boundary, then risk rating and mitigations. Ratings use likelihood × impact (Low/Medium/High).

## 2. Assets

| Asset | Why it matters |
|---|---|
| Question bank and answer keys | Core commercial and academic asset; leakage breaks assessment integrity |
| Learner PII and practice history | Privacy, trust, potential legal exposure |
| Session tokens and OAuth credentials | Account takeover, privilege escalation |
| Admin actions and audit trail | Content integrity, accountability |
| Attempt state (answers, timing) | Fairness, results correctness |
| Availability during exam windows | Learners depend on timed tests |
| Payment/subscription records (future) | Financial and regulatory exposure |
| Secrets and infrastructure access | Full compromise if leaked |

## 3. Actors and trust boundaries

- Anonymous visitor, authenticated learner, content contributor, reviewer, support, admin, super admin.
- External: Google OIDC, CDN/WAF, email provider, error tracking, storage, payment provider (future).
- Trust boundaries: browser ↔ CDN/Next ↔ API; API ↔ Postgres/Redis/S3; API ↔ Google; admin origin ↔ API;
  CI/CD ↔ cloud; workers ↔ queues.

## 4. Threats and mitigations

### T1 — OAuth interception / callback forgery

| Threat | Mitigation | Residual |
|---|---|---|
| Authorization code interception | PKCE S256; code verifier stored server-side in transaction record; single-use transaction | Low |
| CSRF on callback / login CSRF | Random `state` hashed in DB and bound to HttpOnly cookie; SameSite=Lax | Low |
| Token substitution / replay | ID token signature verified via Google JWKS with issuer, audience, nonce, expiry | Low |
| Unverified email account takeover | `email_verified` required; no auto-link for unverified emails | Low |
| Open redirect after sign-in | `returnTo` restricted to same-origin paths starting with a single `/` | Low |
| Credential leakage in logs | No tokens logged; structured logs omit cookies and secrets | Low |

### T2 — Session and account security

| Threat | Mitigation | Residual |
|---|---|---|
| Token theft via XSS | HttpOnly cookies; no tokens in JS/localStorage; CSP; React escaping | Medium until CSP nonce hardening |
| Session fixation | New random token on every sign-in; no session ID from client | Low |
| CSRF on mutations | SameSite=Lax + Origin allowlist in production; double-submit token planned before launch | Medium |
| Unbounded sessions | 30-day absolute expiry; revocation; listing; logout-all | Low |
| Account enumeration | Generic auth errors; no "email exists" responses; rate limits | Low |
| Brute force / auth abuse | Per-IP rate limits on auth endpoints; WAF at edge | Medium until distributed limiter |

### T3 — Privilege escalation and admin compromise

| Threat | Mitigation | Residual |
|---|---|---|
| Learner calls admin API | Server-side RBAC guard on every privileged route, not UI hiding | Low |
| Contributor publishes own content | Author ≠ approver/publisher enforced in service + audit | Low |
| Role tampering | Roles in DB, permissions from code matrix; role changes audited; super-admin only | Low |
| Admin credential phishing | MFA step-up required before production for privileged roles; dedicated admin origin | Medium (MFA implementation pending) |
| Insider misuse | Audit logs, least privilege, masked PII, support view restrictions | Medium |

### T4 — Question/content tampering and leakage

| Threat | Mitigation | Residual |
|---|---|---|
| Answer keys exposed to client | Attempt DTOs sanitize options; correctness/explanation only after release policy | Low |
| Cached API leaks answers | Attempt/results endpoints `no-store`; CDN caching only public catalog | Low |
| Unreviewed content published | Lifecycle state machine; publication permission; self-review block | Low |
| Malicious/incorrect edits | Immutable published versions; audit; report triage; version snapshots | Medium (rollback UI pending) |
| Scraping the bank | Auth required for practice, rate limits, no bulk export for learners, legal terms | Medium |
| Copyright violation | `copyrightStatus` required; licensing review; no past papers without permission | Medium (legal process pending) |

### T5 — Test manipulation and unfair advantage

| Threat | Mitigation | Residual |
|---|---|---|
| Client clock manipulation | Deadline computed and enforced server-side; lazy auto-submit | Low |
| Forged scores | Server scores from persisted answers only; client never sends scores | Low |
| Answer change after deadline | Grace window bounded; stored state authoritative; status transitions audited | Low |
| Multiple devices sharing answers | Integrity signals when enabled; cohort/statistical anomaly detection later | Medium |
| Bot/automation | Rate limits, device/browser signals, WAF; no high-stakes proctoring claim | Medium |
| Denial of service during mocks | CDN/WAF, autoscaling, queue-based writes, load test before launch | Medium |

### T6 — API abuse and injection

| Threat | Mitigation | Residual |
|---|---|---|
| SQL injection | Prisma parameterized queries; no string-built SQL | Low |
| Mass assignment | zod schemas strip unknown keys; explicit DTO mapping | Low |
| IDOR | Ownership checks on attempts/notes/sessions; UUIDs; avoid sequential IDs | Low |
| Enumeration of questions/answers | Published-only queries; rate limits; auth required | Low |
| Request flooding | Per-route rate limits (in-memory now, Redis next), WAF, body size limits | Medium |
| Server-side request forgery | No user-controlled URL fetching; allowlisted external calls | Low |

### T7 — Malicious uploads and stored content

| Threat | Mitigation | Residual |
|---|---|---|
| Malware in question assets/imports | Staff-only upload; MIME magic-byte validation, size limits, image re-encode, malware scan hook, private bucket, signed URLs | Medium (scanner integration pending) |
| XSS via question HTML | Rich content rendered from a restricted schema; no raw HTML from learners; sanitizer required before enabling HTML | Medium (rich content renderer pending) |
| CSV formula injection in exports | Prefix dangerous cells on export; escaping | Low |
| Oversized imports | Size/row limits, async queue, validation report | Medium (import pipeline pending) |

### T8 — Data leaks and privacy

| Threat | Mitigation | Residual |
|---|---|---|
| DB compromise | Encryption at rest, least-privilege role, no raw IPs, hashed tokens, backups restricted | Medium |
| PII in logs/analytics | Structured logs without PII; analytics pseudonymous and consent-gated | Low |
| Accidental PII in aggregates | Admin dashboards aggregate; masking by default; no learner email in review queue | Medium (review masks author email? currently shows it — fix before beta) |
| Over-retention | Retention policy documented; deletion/anonymisation job pending | Medium |
| Legal overclaim | Legal copy explicitly draft; no compliance claims before review | Low |
| Third-party leakage | Provider review, minimum data, DPA process before production | Medium |

### T9 — Supply chain and deployment

| Threat | Mitigation | Residual |
|---|---|---|
| Malicious dependency | Lockfile, `npm ci`, audit in CI, Dependabot, review | Medium |
| Compromised CI secrets | GitHub OIDC to cloud, environment-scoped secrets, approval gate for production | Medium (CD pipeline pending) |
| Unsafe migration | Additive-first migrations, backup before deploy, expand/contract pattern | Low |
| Secret committed | gitleaks in CI, `.gitignore`, pre-commit hook recommended | Low |
| Bad deploy | Immutable images, staged rollout, health checks, documented rollback | Medium |

### T10 — AI misuse (later phase)

| Threat | Mitigation | Residual |
|---|---|---|
| AI hallucinated explanations | Must cite approved explanation/source; labelled as supplementary; human approval | Planned |
| Answer leakage during active mocks | Assistant blocked during protected attempts | Planned |
| Prompt injection via content | Treat content as untrusted, tool allowlists, moderation | Planned |
| Cost blowout | Quotas, caching, rate limits, budget alerts | Planned |

## 5. Security requirements traceability

| Requirement | Implementation |
|---|---|
| Server-enforced RBAC | `packages/types/rbac.ts`, `PermissionGuard`, per-route decorators |
| Input validation | Shared zod schemas at every API boundary; unknown keys stripped |
| Session hardening | HttpOnly/Secure/SameSite cookies, hashed tokens, expiry, revocation |
| CSRF | SameSite=Lax, Origin allowlist; double-submit planned |
| Security headers | Helmet on API; CSP/HSTS/frame denial on web (CSP `unsafe-inline` to be nonce-hardened) |
| Audit logging | `AuditService`, question transitions, flags, account deletion |
| Privacy | Hashed IPs, masked emails, consent field, deletion endpoint, retention doc |
| Abuse control | Route rate limits; WAF recommended at edge |
| Secret management | Env validation, dev-only auth guard, secret scanning in CI |

## 6. Accepted risks before beta

1. Admin MFA not yet enforced (schema-ready; must be completed before production).
2. In-memory rate limiting is per instance; Redis-backed limiting required before horizontal scaling.
3. No automated malware scanner on uploads because uploads are not yet exposed.
4. CSP permits inline scripts pending nonce work.
5. Reviewer queue currently displays author email to reviewers (staff-only); mask before beta.
6. No external penetration test yet; scheduled Month 5.

## 7. Verification activities

Threat-model review with engineering and product; dependency and secret scanning in CI; auth and
permission integration tests; manual authorization testing per role; load test before launch;
external security review and remediation; incident-response rehearsal. Findings are tracked with
severity and owners in the launch checklist.
