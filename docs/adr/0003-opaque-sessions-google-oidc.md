# ADR 0003 — Google OIDC with opaque, hashed server sessions

- Status: Accepted
- Date: 2026-11-13

## Context

v1 supports Google sign-in only, but Apple, email OTP and institutional SSO must be addable later.
The platform is high-stakes enough that immediate revocation, session visibility and CSRF safety
matter. Tokens in browser storage create XSS exfiltration risk.

## Decision

- Authorization code flow with **PKCE (S256)**, `state`, `nonce`, short-lived transaction record and
  HttpOnly transaction cookie.
- ID token signature verified against Google JWKS, with issuer, audience, expiry and nonce checks.
- Only `openid email profile` scopes; `email_verified` required.
- Account linking only by verified email; unverified emails are refused, never auto-linked.
- Sessions are random opaque tokens (32 bytes) in HttpOnly, SameSite=Lax cookies; the database stores
  only SHA-256 hashes, plus truncated user agent and a peppered IP hash.
- Absolute 30-day expiry; revocable individually or all at once; session list for the learner.
- Identity is provider-agnostic (`IdentityProviderAccount`), so future providers do not change the
  user model.
- Native clients will use the same session records with bearer tokens issued by a dedicated flow.

## Consequences

- Instant revocation and defensible session auditing.
- Every authenticated request performs a session lookup; mitigated by an index on `tokenHash` and a
  future Redis session cache if needed.
- Cookie-based mutations require CSRF defence: SameSite=Lax, Origin allowlisting, and a double-submit
  token to be added before production for defence in depth.
- OAuth client credentials are optional locally; dev sign-in is explicitly gated off in production.

## Alternatives considered

- **JWTs in localStorage:** no easy revocation, XSS exposure, larger payloads; rejected.
- **Third-party auth SaaS:** faster but adds vendor lock-in and cost; Google OIDC direct is sufficient
  for v1 and keeps identity data in our database.
