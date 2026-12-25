import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  csrfTokenForSession,
  isSessionExpired,
  nextSessionDeadline,
  SESSION_ABSOLUTE_MS,
  SESSION_IDLE_MS,
  verifyCsrfToken,
} from "../src/modules/auth/session.service";

describe("session security helpers", () => {
  it("binds the CSRF token to the session token", () => {
    const sessionToken = "a".repeat(43);
    const csrf = csrfTokenForSession(sessionToken);
    assert.ok(csrf.length >= 32);
    assert.equal(csrf, csrfTokenForSession(sessionToken));
    assert.notEqual(csrf, csrfTokenForSession("b".repeat(43)));
    assert.equal(verifyCsrfToken(sessionToken, csrf), true);
    assert.equal(verifyCsrfToken(sessionToken, "wrong"), false);
    assert.equal(verifyCsrfToken(sessionToken, undefined), false);
  });

  it("schedules the next deadline at the idle window, capped by the absolute lifetime", () => {
    const now = new Date("2026-01-10T12:00:00.000Z");
    assert.equal(
      nextSessionDeadline(now, now).getTime(),
      now.getTime() + Math.min(SESSION_IDLE_MS, SESSION_ABSOLUTE_MS),
    );

    const oldCreatedAt = new Date(now.getTime() - SESSION_ABSOLUTE_MS + 60_000);
    assert.equal(
      nextSessionDeadline(oldCreatedAt, now).getTime(),
      now.getTime() + 60_000,
    );
  });

  it("expires revoked, idle and expired sessions", () => {
    const now = new Date("2026-01-10T12:00:00.000Z");
    const active = {
      createdAt: now,
      lastSeenAt: now,
      expiresAt: new Date(now.getTime() + SESSION_IDLE_MS),
    };
    assert.equal(isSessionExpired(active, now), false);
    assert.equal(isSessionExpired({ ...active, revokedAt: now }, now), true);
    assert.equal(isSessionExpired({ ...active, expiresAt: now }, now), true);
    assert.equal(
      isSessionExpired({ ...active, lastSeenAt: new Date(now.getTime() - SESSION_IDLE_MS) }, now),
      true,
    );
  });
});
