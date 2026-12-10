# Prashnex — Administrator and Content Reviewer Guide

Version 1.0 · Last updated: 2026-11-13

## 1. Roles at a glance

| Role | Can do |
|---|---|
| Learner | Practice, take tests, view own results, report questions, delete own account |
| Contributor | Create and edit own drafts, submit for review, start imports (API permission) |
| Reviewer | Review, approve, reject, request revisions, publish, retire, triage reports |
| Support | Search users with masked PII, view support signals; cannot edit content |
| Administrator | Everything reviewers can do, plus users, exams, flags, audit, subscriptions |
| Super administrator | All permissions, including role management and system configuration |

Permissions are enforced by the API. If a control is missing or an action is rejected, it is not a
UI bug unless the role matrix says otherwise.

## 2. Content lifecycle

```
DRAFT ──submit_review──▶ IN_REVIEW ──approve──▶ APPROVED ──publish──▶ PUBLISHED
  ▲                         │                                          │
  └──request_revision───────┤                                          ├──unpublish──▶ APPROVED
                            └──reject──▶ REJECTED                    └──deprecate──▶ DEPRECATED
                                                                                    └──archive──▶ ARCHIVED
```

Rules enforced by the server:

- An author **cannot approve or publish their own question**, even with reviewer/admin roles.
- Reject and request-revision require notes.
- Published questions are immutable in this increment; unpublish and create a revision instead.
- Every transition writes both a `QuestionReview` and an `AuditLog` entry.
- Only `PUBLISHED`, non-archived questions can be assembled into tests.

## 3. Reviewing a question

Check, in order:

1. **Correctness** — exactly one option is correct; distractors are defensible and mutually
   exclusive.
2. **Clarity** — the stem is answerable without guessing; no double negatives or contextless
   references; units and Nepali/English terminology are consistent.
3. **Explanation** — explains *why* the correct answer is right and, where useful, why common
   distractors are wrong. It must stand alone.
4. **Source** — a trusted reference is present where the claim is factual; copyright status is
   correct. Past papers require documented permission.
5. **Classification** — exam, topic, learning objective, difficulty and estimated time are accurate.
6. **Translation** — Nepali content is reviewed by a native reviewer; machine translation is never
   published directly. Fallback behaviour is explicit.
7. **Diversity** — avoid near-duplicates; use the duplicate hints and search before approving.

Reviewer etiquette: leave actionable notes (what to change, not just “no”), avoid rewriting content
silently, and use request-revision rather than reject for fixable issues.

## 4. Admin portal workflow (current increment)

1. Open the admin portal (`http://localhost:3001` in development) and sign in with the development
   shortcut or a privileged Google account.
2. **Review queue** lists `IN_REVIEW` questions with topic, masked author, and open report counts.
3. **Approve** moves the question to `APPROVED`.
4. **Request changes** requires notes and returns it to `DRAFT`.
5. **Approved, awaiting publication** lists approved questions; **Publish** makes them eligible for
   tests.
6. **Reported questions** shows learner reports; **Resolve** or **Dismiss** records a note and the
   resolver.

Production requires MFA step-up for these mutations; it is tracked as a pre-launch gate.

## 5. Question issue reports

- Severity: wrong answer key or broken content is urgent; wording/translation issues are normal.
- Verify against the cited source. If the key is wrong, unpublish/deprecate immediately; do not wait
  for a content sprint.
- Record the decision in the report resolution and in the audit trail.
- If a learner may have been affected, notify product so results/communication can be assessed.

## 6. Bulk imports (CSV)

CSV imports run through `POST /api/v1/admin/imports/preview` (dry run) and
`POST /api/v1/admin/imports` (create drafts); the admin portal's **Bulk import** card wraps both.
Invalid rows return row/field/message errors and block nothing else; valid rows are created as
**DRAFT** questions and still need the normal review and publication steps. Up to 2,000 rows per
file. Rows that repeat an earlier row in the file, or a question already stored in the same topic
(case/punctuation-insensitive stem match), are skipped and listed as duplicates. Every job is
recorded with counts and an error report, and the import is audited.

Required columns: `topic`, `stem`, `option_a`–`option_d`, `correct` (A–D), `explanation`,
`difficulty` (EASY/MEDIUM/HARD). Optional: `subtopic`, `language` (en/ne), `translation_stem` and
`translation_explanation` (together), `estimated_seconds`, `source_title`, `source_url`,
`source_publisher`, `source_year`, `tags` (semicolon-separated). `topic` is a topic slug, or
`examSlug:topicSlug` when the slug exists in more than one exam.

XLSX, fuzzy duplicate detection (stem trigrams and exact option sets) and question-version rollback
UI are still pending.

## 7. Feature flags

Flags are managed through `GET/PATCH /api/v1/admin/flags` and the admin portal's **Feature flags**
card. Changes are audited with before/after values. `daily_challenge` gates the dashboard daily
challenge; rollout percentages are bucketed by user id, and per-user/per-role overrides win over
the global toggle. Use flags for email notifications, AI explanations (later) and any risky
rollout. Flags must default off for non-launch features.

## 8. User and support data

- Support and admin list views show masked emails (`s******@domain`).
- Do not export learner PII outside approved workflows.
- Account deletion removes personal identifiers and revokes sessions; retain audit and integrity
  records without direct identifiers.
- Escalate suspected account takeover, content leakage, or payment fraud to the security lead
  immediately; preserve logs.

## 9. Content quality metrics to watch

Approval turnaround, percentage of published questions with open reports, report reasons by topic,
questions with extreme difficulty or near-zero discrimination, skip rates, and translation coverage.
A question with a high skip rate and high error rate is a candidate for wording review even if the
key is technically correct.
