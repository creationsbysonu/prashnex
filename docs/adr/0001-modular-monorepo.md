# ADR 0001 — Modular monorepo with npm workspaces

- Status: Accepted
- Date: 2026-11-13

## Context

Prashnex needs a learner web/PWA, an admin/content portal, a REST API, and shared domain logic.
The team is small and the budget is fixed. Business rules (scoring, assembly, recommendations) must
be reusable by API, workers and future analytics jobs, and testable without a framework.

## Decision

Use a single repository with npm workspaces:

- `apps/web`, `apps/admin`, `apps/api`
- `packages/types`, `packages/content-engine`, `packages/ui`

Dependency direction is `apps → packages`; packages never import apps. `content-engine` is pure
TypeScript with no I/O. Shared tsconfig extends a root base. TypeScript is strict; CI builds
packages before apps.

pnpm was not available on the build image; npm workspaces are sufficient at this scale.

## Consequences

- One lockfile, one CI pipeline, atomic cross-cutting changes.
- A bug in a shared package can affect all apps; tests and review must cover it.
- Package builds must happen before API builds; the root scripts enforce order.
- If install times or dependency isolation become painful, migrate to pnpm/Turborepo without
  changing runtime architecture.

## Alternatives considered

- **Polyrepo:** more overhead for a small team, painful shared-schema changes.
- **Single Next.js app with API routes:** weaker separation, admin exposure risk, harder native
  client story, scoring logic trapped in a web framework.
- **Microservices:** unjustified operational cost; transactional attempt/scoring flows benefit from
  one database.
