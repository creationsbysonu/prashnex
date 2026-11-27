# ADR 0006 — Local-first answer autosave with idempotent server sync

- Status: Accepted
- Date: 2026-11-13

## Context

Learners take timed tests on mid-range Android devices over unreliable mobile networks. Losing an
answer because of a refresh or a tunnel is unacceptable. Scoring and timing must remain
server-authoritative to protect assessment integrity.

## Decision

- The client keeps an authoritative-for-UI draft in memory and mirrors it to `localStorage`,
  keyed by attempt ID, including a monotonically increasing client revision per question.
- Each answer change is written to the server with `PUT` after a short debounce. The server stores
  the answer with the submitted revision; older revisions are ignored and returned as stale.
- On load, the client merges any local draft whose revision is newer than the server's and flushes
  it. On reconnect, dirty answers are retried.
- The server computes `expiresAt` at attempt creation and auto-submits expired attempts; clients
  display the remaining time but never decide the deadline.
- Submission first flushes pending writes, then finalises with a server-side score.
- The attempt response is sanitized: options only, no `isCorrect`, no explanation.

## Consequences

- Answers survive refresh, network loss and tab close.
- Offline submissions are not supported; a learner must reconnect to submit (documented in UI copy).
- The server may receive an answer after the deadline grace window; the server's stored state wins.
- Storage quotas and private-mode failures must be handled gracefully (they are).
- Future native clients can implement the same revision protocol.
