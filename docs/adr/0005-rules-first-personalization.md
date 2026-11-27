# ADR 0005 — Rules-first, explainable personalization

- Status: Accepted
- Date: 2026-11-13

## Context

Personalized recommendations and readiness estimates are core value, but there is no behavioural
data at launch. Expensive opaque ML would be unverifiable, hard to debug, and potentially harmful
to learners if it confidently mislabels them. Content quality and core practice matter more.

## Decision

Phase 1 uses deterministic rules in `packages/content-engine`:

- Accuracy by topic, recency, error frequency, difficulty, target date, unreviewed mistakes, goal
  progress, spaced-repetition due counts.
- Every recommendation returns a reason code, priority and the parameters that produced it.
- Mastery uses a Beta-Binomial posterior with difficulty weighting; low-evidence topics are shrunk
  toward the midpoint.
- Readiness is a cautious composite of weighted mastery, coverage and consistency. It is explicitly
  labelled an estimate, with methodology and caveats returned by the API.
- Spaced repetition uses an SM-2-inspired schedule with a confidence-aware quality mapping.

Phase 2 will add adaptive difficulty and auditable rating models once sufficient data exists.
Phase 3 ML must be opt-in, batched, versioned, bias-monitored and human-reviewed for content
decisions. No automated high-stakes decisions.

## Consequences

- Recommendations are auditable and cheap to compute per dashboard request.
- Copy can be localised from reason codes rather than model output.
- The system will be less precise than a mature adaptive model; that is an accepted trade-off for
  trust and explainability at launch.
- Thresholds (65% weak, 200-attempt percentile floor, etc.) must be reviewed with real data.
