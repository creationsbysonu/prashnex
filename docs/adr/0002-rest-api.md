# ADR 0002 — Versioned REST API over GraphQL

- Status: Accepted
- Date: 2026-11-13

## Context

The API must serve a learner web app, a separate admin portal, and future native clients. The team
has six months and needs explicit caching, rate-limiting, auditing and straightforward mobile
consumption. Attempt writes are small, well-defined mutations with idempotency requirements.

## Decision

Expose REST under `/api/v1`, documented with OpenAPI 3.1 at `/api/v1`-adjacent docs in non-production.
Use resource-oriented endpoints, cursor pagination, RFC 7807 problem details, request IDs and
idempotency-friendly `PUT` answer writes.

## Consequences

- Explicit contracts and easier HTTP caching/rate limiting.
- Mobile clients can use standard tooling; no schema stitching.
- More endpoints than a single GraphQL query would need; mitigated by thin controllers and shared
  zod schemas.
- Breaking changes require a new version; additive changes preferred.

## Alternatives considered

- **GraphQL:** flexible clients, but adds authorization surface, caching complexity and tooling
  overhead for a small team; admin needs are simple.
- **tRPC:** excellent DX but couples clients to TypeScript and complicates future native clients.
