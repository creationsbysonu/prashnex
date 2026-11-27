import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashIp, hashToken, maskEmail } from "../src/common/privacy";

describe("privacy helpers", () => {
  it("hashes session tokens deterministically and differently", () => {
    assert.equal(hashToken("alpha"), hashToken("alpha"));
    assert.notEqual(hashToken("alpha"), hashToken("beta"));
    assert.equal(hashToken("alpha").length, 64);
  });

  it("masks most of an email address", () => {
    const masked = maskEmail("sita.sharma@example.com");
    assert.ok(masked.startsWith("s"));
    assert.ok(masked.endsWith("@example.com"));
    assert.ok(!masked.includes("sita"));
    assert.equal(maskEmail("invalid"), "***");
  });

  it("peppers and truncates IP hashes", () => {
    assert.equal(hashIp("127.0.0.1"), hashIp("127.0.0.1"));
    assert.notEqual(hashIp("127.0.0.1"), hashIp("127.0.0.2"));
    assert.equal(hashIp(undefined), null);
    assert.equal(hashIp("127.0.0.1")?.length, 32);
  });
});
