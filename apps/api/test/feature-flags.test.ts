import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rolloutBucket } from "../src/common/feature-flags.service";

describe("rolloutBucket", () => {
  it("is stable for the same flag and user", () => {
    const first = rolloutBucket("daily_challenge", "user-1");
    const second = rolloutBucket("daily_challenge", "user-1");
    assert.equal(first, second);
  });

  it("stays inside the 0–99 percentage range", () => {
    for (let index = 0; index < 200; index += 1) {
      const bucket = rolloutBucket("daily_challenge", `user-${index}`);
      assert.ok(bucket >= 0 && bucket < 100);
    }
  });

  it("spreads users across the rollout range", () => {
    const buckets = new Set(
      Array.from({ length: 50 }, (_, index) =>
        rolloutBucket("daily_challenge", `learner-${index}`),
      ),
    );
    assert.ok(buckets.size > 20);
  });
});
