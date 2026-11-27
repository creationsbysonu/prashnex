import assert from "node:assert/strict";
import test from "node:test";
import { allowedOrigins } from "../src/config/env";
import { AuthService } from "../src/modules/auth/auth.service";

const auth = new AuthService({} as never, {} as never, {} as never);
const configuredOrigin = allowedOrigins[0] ?? "http://localhost:3000";

test("accepts a relative in-app return path", () => {
  assert.equal(
    auth.sanitizeReturnTo("/en/practice/attempt-1?from=signin"),
    "/en/practice/attempt-1?from=signin",
  );
});

test("rejects protocol-relative return URLs", () => {
  assert.throws(() => auth.sanitizeReturnTo("//evil.example"), /Invalid return path/);
});

test("accepts an absolute return to a configured origin", () => {
  assert.equal(auth.sanitizeReturnTo(`${configuredOrigin}/`), `${configuredOrigin}/`);
});

test("rejects an absolute return to an unconfigured origin", () => {
  assert.throws(() => auth.sanitizeReturnTo("https://evil.example/"), /Invalid return path/);
});

test("rejects non-http schemes and userinfo tricks", () => {
  assert.throws(() => auth.sanitizeReturnTo("javascript:alert(1)"), /Invalid return path/);
  assert.throws(
    () => auth.sanitizeReturnTo(`${configuredOrigin}@evil.example/`),
    /Invalid return path/,
  );
});
